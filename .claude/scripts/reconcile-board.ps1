# reconcile-board.ps1
#
# Move 4 (plans/2026-06-16-factory-wave3-leaner-topology-hillclimbing.html P6 /
# 2026-06-12-factory-postmortem-and-redesign.html Move 4): Linear off the agent
# critical path. git + the PR are the factory's STATE OF RECORD; Linear is a
# PROJECTION the human watches. This script is the one-way actuator that catches
# the board up POST-HOC from git, so a build that reached a merged PR while Linear
# was unreachable has its card corrected on the next reconcile pass.
#
# It is ONE-WAY (git is authoritative; Linear never writes back to git), FORWARD-ONLY
# (it only ever ADVANCES an issue along Backlog<Todo<InProgress<InReview<Done -- it
# never moves a card backward, so a legitimate Done is never undone), IDEMPOTENT
# (writes only a state that differs), and FAIL-OPEN (any per-issue error is logged
# and skipped; a Linear/gh outage degrades freshness, never correctness).
#
# Desired state is derived from git/PR evidence:
#   merged PR      -> Done
#   open PR        -> In Review
#   branch, no PR  -> In Progress
# The reconciler advances the Linear card to that rank iff it is currently behind it.
#
# ASCII-only (PS 5.1 + UTF-8-no-BOM mangles non-ASCII). No ternary / ?? / && (5.1).
#
# Usage:
#   powershell -NoProfile -File reconcile-board.ps1 -DryRun   # show the reconciliation, mutate nothing
#   powershell -NoProfile -File reconcile-board.ps1           # apply it (advance-only)

param(
  [switch]$DryRun,
  [int]$PrLimit = 200,
  # Scope: only reconcile merged PRs newer than this many hours (open PRs + active branches are
  # ALWAYS in scope). 0 = no cutoff (full reconcile -- the manual/demo mode). The heartbeat calls
  # with a window a few wakes wide so the per-wake pass stays cheap (it queries Linear once per
  # in-scope issue, and a historical Done issue can never drift).
  [double]$SinceHours = 0
)

$ErrorActionPreference = "Stop"

# --- roots + config ---
$ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$ConfigFile  = Join-Path $ProjectRoot ".claude\factory.config.json"
$Cfg = Get-Content -LiteralPath $ConfigFile -Raw | ConvertFrom-Json
if ($Cfg.project -and $Cfg.project.root) { $ProjectRoot = $Cfg.project.root }

# Pipeline rank (forward-only). Map each Linear state UUID to its rank.
$StateIds = @{
  Backlog    = $Cfg.linear.states.Backlog
  Todo       = $Cfg.linear.states.Todo
  InProgress = $Cfg.linear.states.InProgress
  InReview   = $Cfg.linear.states.InReview
  Done       = $Cfg.linear.states.Done
}
$Rank = @{}
$Rank[$StateIds.Backlog]    = 0
$Rank[$StateIds.Todo]       = 1
$Rank[$StateIds.InProgress] = 2
$Rank[$StateIds.InReview]   = 3
$Rank[$StateIds.Done]       = 4

# --- Linear API key (same source as factory-enqueue / the heartbeat) ---
$LinearKey = ""
$GhToken   = ""
$EnvFile = Join-Path $ProjectRoot ".claude\.factory.env.local"
if (Test-Path $EnvFile) {
  $rawenv = (Get-Content $EnvFile -Raw).Trim()
  if ($rawenv -match "(?:LINEAR_API_KEY=)?(lin_api_[^\s]+)") { $LinearKey = $Matches[1] }
  if ($rawenv -match "GH_TOKEN=([^\s]+)")                    { $GhToken   = $Matches[1] }
  elseif ($rawenv -match "(ghp_[^\s]+|github_pat_[^\s]+)")   { $GhToken   = $Matches[1] }
}
if (-not $LinearKey) { Write-Error "no LINEAR_API_KEY found in .claude/.factory.env.local"; exit 2 }
# Headless gh needs GH_TOKEN (S4U has no keyring). Set it for the gh calls if we found one.
if ($GhToken) { $env:GH_TOKEN = $GhToken }

