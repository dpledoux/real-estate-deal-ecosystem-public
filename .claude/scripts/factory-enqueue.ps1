# factory-enqueue.ps1
#
# The No-Dead-End "action sink" card lifecycle tool (P1 of
# plans/2026-06-05-no-dead-end-outputs.html). Files / resolves a TRACKED-ONLY
# Linear card in the `Factory Self-Improvement` project so no factory output
# dead-ends in text. TRACKED-ONLY = the card carries its category label
# (system-health / from-retro) but NOT the `factory` label, so the heartbeat's
# eligibility query (factory-heartbeat.ps1 filters labels.name == "factory")
# never auto-builds it. You glance and route; the single human gate stays intact.
#
# Two modes, both keyed off a stable -DedupKey embedded as a hidden title marker:
#   ENQUEUE (default): create-or-noop. A re-enqueue of the same key updates the
#     existing OPEN card instead of duplicating (the "enqueue floods Linear"
#     mitigation). Monotonic-toward-safe: only ever creates a card.
#   RESOLVE (-Resolve): close-or-noop. When an alert's condition clears, move the
#     matching OPEN card to Done (with a resolution comment). This is the
#     self-closing half -- an alert card that lingers after its condition cleared
#     is itself a dead end. No open card with that key -> harmless no-op.
#
# Shared by factory-evidence-check.ps1 (integrity alerts: enqueue on
# ESCALATE/FAIL, resolve on PASS/HEALED + chronic-heal root-cause cards) + the
# weekly factory-retro (proposals). ASCII-only (PS 5.1 + UTF-8-no-BOM mangles
# non-ASCII).
#
# Test:
#   powershell -NoProfile -File factory-enqueue.ps1 -Title "T" -Label system-health -DedupKey k1 -DryRun
#   powershell -NoProfile -File factory-enqueue.ps1 -Title "T" -Label system-health -DedupKey k1
#   powershell -NoProfile -File factory-enqueue.ps1 -Resolve -DedupKey k1 -Comment "cleared" -DryRun
#   powershell -NoProfile -File factory-enqueue.ps1 -Resolve -DedupKey k1

param(
  [Parameter(Mandatory = $true, ParameterSetName = "Enqueue")][string]$Title,
  [Parameter(ParameterSetName = "Enqueue")][string]$Body = "",
  [Parameter(ParameterSetName = "Enqueue")][ValidateSet("system-health", "from-retro")][string]$Label = "system-health",
  [Parameter(Mandatory = $true)][string]$DedupKey,
  [Parameter(Mandatory = $true, ParameterSetName = "Resolve")][switch]$Resolve,
  [Parameter(ParameterSetName = "Resolve")][string]$Comment = "",
  [switch]$DryRun
)

$ErrorActionPreference = "Stop"

# --- roots + config (resolve project.root from config, like the evidence-check) ---
$ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$ConfigFile  = Join-Path $ProjectRoot ".claude\factory.config.json"
$Cfg = Get-Content -LiteralPath $ConfigFile -Raw | ConvertFrom-Json
if ($Cfg.project -and $Cfg.project.root) { $ProjectRoot = $Cfg.project.root }

$TeamId    = $Cfg.linear.team.id
$BacklogId = $Cfg.linear.states.Backlog
$DoneId    = $Cfg.linear.states.Done
$ProjectId = $null
if ($Cfg.linear.projects) { $ProjectId = $Cfg.linear.projects.factorySelfImprovement }

if (-not $ProjectId) { Write-Error "factory.config.json: linear.projects.factorySelfImprovement is missing"; exit 2 }
if ($Resolve) {
  if (-not $DoneId) { Write-Error "factory.config.json: linear.states.Done is missing (needed to self-close)"; exit 2 }
} else {
  $LabelId = $Cfg.linear.labels."$Label"
  if (-not $LabelId) { Write-Error "factory.config.json: linear.labels.$Label is missing"; exit 2 }
}

# --- Linear API key (same source the evidence-check uses) ---
$LinearKey = ""
$EnvFile = Join-Path $ProjectRoot ".claude\.factory.env.local"
if (Test-Path $EnvFile) {
  $rawenv = (Get-Content $EnvFile -Raw).Trim()
  if ($rawenv -match "(?:LINEAR_API_KEY=)?(lin_api_[^\s]+)") { $LinearKey = $Matches[1] }
}
if (-not $LinearKey) { Write-Error "no LINEAR_API_KEY found in .claude/.factory.env.local"; exit 2 }

