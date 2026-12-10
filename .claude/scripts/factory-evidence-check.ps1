# factory-evidence-check.ps1
#
# SELF-HEALING INTEGRITY LOOP (R1 from plans/2026-06-05-factory-foundation-forensic-audit.html).
#
# The factory's catastrophic transitions are code-gated and robust. The failure
# mode this closes is the SILENT one: a mechanism is wired, committed, even given
# a log file -- but nothing asserts it is still producing correct, fresh output,
# so when it dies it dies quietly (the metrics feed died 5/31; we only noticed via
# a manual retro). This is "proof over trust" applied to the infrastructure itself.
#
# For each intent it asserts a FALSIFIABLE fact. On a miss it AUTO-HEALS when a
# safe deterministic fix exists, else ESCALATES with the exact remediation. Every
# heal is appended to .claude/logs/factory-heal.jsonl and (live mode) summarized to
# Telegram, so the healer is itself provable.
#
# INVARIANT -- MONOTONIC TOWARD SAFE: a heal may only re-add a protection, redeploy
# the canonical artifact, backfill a missing record, or re-trigger an existing job.
# It may NEVER loosen a control or delete data. The healer's own files are covered
# by the selfConfig lock so no vetted session can edit it.
#
# Run read-only first:  powershell -File factory-evidence-check.ps1 -DryRun
# Registered daily as the FactoryEvidenceCheck scheduled task (see register-evidence-check.ps1).
# ASCII-only on purpose: PS 5.1 + UTF-8-no-BOM mangles non-ASCII.

param([switch]$DryRun)

$ErrorActionPreference = "Continue"

# --- roots + config ----------------------------------------------------------
$ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$ConfigFile  = Join-Path $ProjectRoot ".claude\factory.config.json"
$Cfg = $null
try { $Cfg = Get-Content -LiteralPath $ConfigFile -Raw | ConvertFrom-Json } catch {}
if ($Cfg -and $Cfg.project -and $Cfg.project.root) { $ProjectRoot = $Cfg.project.root }

$LogDir        = Join-Path $ProjectRoot ".claude\logs"
$HealLog       = Join-Path $LogDir "factory-heal.jsonl"
$HealthFile    = Join-Path $LogDir "factory-evidence.txt"
$MetricsFile   = Join-Path $ProjectRoot ".claude\factory-metrics.jsonl"
$CapturedDir   = Join-Path $LogDir "factory-captured"
$RetroMarker   = Join-Path $LogDir ".last-retro"
$RetroLock     = Join-Path $LogDir "factory-retro-inflight.lock"
$RiskPolicy    = Join-Path $ProjectRoot ".claude\safety\risk-policy.json"
$RiskBaseline  = Join-Path $ProjectRoot ".claude\safety\risk-policy.baseline.json"
$Heartbeat     = Join-Path $ProjectRoot ".claude\scripts\factory-heartbeat.ps1"
$HarnessRepo   = "C:\AI Projects\claude-harness"
$TelegramBridge = if ($Cfg -and $Cfg.safety) { $Cfg.safety.telegramBridge } else { "" }

New-Item -ItemType Directory -Force -Path $LogDir | Out-Null

$LinearKey = ""
$EnvFile = Join-Path $ProjectRoot ".claude\.factory.env.local"
if (Test-Path $EnvFile) {
    $rawenv = (Get-Content $EnvFile -Raw).Trim()
    if ($rawenv -match "(?:LINEAR_API_KEY=)?(lin_api_[^\s]+)") { $LinearKey = $Matches[1] }
    # gh runs UNAUTHENTICATED under the FactoryEvidenceCheck S4U scheduled-task
    # logon: that logon cannot read the OS keyring where `gh auth login` stored its
    # token. So load a PAT from this same secrets file and export it -- gh reads
    # GH_TOKEN from the environment before consulting the keyring. (Add a line
    # `GH_TOKEN=ghp_...` with at least `repo` scope to enable the ci-ruleset check.)
    if ($rawenv -match "(?:GH_TOKEN|GITHUB_TOKEN)\s*=\s*([A-Za-z0-9_]+)") { $env:GH_TOKEN = $Matches[1] }
}

# --- helpers -----------------------------------------------------------------
function Now { Get-Date -Format "yyyy-MM-ddTHH:mm:ss" }