function Invoke-Linear {
  param([string]$Query, $Variables = $null)
  $payload = @{ query = $Query }
  if ($Variables) { $payload.variables = $Variables }
  $body = ($payload | ConvertTo-Json -Depth 12 -Compress)
  return Invoke-RestMethod -Uri "https://api.linear.app/graphql" -Method POST -ContentType "application/json" `
    -Headers @{ Authorization = $LinearKey } -Body $body -TimeoutSec 25
}

# Merged-PR recency cutoff (UTC). $null = no cutoff (full reconcile).
$Cutoff = $null
if ($SinceHours -gt 0) { $Cutoff = (Get-Date).ToUniversalTime().AddHours(-$SinceHours) }

# issueId (REA-90) -> { rank; why } from git/PR evidence. Higher rank wins.
$desired = @{}
# Every issue id that has ANY factory PR (merged or open), regardless of the recency cutoff. The PR
# is the AUTHORITATIVE signal: a stale merged branch that lingers on origin (origin has dozens that
# --delete-branch never reaped) must NOT be read as "In Progress" -- its PR already governs its state.
$hasPr = @{}
function Set-Desired {
  param([string]$IssueId, [int]$RankVal, [string]$Why)
  if (-not $IssueId) { return }
  # Only a canonical Linear identifier (TEAM-NUMBER) is an issue branch; ad-hoc fix/infra branches
  # under factory/* (e.g. factory/ci-dark-window, factory/REA-25-ci-fix) are not issues -> ignore.
  if ($IssueId -notmatch '^[A-Z][A-Z0-9]*-\d+$') { return }
  if ((-not $desired.ContainsKey($IssueId)) -or ($RankVal -gt $desired[$IssueId].rank)) {
    $desired[$IssueId] = @{ rank = $RankVal; why = $Why }
  }
}

# --- source 1: PRs (the authoritative signal for In Review / Done) ---
try {
  $prJson = & gh pr list --state all --limit $PrLimit --json number,headRefName,state,mergedAt 2>$null
  if ($LASTEXITCODE -eq 0 -and $prJson) {
    $prs = $prJson | ConvertFrom-Json
    foreach ($pr in $prs) {
      if ($pr.headRefName -notmatch '^factory/(.+)$') { continue }
      $id = $Matches[1].Trim()
      if ($id -notmatch '^[A-Z][A-Z0-9]*-\d+$') { continue }  # canonical Linear ids only
      $hasPr[$id] = $true   # mark BEFORE the cutoff filter, so a stale branch is suppressed even for an old merge
      if ($pr.mergedAt) {
        # forward-only scope: skip merges older than the window (a historical Done can't drift)
        if ($Cutoff) {
          $md = $null
          try { $md = ([datetime]$pr.mergedAt).ToUniversalTime() } catch {}
          if ($md -and $md -lt $Cutoff) { continue }
        }
        Set-Desired $id 4 ("PR #{0} merged" -f $pr.number)
      }
      elseif ($pr.state -eq "OPEN") { Set-Desired $id 3 ("PR #{0} open" -f $pr.number) }
      # CLOSED-not-merged (abandoned) -> no forward signal; leave the card as-is.
    }
  } else {
    Write-Output "reconcile-board: gh pr list unavailable (skipping PR evidence; will still use branches)"
  }
} catch {
  Write-Output ("reconcile-board: gh PR query failed (fail-open): " + $_.Exception.Message)
}

# --- source 2: remote factory/* branches without a PR (-> In Progress) ---
try {
  $refs = & git -C $ProjectRoot ls-remote --heads origin "factory/*" 2>$null
  if ($LASTEXITCODE -eq 0 -and $refs) {
    foreach ($line in ($refs -split "`n")) {
      if ($line -match 'refs/heads/factory/(.+)$') {
        $bid = $Matches[1].Trim()
        if ($hasPr.ContainsKey($bid)) { continue }   # PR is authoritative -> ignore the stale branch
        Set-Desired $bid 2 "branch exists, no PR yet"
      }
    }
  }
} catch {
  Write-Output ("reconcile-board: git ls-remote failed (fail-open): " + $_.Exception.Message)
}

if ($desired.Count -eq 0) {
  Write-Output "reconcile-board: no factory/* branches or PRs found -- nothing to reconcile (clean)."
  exit 0
}

# rank -> the target state UUID
$RankToState = @{ 2 = $StateIds.InProgress; 3 = $StateIds.InReview; 4 = $StateIds.Done }

$advanced = 0; $insync = 0; $skipped = 0
foreach ($id in ($desired.Keys | Sort-Object)) {
  $d = $desired[$id]
  $targetState = $RankToState[$d.rank]
  # current Linear state for this identifier (fail-open if unreachable / unknown id)
  try {
    $q = 'query($id:String!){ issue(id:$id){ id identifier state{ id name } } }'
    $r = Invoke-Linear $q @{ id = $id }
    $iss = $r.data.issue
  } catch {
    Write-Output ("  SKIP {0}: Linear lookup failed (fail-open): {1}" -f $id, $_.Exception.Message); $skipped++; continue
  }
  if (-not $iss) { Write-Output ("  SKIP {0}: no such Linear issue" -f $id); $skipped++; continue }

  $curRank = 0
  if ($Rank.ContainsKey($iss.state.id)) { $curRank = $Rank[$iss.state.id] }
  if ($d.rank -le $curRank) {
    $insync++
    continue   # already at or ahead of the git-derived state -> forward-only no-op
  }

  $targetName = ($StateIds.GetEnumerator() | Where-Object { $_.Value -eq $targetState } | Select-Object -First 1).Key
  if ($DryRun) {
    Write-Output ("  WOULD-ADVANCE {0}: {1} -> {2}  ({3}) [dry-run]" -f $id, $iss.state.name, $targetName, $d.why)
    $advanced++
    continue
  }
  try {
    $um = 'mutation($id:String!,$s:String!){ issueUpdate(id:$id, input:{ stateId:$s }){ success } }'
    $res = Invoke-Linear $um @{ id = $iss.id; s = $targetState }
    if ($res.data.issueUpdate.success) {
      Write-Output ("  ADVANCED {0}: {1} -> {2}  ({3})" -f $id, $iss.state.name, $targetName, $d.why)
      $advanced++
    } else {
      Write-Output ("  SKIP {0}: issueUpdate returned not-success (fail-open)" -f $id); $skipped++
    }
  } catch {
    Write-Output ("  SKIP {0}: issueUpdate failed (fail-open): {1}" -f $id, $_.Exception.Message); $skipped++
  }
}

$verb = "reconciled"
if ($DryRun) { $verb = "would reconcile (dry-run)" }
Write-Output ("reconcile-board: {0} -- advanced {1}, in-sync {2}, skipped {3} (of {4} factory issues seen)" -f $verb, $advanced, $insync, $skipped, $desired.Count)
exit 0