function Invoke-Linear {
  param([string]$Query, $Variables = $null)
  $payload = @{ query = $Query }
  if ($Variables) { $payload.variables = $Variables }
  $body = ($payload | ConvertTo-Json -Depth 12 -Compress)
  return Invoke-RestMethod -Uri "https://api.linear.app/graphql" -Method POST -ContentType "application/json" `
    -Headers @{ Authorization = $LinearKey } -Body $body -TimeoutSec 25
}

# Hidden dedup marker embedded in the title so enqueues update-not-duplicate and
# resolves can find the exact card that an earlier enqueue opened.
$marker = "[ndc:$DedupKey]"

# --- shared: is there already an OPEN card with this marker in the project? ---
$q = 'query($p:ID!){ issues(filter:{ project:{ id:{ eq:$p } }, state:{ type:{ neq:"completed" } } }, first:100){ nodes{ id identifier title } } }'
try {
  $r = Invoke-Linear $q @{ p = $ProjectId }
  # Use literal .Contains (NOT -like): the marker contains [..] which -like would
  # mis-read as a wildcard character class ("invalid wildcard pattern").
  $existing = @($r.data.issues.nodes) | Where-Object { $_.title -and $_.title.Contains($marker) } | Select-Object -First 1
} catch {
  Write-Error ("Linear dedup query failed: " + $_.Exception.Message); exit 3
}

# =====================================================================
# RESOLVE: close the matching open card (self-close-on-resolve).
# =====================================================================
if ($Resolve) {
  if (-not $existing) {
    Write-Output ("NO-OPEN-CARD for '$DedupKey' (nothing to resolve; idempotent no-op)")
    exit 0
  }
  if ($DryRun) {
    Write-Output ("WOULD-RESOLVE [{0}] {1} -> Done [dry-run]" -f $existing.identifier, $existing.title)
    exit 0
  }
  if ($Comment) {
    $cm = 'mutation($id:String!,$body:String!){ commentCreate(input:{ issueId:$id, body:$body }){ success } }'
    try { Invoke-Linear $cm @{ id = $existing.id; body = $Comment } | Out-Null } catch {}
  }
  $um = 'mutation($id:String!,$s:String!){ issueUpdate(id:$id, input:{ stateId:$s }){ success issue{ identifier url } } }'
  $res = Invoke-Linear $um @{ id = $existing.id; s = $DoneId }
  if ($res.data.issueUpdate.success) {
    Write-Output ("RESOLVED [{0}] {1} -> Done" -f $existing.identifier, $res.data.issueUpdate.issue.url)
    exit 0
  } else {
    Write-Error ("issueUpdate (resolve) failed: " + ($res | ConvertTo-Json -Depth 6 -Compress)); exit 4
  }
}

# =====================================================================
# ENQUEUE: create-or-noop the tracked-only card.
# =====================================================================
$fullTitle = "$Title $marker"

if ($existing) {
  Write-Output ("EXISTS [{0}] {1} (idempotent no-op)" -f $existing.identifier, $existing.title)
  exit 0
}

if ($DryRun) {
  Write-Output ("WOULD-CREATE tracked-only card: '$fullTitle' (label=$Label, project=factory-self-improvement, NO factory label) [dry-run]")
  exit 0
}

# --- create the tracked-only card: Backlog, the project, the one category label ---
$m = 'mutation($input:IssueCreateInput!){ issueCreate(input:$input){ success issue{ identifier url } } }'
$issueInput = @{
  teamId      = $TeamId
  projectId   = $ProjectId
  stateId     = $BacklogId
  labelIds    = @($LabelId)
  title       = $fullTitle
  description = $Body
}
$res = Invoke-Linear $m @{ input = $issueInput }
if ($res.data.issueCreate.success) {
  $iss = $res.data.issueCreate.issue
  Write-Output ("CREATED [{0}] {1}" -f $iss.identifier, $iss.url)
  exit 0
} else {
  Write-Error ("issueCreate failed: " + ($res | ConvertTo-Json -Depth 6 -Compress)); exit 4
}
