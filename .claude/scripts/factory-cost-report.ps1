# factory-cost-report.ps1
# Weekly TOKEN/COST report -- the actuator half of the Track 2 cost sensor->loop.
# Two views: (a) per-issue goal-session spend from .claude/logs/factory-billing.jsonl
# (clean per-worktree attribution, written at reap by the heartbeat's Get-WorktreeUsage),
# and (b) a GLOBAL weekly sweep of every Claude Code session transcript under
# ~/.claude/projects (the same per-message usage the Anthropic usage view bills),
# which captures interactive + cron sessions too. Fires a self-calibrating Telegram
# ALARM when this week's effective spend anomalously exceeds the recent trend.
# Deterministic (no model call). Launched detached + weekly by the heartbeat.
# ASCII-only on purpose: PS 5.1 + UTF-8-no-BOM mangles non-ASCII.

$ProjectRoot = "C:\AI Projects\real-estate-deal-ecosystem"
$Billing     = "$ProjectRoot\.claude\logs\factory-billing.jsonl"
$ReportFile  = "$ProjectRoot\.claude\logs\factory-cost-report.txt"
$TrendFile   = "$ProjectRoot\.claude\logs\factory-cost-trend.jsonl"
$Bridge      = "$ProjectRoot\.claude\safety\telegram-bridge.js"
$ProjectsDir = Join-Path $env:USERPROFILE ".claude\projects"
$WindowDays  = 7
$AlarmRatio  = 1.5     # alarm if this week's eff-units > this * trailing mean
$AlarmFloor  = 1.0e9   # ...and only once an absolute floor is crossed (avoid early noise)

function Now { Get-Date -Format "yyyy-MM-ddTHH:mm:ss" }

# Price per 1M INPUT tokens (USD). Output billed 5x, cache-write 1.25x, cache-read 0.1x
# of input (the standard Anthropic ratios). Version-proof prefix match. The ONE place to
# retune if list prices move. On the Pro subscription this is a NOTIONAL value -- the
# alarm watches its TREND (runaway detection), not an absolute dollar budget.
function Get-InputPrice {
    param([string]$Model)
    if ($Model -like '*opus*')   { return 15.0 }
    if ($Model -like '*sonnet*') { return 3.0 }
    if ($Model -like '*haiku*')  { return 1.0 }
    return 5.0
}

# Effective input-equivalent UNITS for one {in,out,cw,cr} bucket (model-agnostic).
function Get-EffUnits {
    param($B)
    return ([double]$B.in + 0.1 * [double]$B.cr + 1.25 * [double]$B.cw + 5.0 * [double]$B.out)
}

# USD for a per-model table @{ model = @{in;out;cw;cr} }.
function Get-EffUsd {
    param($Models)
    $usd = 0.0
    foreach ($k in @($Models.Keys)) {
        $usd += (Get-EffUnits $Models[$k]) * (Get-InputPrice $k) / 1.0e6
    }
    return $usd
}

# --- (a) per-issue goal-session spend (factory-billing.jsonl) -------------------

$issueRows = @()
$cutoff = (Get-Date).Date.AddDays(-$WindowDays)
if (Test-Path $Billing) {
    foreach ($line in (Get-Content $Billing -Encoding UTF8)) {
        if ($line.Trim() -eq "") { continue }
        try { $r = $line | ConvertFrom-Json } catch { continue }
        if (-not $r.total) { continue }          # skip legacy usage_hint records
        $ts = $null; try { $ts = [datetime]$r.ts } catch {}
        if (-not $ts -or $ts -lt $cutoff) { continue }
        $models = @{}
        if ($r.models) {
            foreach ($p in $r.models.PSObject.Properties) {
                $models[$p.Name] = @{ in = $p.Value.in; out = $p.Value.out; cw = $p.Value.cw; cr = $p.Value.cr }
            }
        }
        $issueRows += [pscustomobject]@{
            issue    = $r.issue
            wall_min = $r.wall_min
            usd      = [math]::Round((Get-EffUsd $models), 2)
            in       = [int64]$r.total.in
            out      = [int64]$r.total.out
            cw       = [int64]$r.total.cw
            cr       = [int64]$r.total.cr
        }
    }
}

