<#
.SYNOPSIS
  axi-sweep.ps1 -- the AXI conformance sweep (integration roadmap R4). Walks the
  registry of this project's agent-facing surfaces, scores each with the deployed
  AXI conformance checker, prints an AXI-compliant scorecard, and -- sensor->actuator
  -- enqueues a tracked retrofit card for any surface with a BLOCKING gap, and
  self-closes the card when a surface becomes conformant. Deterministic + zero-token;
  folds into an existing cron (wiki-cron / factory heartbeat).
  ASCII-only (PS 5.1 + UTF-8-no-BOM mangles non-ASCII).
.PARAMETER DryRun
  Print the scorecard + what WOULD be enqueued/resolved, without touching Linear.
.NOTES
  Exit codes: 0 = swept ok (blocking gaps are enqueued, not a sweep failure),
              1 = the checker is not deployed (run install-harness.ps1).
#>
[CmdletBinding()]
param([switch]$DryRun)

$ErrorActionPreference = 'Stop'
$here       = $PSScriptRoot
$checker    = Join-Path $env:USERPROFILE ".claude\skills\axi\axi-conformance-check.ps1"
$enqueue    = Join-Path $here "factory-enqueue.ps1"
$wikiSearch = "C:\AI Projects\wiki\tools\wiki-search\wiki-search.ps1"

if (-not (Test-Path $checker)) {
  Write-Output "axi-sweep: checker not deployed at $checker"
  Write-Output "help: run claude-harness/install-harness.ps1 to deploy the axi skill"
  exit 1
}

# --- registry of THIS project's agent-facing surfaces (name -> capture block) ---
# Read-only probes that produce representative output. Extend as surfaces are added.
$probes = @(
  @{ name = "graphify-query"; capture = { graphify query "deal" 2>$null } },
  @{ name = "wiki-search";    capture = { if (Test-Path $wikiSearch) { powershell -NoProfile -File $wikiSearch "agent context" 2>$null } } }
)

$rows = @()
foreach ($p in $probes) {
  $out = ""
  try { $out = (& $p.capture | Out-String) } catch { $out = "error: probe failed: $($_.Exception.Message)" }
  $tmp = Join-Path $env:TEMP ("axi-sweep-" + $p.name + ".txt")
  Set-Content -LiteralPath $tmp -Value $out
  $report = & powershell -NoProfile -File $checker -InputFile $tmp -Strict -Name $p.name
  $code = $LASTEXITCODE
  $pass = 0; $adv = 0; $fail = 0
  $sumLine = ($report | Where-Object { $_ -match 'pass / .* fail' } | Select-Object -First 1)
  if ($sumLine -match '(\d+)\s+pass\s+/\s+(\d+)\s+advisory\s+/\s+(\d+)\s+fail') {
    $pass = [int]$Matches[1]; $adv = [int]$Matches[2]; $fail = [int]$Matches[3]
  }
  $verdict = if ($code -eq 2 -or $fail -gt 0) { "block" } elseif ($adv -gt 0) { "advisory" } else { "pass" }
  $rows += [pscustomobject]@{ name = $p.name; pass = $pass; advisory = $adv; fail = $fail; verdict = $verdict }
  Remove-Item -LiteralPath $tmp -ErrorAction SilentlyContinue
}

# --- AXI-compliant scorecard (content-first, definitive, aggregated, TOON-ish) ---
$nBlock = @($rows | Where-Object { $_.verdict -eq 'block' }).Count
$nAdv   = @($rows | Where-Object { $_.verdict -eq 'advisory' }).Count
$nPass  = @($rows | Where-Object { $_.verdict -eq 'pass' }).Count
$mode   = if ($DryRun) { "dry-run" } else { "actuate" }

Write-Output "axi-sweep: $($rows.Count) surfaces -- $nPass pass / $nAdv advisory / $nBlock blocking  (mode=$mode)"
Write-Output "surfaces[$($rows.Count)]{name,pass,advisory,fail,verdict}:"
foreach ($r in $rows) {
  Write-Output "  $($r.name),$($r.pass),$($r.advisory),$($r.fail),$($r.verdict)"
}

# --- sensor -> actuator: enqueue on a blocking gap, self-close when conformant ---
$actions = @()
foreach ($r in $rows) {
  $key = "axi-conf-$($r.name)"
  if ($r.verdict -eq 'block') {
    $title = "AXI: $($r.name) output has a blocking conformance gap"
    $body  = "axi-sweep flagged $($r.name): $($r.fail) blocking fail(s) + $($r.advisory) advisory. Run the axi skill's conformance checker on its output and retrofit (integration roadmap R4/R5)."
    if ($DryRun) { $actions += "WOULD-ENQUEUE $key" }
    else {
      $res = & powershell -NoProfile -File $enqueue -Title $title -Body $body -Label system-health -DedupKey $key 2>&1
      $actions += ("enqueue $key -> " + ($res | Select-Object -Last 1))
    }
  } else {
    if ($DryRun) { $actions += "WOULD-RESOLVE-IF-OPEN $key" }
    else {
      $res = & powershell -NoProfile -File $enqueue -Resolve -DedupKey $key -Comment "axi-sweep: $($r.name) now conformant (no blocking gaps)" 2>&1
      $actions += ("resolve $key -> " + ($res | Select-Object -Last 1))
    }
  }
}

Write-Output ""
Write-Output ("actions[{0}]:" -f $actions.Count)
foreach ($a in $actions) { Write-Output ("  " + $a) }
Write-Output ""
if ($nBlock -gt 0) {
  Write-Output ("help: {0} surface(s) blocking -- retrofit cards enqueued; fix via the axi skill" -f $nBlock)
} else {
  Write-Output "help: no blocking gaps; advisory rows are non-blocking polish (re-run after a retrofit)"
}
exit 0