$Results     = New-Object System.Collections.ArrayList
$Heals       = New-Object System.Collections.ArrayList
$Escalations = New-Object System.Collections.ArrayList

function Add-Result {
    param([string]$Name, [string]$Status, [string]$Detail)
    $null = $Results.Add([pscustomobject]@{ name = $Name; status = $Status; detail = $Detail })
    if ($Status -eq "HEALED") { $null = $Heals.Add("$Name :: $Detail") }
    if ($Status -eq "ESCALATE" -or $Status -eq "FAIL") { $null = $Escalations.Add("$Name :: $Detail") }
}

function Write-Heal {
    param([string]$Check, [string]$Action, [string]$Detail)
    $rec = @{ ts = (Now); check = $Check; action = $Action; detail = $Detail; dryrun = [bool]$DryRun } | ConvertTo-Json -Compress
    try { Add-Content -Path $HealLog -Value $rec -Encoding UTF8 } catch {}
}

function Invoke-Linear {
    param([string]$Query)
    if (-not $LinearKey) { return $null }
    $body = (@{ query = $Query } | ConvertTo-Json -Compress)
    return Invoke-RestMethod -Uri "https://api.linear.app/graphql" -Method POST -ContentType "application/json" `
        -Headers @{ Authorization = $LinearKey } -Body $body -TimeoutSec 20
}

function Nudge-Heartbeat {
    if ($DryRun) { return }
    try { Start-ScheduledTask -TaskName "FactoryHeartbeat" -ErrorAction SilentlyContinue } catch {}
}

function Run-Check {
    param([string]$Name, [scriptblock]$Body)
    try { & $Body } catch { Add-Result $Name "FAIL" ("check errored: " + $_.Exception.Message) }
}

# --- A5: selfConfig lock intact (auto-heal, monotonic) -----------------------
Run-Check "selfconfig-lock" {
    if (-not (Test-Path $RiskBaseline) -or -not (Test-Path $RiskPolicy)) {
        Add-Result "selfconfig-lock" "ESCALATE" "risk-policy.json or risk-policy.baseline.json missing"; return
    }
    $base = Get-Content $RiskBaseline -Raw | ConvertFrom-Json
    $live = Get-Content $RiskPolicy   -Raw | ConvertFrom-Json
    $cats = @("destructiveGit", "secrets", "secretEnv", "selfConfig")
    $missing = @{}
    foreach ($c in $cats) {
        $bp = @($base.hardDeny.$c)
        $lp = @($live.hardDeny.$c)
        $miss = @($bp | Where-Object { $lp -notcontains $_ })
        if ($miss.Count -gt 0) { $missing[$c] = $miss }
    }
    if ($missing.Count -eq 0) { Add-Result "selfconfig-lock" "PASS" "hardDeny is a superset of the canonical baseline"; return }
    $detail = ($missing.Keys | ForEach-Object { "$_(" + @($missing[$_]).Count + ")" }) -join ","
    if ($DryRun) {
        Add-Result "selfconfig-lock" "ESCALATE" "WOULD restore dropped hardDeny patterns: $detail (dry-run)"
        Write-Heal "selfconfig-lock" "would-restore" $detail; return
    }
    # Textual insertion (NOT a full reserialize) so the rest of the file -- comments,
    # ordering, encoding -- is preserved byte-for-byte. Insert each missing pattern at
    # the head of its category array. Re-escape backslashes/quotes for JSON.
    $raw = Get-Content $RiskPolicy -Raw
    foreach ($c in $missing.Keys) {
        foreach ($p in $missing[$c]) {
            $esc = $p -replace '\\', '\\' -replace '"', '\"'
            $anchor = '("' + [regex]::Escape($c) + '"\s*:\s*\[)'
            $raw = [regex]::Replace($raw, $anchor, ('$1' + "`n      `"$esc`","), 1)
        }
    }
    [System.IO.File]::WriteAllText($RiskPolicy, $raw, (New-Object System.Text.UTF8Encoding($false)))
    Write-Heal "selfconfig-lock" "restored" $detail
    Add-Result "selfconfig-lock" "HEALED" "re-added dropped hardDeny patterns from baseline: $detail"
}

