# factory-metrics-report.ps1
# Weekly digest of the factory loop-back ledger (.claude/factory-metrics.jsonl).
# Aggregates validator loop-backs / Blocked escalations by agent, severity, step,
# and root-cause cluster, then writes a plain-text report. Scheduled weekly via
# the FactoryWeeklyReport task. Read-only over the ledger; never alarms.
# ASCII-only on purpose: PS 5.1 + UTF-8-no-BOM mangles non-ASCII.

$ProjectRoot = "C:\AI Projects\real-estate-deal-ecosystem"
$Ledger      = "$ProjectRoot\.claude\factory-metrics.jsonl"
$ReportFile  = "$ProjectRoot\.claude\logs\factory-metrics-report.txt"
$WindowDays  = 7

function Now { Get-Date -Format "yyyy-MM-ddTHH:mm:ss" }

# --- load + parse ledger (skip placeholder/comment/malformed lines) -----------

$records = @()
if (Test-Path $Ledger) {
    foreach ($line in (Get-Content $Ledger -Encoding UTF8)) {
        if ($line.Trim() -eq "") { continue }
        try { $obj = $line | ConvertFrom-Json } catch { continue }
        # Real records have a timestamp; the leading _comment placeholder doesn't.
        if (-not $obj.ts) { continue }
        $records += $obj
    }
}

# --- no data: still write a clean report and exit 0 (not an error) -------------

if ($records.Count -eq 0) {
    Set-Content -Path $ReportFile -Encoding UTF8 -Value @(
        "Factory Weekly Metrics Report",
        "generated: $(Now)",
        "",
        "No loop-back events recorded yet. The factory has not looped a Critical",
        "back to a builder or escalated a story to Blocked. Nothing to review."
    )
    exit 0
}

# --- window the records --------------------------------------------------------

$cutoff = (Get-Date).Date.AddDays(-$WindowDays)
$recent = @($records | Where-Object {
    try { ([datetime]$_.ts) -ge $cutoff } catch { $false }
})

# --- helpers -------------------------------------------------------------------

function Format-Counts {
    param([object[]]$Items, [string]$Property)
    $Items |
        Group-Object -Property $Property |
        Sort-Object Count -Descending |
        ForEach-Object { "  {0,3}x  {1}" -f $_.Count, ($_.Name) }
}

# --- build report --------------------------------------------------------------

$out = @()
$out += "Factory Weekly Metrics Report"
$out += "generated: $(Now)"
$out += "window:    last $WindowDays days (since $($cutoff.ToString('yyyy-MM-dd')))"
$out += ""
$out += "All-time loop events: $($records.Count)"
$out += "This window:          $($recent.Count)"
$out += ""

if ($recent.Count -gt 0) {
    $out += "By agent (this window):"
    $out += (Format-Counts -Items $recent -Property "agent")
    $out += ""
    $out += "By severity (this window):"
    $out += (Format-Counts -Items $recent -Property "severity")
    $out += ""
    $out += "By pipeline step (this window):"
    $out += (Format-Counts -Items $recent -Property "step")
    $out += ""
}
else {
    $out += "(No new loop events in the window. All-time view follows.)"
    $out += ""
}

# Recurring root-cause clusters across all time (>=2 occurrences) -> retro fodder
$clusters = @($records | Group-Object -Property root_cause | Where-Object { $_.Count -ge 2 } | Sort-Object Count -Descending)
if ($clusters.Count -gt 0) {
    $out += "Recurring root causes (>=2 across all stories) -- candidates for /factory retro:"
    foreach ($c in $clusters) {
        $snippet = $c.Name
        if ($snippet.Length -gt 110) { $snippet = $snippet.Substring(0, 107) + "..." }
        $out += ("  {0,3}x  {1}" -f $c.Count, $snippet)
    }
    $out += ""
}

# Most recent few events for at-a-glance context
$out += "Most recent events:"
$tail = @($records | Sort-Object { $_.ts } -Descending | Select-Object -First 5)
foreach ($r in $tail) {
    $rc = "$($r.root_cause)"
    if ($rc.Length -gt 90) { $rc = $rc.Substring(0, 87) + "..." }
    $out += ("  [{0}] {1} {2}/{3} ({4}) - {5}" -f $r.ts, $r.issue, $r.step, $r.severity, $r.agent, $rc)
}

Set-Content -Path $ReportFile -Encoding UTF8 -Value $out
exit 0