# --- (b) global weekly sweep across all session transcripts --------------------

$globModels = @{}                 # model -> @{in;out;cw;cr}
$globProjects = @{}               # top-level project dir -> eff-units
$lineCut = (Get-Date).AddDays(-$WindowDays)
$rxIn  = [regex]'"input_tokens":(\d+)'
$rxOut = [regex]'"output_tokens":(\d+)'
$rxCw  = [regex]'"cache_creation_input_tokens":(\d+)'
$rxCr  = [regex]'"cache_read_input_tokens":(\d+)'
$rxMod = [regex]'"model":"([^"]+)"'
$rxTs  = [regex]'"timestamp":"([^"]+)"'

if (Test-Path $ProjectsDir) {
    $projDirs = @(Get-ChildItem -LiteralPath $ProjectsDir -Directory -ErrorAction SilentlyContinue)
    foreach ($pd in $projDirs) {
        $files = @(Get-ChildItem -LiteralPath $pd.FullName -Filter *.jsonl -Recurse -ErrorAction SilentlyContinue |
                   Where-Object { $_.LastWriteTime -ge $lineCut })
        foreach ($f in $files) {
            foreach ($line in [System.IO.File]::ReadLines($f.FullName)) {
                if ($line -notlike '*"input_tokens"*' -or $line -notlike '*"usage"*') { continue }
                $tm = $rxTs.Match($line)
                if ($tm.Success) { $lt = $null; try { $lt = [datetime]$tm.Groups[1].Value } catch {}; if ($lt -and $lt -lt $lineCut) { continue } }
                $model = "unknown"; $mm = $rxMod.Match($line); if ($mm.Success) { $model = $mm.Groups[1].Value }
                $inT = 0L; $m = $rxIn.Match($line);  if ($m.Success) { $inT = [int64]$m.Groups[1].Value }
                $outT = 0L; $m = $rxOut.Match($line); if ($m.Success) { $outT = [int64]$m.Groups[1].Value }
                $cwT = 0L; $m = $rxCw.Match($line);  if ($m.Success) { $cwT = [int64]$m.Groups[1].Value }
                $crT = 0L; $m = $rxCr.Match($line);  if ($m.Success) { $crT = [int64]$m.Groups[1].Value }
                if (-not $globModels.ContainsKey($model)) { $globModels[$model] = @{ in = 0L; out = 0L; cw = 0L; cr = 0L } }
                $globModels[$model].in += $inT; $globModels[$model].out += $outT
                $globModels[$model].cw += $cwT; $globModels[$model].cr += $crT
                $eu = ([double]$inT + 0.1 * [double]$crT + 1.25 * [double]$cwT + 5.0 * [double]$outT)
                if (-not $globProjects.ContainsKey($pd.Name)) { $globProjects[$pd.Name] = 0.0 }
                $globProjects[$pd.Name] += $eu
            }
        }
    }
}

$globUnits = 0.0; foreach ($k in @($globModels.Keys)) { $globUnits += (Get-EffUnits $globModels[$k]) }
$globUsd   = Get-EffUsd $globModels
$rawIn = 0L; $rawOut = 0L; $rawCw = 0L; $rawCr = 0L
foreach ($k in @($globModels.Keys)) { $rawIn += $globModels[$k].in; $rawOut += $globModels[$k].out; $rawCw += $globModels[$k].cw; $rawCr += $globModels[$k].cr }
$cacheBase = [double]($rawIn + $rawCw + $rawCr)
$cacheHit  = if ($cacheBase -gt 0) { [math]::Round(100.0 * [double]$rawCr / $cacheBase, 1) } else { 0 }

# --- trend + self-calibrating alarm --------------------------------------------

$priorUnits = @()
if (Test-Path $TrendFile) {
    foreach ($line in (Get-Content $TrendFile -Encoding UTF8)) {
        if ($line.Trim() -eq "") { continue }
        try { $t = $line | ConvertFrom-Json } catch { continue }
        if ($t.eff_units) { $priorUnits += [double]$t.eff_units }
    }
}
$trailing = @($priorUnits | Select-Object -Last 4)
$trailMean = if ($trailing.Count -gt 0) { ($trailing | Measure-Object -Average).Average } else { 0.0 }
$alarm = ($trailMean -gt 0 -and $globUnits -gt ($AlarmRatio * $trailMean) -and $globUnits -gt $AlarmFloor)