# --- A6: harness deployed in sync (auto-heal, idempotent) --------------------
Run-Check "harness-sync" {
    $install = Join-Path $HarnessRepo "install-harness.ps1"
    if (-not (Test-Path $install)) { Add-Result "harness-sync" "ESCALATE" "install-harness.ps1 not found at $install"; return }
    $out = & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $install -WhatIf | Out-String
    $pending = @([regex]::Matches($out, '(?im)^\[whatif\]\s+copy'))
    if ($pending.Count -eq 0) { Add-Result "harness-sync" "PASS" "harness deployed in sync (install -WhatIf: 0 to copy)"; return }
    if ($DryRun) {
        Add-Result "harness-sync" "ESCALATE" "WOULD deploy $($pending.Count) changed harness file(s) (dry-run)"
        Write-Heal "harness-sync" "would-deploy" "$($pending.Count) files"; return
    }
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $install | Out-Null
    Write-Heal "harness-sync" "deployed" "$($pending.Count) files via install-harness.ps1"
    Add-Result "harness-sync" "HEALED" "ran install-harness.ps1 to deploy $($pending.Count) changed file(s)"
}

# --- A1+A2: metrics capture completeness 7d (auto-heal: MARKER-ONLY) ---------
Run-Check "metrics-capture" {
    if (-not $LinearKey) { Add-Result "metrics-capture" "SKIP" "no Linear key; cannot verify the feed"; return }
    $q = '{ issues(filter:{ team:{key:{eq:"REA"}}, labels:{name:{eq:"factory"}}, state:{type:{eq:"completed"}} }, first:80){ nodes{ identifier completedAt labels{ nodes{ name } } } } }'
    $r = Invoke-Linear $q
    $cutoff = [DateTime]::UtcNow.AddDays(-7)
    $done = @()
    foreach ($n in @($r.data.issues.nodes)) {
        $ca = $null
        if ($n.completedAt) { try { $ca = [datetimeoffset]::Parse($n.completedAt).UtcDateTime } catch {} }
        if ($ca -and $ca -ge $cutoff) { $done += $n }
    }
    if ($done.Count -eq 0) { Add-Result "metrics-capture" "PASS" "no factory issues completed in last 7d"; return }
    $metricsTxt = ""
    if (Test-Path $MetricsFile) { $metricsTxt = Get-Content $MetricsFile -Raw }
    $missing = @()
    foreach ($n in $done) {
        $id = $n.identifier
        $hasRec    = $metricsTxt -match ('"issue":"' + [regex]::Escape($id) + '"')
        $hasMarker = Test-Path (Join-Path $CapturedDir "$id.done")
        if (-not ($hasRec -or $hasMarker)) { $missing += $n }
    }
    if ($missing.Count -eq 0) { Add-Result "metrics-capture" "PASS" "all $($done.Count) issue(s) Done in 7d have a capture record/marker"; return }
    $ids = (@($missing | ForEach-Object { $_.identifier })) -join ","
    if ($DryRun) {
        Add-Result "metrics-capture" "ESCALATE" "WOULD mark (marker-only) missing-capture for: $ids (dry-run)"
        Write-Heal "metrics-capture" "would-mark" $ids; return
    }
    # MARKER-ONLY heal. Write the dedup marker so the completeness invariant holds,
    # but do NOT append a metrics record: a reconstructed record carries no real
    # signal (the session out.log is long gone) and would only dilute the corpus the
    # retro mines. Real, signal-bearing records are P1's job (live capture, with the
    # out.log to doom-loop scan). The marker says "accounted for"; ledger stays signal-only.
    New-Item -ItemType Directory -Force -Path $CapturedDir | Out-Null
    foreach ($n in $missing) {
        $id = $n.identifier
        Set-Content -Path (Join-Path $CapturedDir "$id.done") -Value (Now) -Encoding UTF8
        Write-Heal "metrics-capture" "marked" $id
    }
    Add-Result "metrics-capture" "HEALED" "marked (no record) missing-capture issues so the retro corpus stays signal-only: $ids"
}

# --- A3: weekly retro fresh (auto-heal = nudge; escalate if badly stuck) ------
Run-Check "weekly-retro" {
    if (-not (Test-Path $RetroMarker)) {
        if ($DryRun) { Add-Result "weekly-retro" "ESCALATE" "no .last-retro marker (dry-run; would nudge heartbeat)"; return }
        Nudge-Heartbeat; Write-Heal "weekly-retro" "nudged" "no marker; triggered heartbeat to run retro"
        Add-Result "weekly-retro" "HEALED" "no retro marker; nudged heartbeat to run it"; return
    }
    $age = ((Get-Date) - (Get-Item $RetroMarker).LastWriteTime).TotalDays
    if ($age -lt 8) { Add-Result "weekly-retro" "PASS" ("last retro " + [math]::Round($age, 1) + "d ago"); return }
    if ($age -ge 15) { Add-Result "weekly-retro" "ESCALATE" ("retro stuck: last success " + [int]$age + "d ago (>15d). Check .claude/logs/factory-retro.err.log."); return }
    if ($DryRun) { Add-Result "weekly-retro" "ESCALATE" ("retro stale " + [int]$age + "d (dry-run; would nudge)"); return }
    Nudge-Heartbeat; Write-Heal "weekly-retro" "nudged" ("stale " + [int]$age + "d")
    Add-Result "weekly-retro" "HEALED" ("retro stale " + [int]$age + "d; nudged heartbeat (escalates if still stale next run)")
}

# --- A4: resolver daemon alive (auto-heal = nudge heartbeat to relaunch) ------
Run-Check "resolver-alive" {
    $running = @(Get-CimInstance Win32_Process -Filter "Name='node.exe'" -ErrorAction SilentlyContinue | Where-Object { $_.CommandLine -match 'telegram-bridge.*\bloop\b' })
    if ($running.Count -ge 1) { Add-Result "resolver-alive" "PASS" "resolver long-poll process alive (pid $($running[0].ProcessId))"; return }
    if ($DryRun) { Add-Result "resolver-alive" "ESCALATE" "resolver not running (dry-run; would nudge heartbeat)"; return }
    Nudge-Heartbeat; Write-Heal "resolver-alive" "nudged" "resolver dead; heartbeat will relaunch via Ensure-Resolver"
    Add-Result "resolver-alive" "HEALED" "resolver not running; nudged heartbeat to relaunch it"
}

# --- A7: CI merge gate intact (escalate; auto-editing branch protection is sensitive) ---
Run-Check "ci-ruleset" {
    # Resolve the slug from the project's origin remote -- NOT `gh repo view`, which
    # infers the repo from the CWD's git context. The scheduled task runs with CWD =
    # System32 (no git there), so gh repo view returned nothing and the check
    # escalated "could not resolve repo slug". `git -C` reads .git/config directly,
    # needs no auth and no particular CWD.
    $slug = ""
    try {
        $url = (& git -C $ProjectRoot config --get remote.origin.url 2>$null | Out-String).Trim()
        if ($url -match 'github\.com[:/]+([^/]+/[^/]+?)(?:\.git)?/?$') { $slug = $Matches[1] }
    } catch {}
    if (-not $slug) { Add-Result "ci-ruleset" "ESCALATE" "could not resolve repo slug from origin remote at $ProjectRoot"; return }
    $checks = @(); $strict = $false; $found = $false
    try {
        $rs = (& gh api "repos/$slug/rulesets") | ConvertFrom-Json
        foreach ($ru in @($rs)) {
            $d = (& gh api "repos/$slug/rulesets/$($ru.id)") | ConvertFrom-Json
            if ($d.name -ne "Claude") { continue }
            $found = $true
            foreach ($rule in $d.rules) {
                if ($rule.type -eq "required_status_checks") {
                    $checks = @($rule.parameters.required_status_checks | ForEach-Object { $_.context })
                    $strict = [bool]$rule.parameters.strict_required_status_checks_policy
                }
            }
        }
    } catch {
        $hint = if ($env:GH_TOKEN) { "" } else { " gh has no usable credential under the S4U scheduled-task logon (the keyring is unreachable) -- add a GitHub PAT with 'repo' scope to .claude/.factory.env.local as a line GH_TOKEN=... so gh can auth headlessly." }
        Add-Result "ci-ruleset" "ESCALATE" ("gh api ruleset query failed: " + $_.Exception.Message + "." + $hint); return
    }
    if (-not $found) { Add-Result "ci-ruleset" "ESCALATE" "the 'Claude' ruleset is GONE from $slug -- the merge gate is OFF. Recreate it ('local-gate' required + strict)."; return }
    # CI-dark architecture (fly-without-github-ci, #148): the 5 Actions checks were intentionally
    # dropped to stay under the $0 Actions-minute cap; 'local-gate' (the WSL daemon) is the sole
    # required check + strict. Assert THAT, not a count of Actions checks.
    if ((@($checks) -contains "local-gate") -and $strict) { Add-Result "ci-ruleset" "PASS" "Claude ruleset: 'local-gate' required, strict on"; return }
    Add-Result "ci-ruleset" "ESCALATE" "CI merge gate WEAKENED: required=[$($checks -join ', ')] strict=$strict. Want 'local-gate' present + strict (the sole merge authority in the CI-dark architecture; see fly-without-github-ci). Restore via GitHub repo Settings > Rules > 'Claude'."
}