# append this week's snapshot to the trend
try {
    $snap = [ordered]@{ ts = (Now); eff_units = [math]::Round($globUnits, 0); usd = [math]::Round($globUsd, 2); cache_hit_pct = $cacheHit } | ConvertTo-Json -Compress
    Add-Content -Path $TrendFile -Value $snap -Encoding UTF8
} catch {}

# --- write the report ----------------------------------------------------------

$out = @()
$out += "Factory Cost Report"
$out += "generated: $(Now)"
$out += "window:    last $WindowDays days (since $($cutoff.ToString('yyyy-MM-dd')))"
$out += ""
if ($alarm) {
    $out += "*** BUDGET ALARM ***"
    $out += ("  this week eff-units {0:N0} > {1}x trailing mean {2:N0}" -f $globUnits, $AlarmRatio, $trailMean)
    $out += ""
}
$out += "GLOBAL (all sessions: factory + interactive + crons)"
$out += ("  effective spend:   ~`$$([math]::Round($globUsd,2)) (notional API-equiv)")
$out += ("  effective units:   {0:N0} input-token-equiv" -f $globUnits)
$out += ("  cache-hit ratio:   $cacheHit %")
$out += ("  raw tokens:        in {0:N0} / out {1:N0} / cache-write {2:N0} / cache-read {3:N0}" -f $rawIn, $rawOut, $rawCw, $rawCr)
if ($trailMean -gt 0) { $out += ("  trailing mean:     {0:N0} units (last {1} reports)" -f $trailMean, $trailing.Count) }
$out += ""
$out += "BY PROJECT (effective units, top 8):"
$projSorted = @($globProjects.GetEnumerator() | Sort-Object Value -Descending | Select-Object -First 8)
foreach ($p in $projSorted) { $out += ("  {0,15:N0}  {1}" -f $p.Value, $p.Key) }
$out += ""
$out += "BY MODEL (effective USD):"
$modSorted = @($globModels.GetEnumerator() | Sort-Object { Get-EffUsd @{ x = $_.Value } } -Descending)
foreach ($mk in @($globModels.Keys | Sort-Object)) {
    $b = $globModels[$mk]
    if (([int64]$b.in + [int64]$b.out + [int64]$b.cw + [int64]$b.cr) -eq 0) { continue }   # skip synthetic/empty
    $musd = [math]::Round((Get-EffUnits $b) * (Get-InputPrice $mk) / 1.0e6, 2)
    $out += ("  `$$musd  $mk  (in {0:N0} out {1:N0} cw {2:N0} cr {3:N0})" -f $b.in, $b.out, $b.cw, $b.cr)
}
$out += ""
$out += "PER-ISSUE goal sessions (this window, from factory-billing.jsonl):"
if ($issueRows.Count -eq 0) {
    $out += "  (no per-issue records yet -- the heartbeat writes one at each goal-session reap)"
} else {
    foreach ($r in @($issueRows | Sort-Object usd -Descending)) {
        $out += ("  `$$($r.usd)  $($r.issue)  ({0} min, in {1:N0} out {2:N0} cw {3:N0} cr {4:N0})" -f $r.wall_min, $r.in, $r.out, $r.cw, $r.cr)
    }
}
$out += ""
$out += "note: USD is notional (Pro subscription). The alarm tracks the TREND, not a dollar cap."

Set-Content -Path $ReportFile -Encoding UTF8 -Value $out

# --- fire the alarm (sensor->actuator) -----------------------------------------

if ($alarm -and (Test-Path $Bridge)) {
    $msg = "Factory COST ALARM: this week ~" + [math]::Round($globUsd,0) + " notional USD (" + [math]::Round($globUnits,0) + " eff-units), over " + $AlarmRatio + "x the recent trend. See .claude/logs/factory-cost-report.txt"
    try { & node $Bridge notify $msg 2>$null | Out-Null } catch {}
}

exit 0