# --- A8: vetting --settings invariant (escalate; code regression) ------------
Run-Check "settings-invariant" {
    if (-not (Test-Path $Heartbeat)) { Add-Result "settings-invariant" "ESCALATE" "heartbeat not found at $Heartbeat"; return }
    $bad = @()
    foreach ($ln in (Get-Content $Heartbeat)) {
        if ($ln -match '\-p\s+`?"' -and $ln -match '\-\-model') {
            if ($ln -notmatch '\-\-settings') { $bad += $ln.Trim() }
        }
    }
    if ($bad.Count -eq 0) { Add-Result "settings-invariant" "PASS" "every heartbeat claude -p launch carries --settings (vetting cannot be silently bypassed)"; return }
    Add-Result "settings-invariant" "ESCALATE" "a heartbeat claude launch is MISSING --settings (would run UNVETTED on broad settings.local.json): $($bad[0])"
}

# --- A9: wiki crons healthy. Escalate a DISABLED task or a GENUINE failure;
# nudge (re-run) a real non-zero result. NOTE: 267011 = SCHED_S_TASK_HAS_NOT_RUN
# (registered + scheduled, trigger just hasn't fired yet) is BENIGN -- it is NOT a
# trust/elevation failure. Mis-reading it as one was an audit + R1 false positive
# (wiki-hygiene is Ready, first run 6-08). ----------------------------------------
Run-Check "wiki-crons" {
    # poll-notebooklm was RETIRED to the wiki archive (wiki PR #1, commit 7f25c63),
    # so it is no longer expected to be registered -- dropped here 2026-06-10 to stop
    # the check escalating a "not-registered" alert for a task we deliberately removed.
    $tasks = @("wiki-cron", "claude-blog-poll", "wiki-hygiene")
    # Windows Task Scheduler informational SCHED_S_* results (not failures):
    #   267008 READY, 267009 RUNNING, 267011 HAS_NOT_RUN, 267012 NO_MORE_RUNS.
    $benign = @(0, 267008, 267009, 267011, 267012)
    $bad = @(); $healed = @()
    foreach ($t in $tasks) {
        $st = $null
        try { $st = (Get-ScheduledTask -TaskName $t -ErrorAction Stop).State } catch { $bad += "$t(not-registered)"; continue }
        if ($st -eq "Disabled") { $bad += "$t(DISABLED)"; continue }
        $info = $null
        try { $info = Get-ScheduledTaskInfo -TaskName $t -ErrorAction Stop } catch { continue }
        $res = [int]$info.LastTaskResult
        if ($benign -contains $res) { continue }
        if ($DryRun) { $bad += "$t(result=$res; would nudge)"; continue }
        try { Start-ScheduledTask -TaskName $t -ErrorAction Stop; $healed += $t } catch { $bad += "$t(result=$res; nudge failed)" }
    }
    if ($healed.Count -gt 0) { Write-Heal "wiki-crons" "nudged" ($healed -join ",") }
    if ($bad.Count -eq 0 -and $healed.Count -eq 0) { Add-Result "wiki-crons" "PASS" "all wiki crons Ready (no failed result; HAS_NOT_RUN is benign)"; return }
    if ($bad.Count -gt 0) {
        $d = "issues: " + ($bad -join "; ")
        if ($healed.Count -gt 0) { $d += " | nudged: " + ($healed -join ",") }
        Add-Result "wiki-crons" "ESCALATE" $d; return
    }
    Add-Result "wiki-crons" "HEALED" ("nudged failed wiki crons: " + ($healed -join ","))
}

# --- A10: local main not drifted (auto-heal = ff-pull). The common drift is
# benign: local main trails origin after the factory merges PRs, while the working
# tree carries only UNTRACKED new docs (e.g. plans), regenerable graphify-out churn,
# and the live-appended factory-metrics.jsonl. NONE of those block a fast-forward,
# so we now auto-heal them instead of nagging. We ESCALATE only when there are
# genuinely uncommitted TRACKED edits a ff could clobber -- a daily cron must not
# silently commit or stash a human's in-progress work. (Monotonic toward safe: we
# discard ONLY graphify-out, which is generated output this check already ignores and
# which `graphify update` regenerates; we never touch real source or delete data.) --
Run-Check "main-drift" {
    Push-Location $ProjectRoot
    try {
        try { & git fetch origin --quiet } catch {}
        $local  = (& git rev-parse main | Out-String).Trim()
        $origin = (& git rev-parse origin/main | Out-String).Trim()
        if (-not $local -or -not $origin) { Add-Result "main-drift" "SKIP" "could not read main/origin refs"; return }
        if ($local -eq $origin) { Add-Result "main-drift" "PASS" "local main == origin/main"; return }
        $behind = (& git rev-list --count "main..origin/main" | Out-String).Trim()
        # Only uncommitted TRACKED changes can block a ff. Untracked files (??) ride
        # along untouched; graphify-out + factory-metrics are disposable/expected.
        $blocking = @(& git status --porcelain | Where-Object {
            $_ -and ($_ -notmatch '^\?\?') -and ($_ -notmatch 'graphify-out/') -and ($_ -notmatch 'factory-metrics\.jsonl')
        })
        if ($blocking.Count -gt 0) {
            Add-Result "main-drift" "ESCALATE" "local main $behind behind origin AND has uncommitted TRACKED changes a fast-forward could clobber: $($blocking -join '; '). Commit or stash them and it auto-ff's next run. (untracked files, graphify-out, factory-metrics are ignored.)"; return
        }
        if ($DryRun) { Add-Result "main-drift" "ESCALATE" "local main behind origin by $behind (dry-run; would discard graphify-out churn + ff-pull; untracked files preserved)"; return }
        # Discard regenerable graphify-out churn so it cannot block the fast-forward.
        try { & git checkout -- graphify-out/ 2>$null | Out-Null } catch {}
        try { & git pull --ff-only origin main | Out-Null } catch {}
        $local2 = (& git rev-parse main | Out-String).Trim()
        if ($local2 -eq $origin) {
            Write-Heal "main-drift" "ff-pulled" "advanced local main $behind commit(s) to origin (untracked files preserved)"
            Add-Result "main-drift" "HEALED" "local main was $behind behind origin; fast-forwarded clean (untracked files left in place)"
        } else {
            Add-Result "main-drift" "ESCALATE" "local main still $behind behind after ff attempt (an incoming commit likely conflicts with an untracked path). Investigate."
        }
    } finally { Pop-Location }
}

# --- A11: heartbeat alive (watch-the-watchers, No-Dead-End P2). The daily
# integrity run watches the factory's ENGINE: if the 5-min heartbeat is gone,
# disabled, or wedged-idle, features silently stop shipping and nothing else would
# notice. A long RUNNING session is HEALTHY (the heartbeat can run a while launching
# goals -- a frozen log + "already running" is a healthy long run, not a failure);
# only a Ready task that has not fired in hours is stuck. Escalate -> tracked card.
# The reciprocal NUDGE (re-run a stale evidence-check) lives in the heartbeat's
# Ensure-EvidenceCheck, so neither watcher can die unnoticed. The evidence-check
# does NOT auto-Start the heartbeat (double-driving the engine is risky; a stuck
# trigger needs re-registration, not a blind Start). -----------------------------
Run-Check "heartbeat-alive" {
    $task = Get-ScheduledTask -TaskName "FactoryHeartbeat" -ErrorAction SilentlyContinue
    if (-not $task) { Add-Result "heartbeat-alive" "ESCALATE" "FactoryHeartbeat task is GONE -- the factory engine is not scheduled; features will not ship. Re-register it (.claude/scripts heartbeat registration)."; return }
    if ($task.State -eq "Disabled") { Add-Result "heartbeat-alive" "ESCALATE" "FactoryHeartbeat is DISABLED -- the factory is paused; re-enable (Enable-ScheduledTask FactoryHeartbeat) or confirm the pause is intentional."; return }
    if ($task.State -eq "Running")  { Add-Result "heartbeat-alive" "PASS" "heartbeat running (long session in progress -- healthy)"; return }
    $info = Get-ScheduledTaskInfo -TaskName "FactoryHeartbeat" -ErrorAction SilentlyContinue
    if (-not $info -or -not $info.LastRunTime) { Add-Result "heartbeat-alive" "ESCALATE" "FactoryHeartbeat is registered but has no LastRunTime -- it has never run. Check its trigger/history."; return }
    $ageMin = ((Get-Date) - $info.LastRunTime).TotalMinutes
    if ($ageMin -le 120) { Add-Result "heartbeat-alive" "PASS" ("heartbeat alive (last run " + [int]$ageMin + "m ago; 5-min cadence)"); return }
    Add-Result "heartbeat-alive" "ESCALATE" ("FactoryHeartbeat is Ready but has not run in " + [int]$ageMin + "m (5-min cadence -- the trigger is stuck). Check Task Scheduler history; re-register if needed.")
}

# --- summary + audit + notify ------------------------------------------------
$pass   = @($Results | Where-Object { $_.status -eq "PASS" }).Count
$healed = @($Results | Where-Object { $_.status -eq "HEALED" }).Count
$esc    = @($Results | Where-Object { $_.status -eq "ESCALATE" -or $_.status -eq "FAIL" }).Count
$skip   = @($Results | Where-Object { $_.status -eq "SKIP" }).Count

$overall = "OK"
if ($healed -gt 0) { $overall = "HEALED" }
if ($esc -gt 0)    { $overall = "ATTENTION" }

$mode = "live"; if ($DryRun) { $mode = "dry-run" }
$out = @("checked: $(Now)", "mode:    $mode", "overall: $overall", "tally:   pass=$pass healed=$healed escalate=$esc skip=$skip", "")
foreach ($r in $Results) { $out += ("[{0,-9}] {1} :: {2}" -f $r.status, $r.name, $r.detail) }
try { Set-Content -Path $HealthFile -Value $out -Encoding UTF8 } catch {}

# --- No-Dead-End action sink: every non-PASS result terminates in a TRACKED
# Linear card, not just an ephemeral Telegram line (plans/2026-06-05-no-dead-end-
# outputs.html). All card ops are idempotent (a stable dedup key -> update/no-op,
# never duplicate) and FAIL-SOFT (wrapped so a Linear hiccup can never break the
# heal/escalate loop or the exit code). Tracked-only: factory-enqueue files with
# system-health, NO factory label, so the heartbeat never auto-builds it.
#
#   1. ESCALATE/FAIL -> file/refresh an escalate-<check> alert card.
#   2. PASS/HEALED   -> self-close any open escalate-<check> card (condition
#      verifiably cleared / auto-fixed). SKIP is deliberately NOT a close --
#      "couldn't verify" is not "resolved", so a SKIP leaves the alert standing.
#   3. chronic heal  -> a check that auto-healed >=N times in M days files a
#      chronic-<check> root-cause card: a heal that keeps re-firing is masking a
#      recurring defect (the cure must not carry the disease -- sensor-to-actuator).
$EnqueueScript = Join-Path $PSScriptRoot "factory-enqueue.ps1"

function Invoke-Card {
    # FAIL-SOFT wrapper around factory-enqueue.ps1 -- a Linear error must never
    # break the integrity loop. Honors -DryRun. Surfaces only ACTION lines
    # (CREATED/RESOLVED/WOULD-*); idempotent no-ops (EXISTS/NO-OPEN-CARD) stay
    # quiet so the run log is signal-only.
    param([string[]]$CardArgs)
    if (-not (Test-Path $EnqueueScript) -or -not $LinearKey) { return }
    $full = @("-NoProfile", "-File", $EnqueueScript) + $CardArgs
    if ($DryRun) { $full += "-DryRun" }
    try {
        & powershell.exe @full | ForEach-Object {
            if ($_ -match '^(CREATED|RESOLVED|WOULD-CREATE|WOULD-RESOLVE)') { Write-Output ("  [card] " + $_) }
        }
    } catch {}
}

if ((Test-Path $EnqueueScript) -and $LinearKey) {
    # 1 + 2: per-check alert lifecycle (file on ESCALATE/FAIL, self-close on PASS/HEALED).
    foreach ($r in $Results) {
        $key = "escalate-" + $r.name
        if ($r.status -eq "ESCALATE" -or $r.status -eq "FAIL") {
            Invoke-Card @(
                "-Title", ("Integrity: " + $r.name),
                "-Body", ("factory-evidence-check escalation.`n`nCheck: " + $r.name + "`nDetail: " + $r.detail + "`n`nTracked-only (system-health, no factory label). Auto-closes when the underlying condition clears."),
                "-Label", "system-health",
                "-DedupKey", $key)
        }
        elseif ($r.status -eq "PASS" -or $r.status -eq "HEALED") {
            Invoke-Card @(
                "-Resolve",
                "-DedupKey", $key,
                "-Comment", ("Auto-closed by factory-evidence-check at " + (Now) + ": check '" + $r.name + "' is now " + $r.status + " (" + $r.detail + ")."))
        }
    }

    # 3: chronic-heal sensor. Read the heal ledger; count LIVE (non-dry-run) heals
    # per check inside the window; any check at/over the threshold files a
    # chronic-<check> root-cause card. main-drift is excluded -- its ff-pull heal is
    # normal operation (local main trailing origin after a merge), not a defect.
    $ChronicWindowDays = 14
    $ChronicThreshold  = 3
    $ChronicExclude    = @("main-drift")
    if (Test-Path $HealLog) {
        $cutoff = (Get-Date).AddDays(-$ChronicWindowDays)
        # Count DISTINCT DAYS a check healed, NOT raw records. A single run can emit
        # many heal records in one batch (e.g. metrics-capture marks N missing issues
        # in one pass, all at the same timestamp) -- that is ONE event, not chronic
        # recurrence. "Chronic" = the same heal recurs across separate days. Distinct-
        # day is also the conservative direction (it under-counts same-day re-runs),
        # so the sensor never cries wolf on a one-shot batch.
        $days = @{}
        foreach ($line in (Get-Content $HealLog)) {
            if (-not ($line -and $line.Trim())) { continue }
            $rec = $null; try { $rec = $line | ConvertFrom-Json } catch { continue }
            if (-not $rec.check -or -not $rec.ts) { continue }
            if ($rec.dryrun) { continue }
            if ($ChronicExclude -contains $rec.check) { continue }
            $t = $null; try { $t = [datetime]::Parse($rec.ts) } catch { continue }
            if ($t -lt $cutoff) { continue }
            $day = $t.ToString("yyyy-MM-dd")
            if (-not $days.ContainsKey($rec.check)) { $days[$rec.check] = New-Object System.Collections.Generic.HashSet[string] }
            [void]$days[$rec.check].Add($day)
        }
        foreach ($chk in @($days.Keys)) {
            $n = $days[$chk].Count
            if ($n -lt $ChronicThreshold) { continue }
            Invoke-Card @(
                "-Title", ("Chronic heal: " + $chk),
                "-Body", ("factory-evidence-check chronic-heal sensor.`n`nCheck '" + $chk + "' auto-healed on " + $n + " distinct day(s) in the last " + $ChronicWindowDays + " days. A heal that keeps re-firing across days is masking a recurring root cause -- the auto-heal is treating the symptom, not the disease. Investigate WHY '" + $chk + "' keeps breaking and fix the source.`n`nEvidence: .claude/logs/factory-heal.jsonl (filter check=" + $chk + ")."),
                "-Label", "system-health",
                "-DedupKey", ("chronic-" + $chk))
        }
    }
}

$msgParts = @()
if ($Heals.Count -gt 0)       { $msgParts += ("AUTO-HEALED -> " + ($Heals -join " | ")) }
if ($Escalations.Count -gt 0) { $msgParts += ("NEEDS YOU -> " + ($Escalations -join " | ")) }
if ($msgParts.Count -gt 0 -and -not $DryRun -and $TelegramBridge -and (Test-Path $TelegramBridge)) {
    $msg = "factory-evidence-check [$overall]: " + ($msgParts -join "  ||  ")
    try { & node $TelegramBridge notify $msg | Out-Null } catch {}
}

foreach ($r in $Results) { Write-Output ("[{0}] {1} :: {2}" -f $r.status, $r.name, $r.detail) }
Write-Output "overall: $overall (pass=$pass healed=$healed escalate=$esc skip=$skip; mode=$mode)"

if ($esc -gt 0) { exit 1 } else { exit 0 }
