# memory-hygiene-check.ps1
# Deterministic (ZERO-token) sensor over a Claude Code file-memory store: detects the
# exact drift the "dreaming" loop reconciles. Two tiers:
#   HARD (exit 2 -- the heartbeat REVERTS a dream that trips these): index over the size
#     cap, orphan pointer (index -> missing topic file), un-indexed topic file (lost pointer).
#   SOFT (reported, never reverts): an over-verbose index hook -- improvement fodder the
#     dream job works down over time, not a structural break.
# Monotonic-toward-safe: a dream that breaks a HARD invariant is rolled back, never kept.
# ASCII-only on purpose: PS 5.1 + UTF-8-no-BOM mangles non-ASCII.

param(
    [string]$MemoryDir = "$env:USERPROFILE\.claude\projects\C--AI-Projects-real-estate-deal-ecosystem\memory",
    [int]$CapBytes = 24400,
    [int]$MaxHookLen = 200,
    [switch]$Quiet
)

$index = Join-Path $MemoryDir "MEMORY.md"
if (-not (Test-Path $index)) { Write-Output "MISSING: $index"; exit 2 }

$hard = @()
$soft = @()

$bytes = (Get-Item $index).Length
if ($bytes -gt $CapBytes) { $hard += "SIZE: MEMORY.md is $bytes bytes (cap $CapBytes)" }

$lines  = @(Get-Content $index -Encoding UTF8)
$linkRx = [regex]'^\s*-\s*\[[^\]]+\]\(([^)]+)\)\s*(.*)$'
$indexed = @{}
$ln = 0
foreach ($line in $lines) {
    $ln++
    $m = $linkRx.Match($line)
    if (-not $m.Success) { continue }
    $target = $m.Groups[1].Value
    $hook   = $m.Groups[2].Value      # everything after the link (incl. the separator)
    $indexed[$target] = $true
    if ($hook.Length -gt $MaxHookLen) { $soft += "VERBOSE: L$ln hook is $($hook.Length) chars (>$MaxHookLen)" }
    if ($target -notmatch '^[a-z]+://' -and $target -like '*.md') {
        if (-not (Test-Path (Join-Path $MemoryDir $target))) { $hard += "ORPHAN: index L$ln points to missing '$target'" }
    }
}

$topics = @(Get-ChildItem -LiteralPath $MemoryDir -Filter *.md -ErrorAction SilentlyContinue | Where-Object { $_.Name -ne "MEMORY.md" })
foreach ($t in $topics) {
    if (-not $indexed.ContainsKey($t.Name)) { $hard += "UNINDEXED: topic '$($t.Name)' has no MEMORY.md pointer" }
}

if (-not $Quiet) {
    if ($hard.Count -eq 0 -and $soft.Count -eq 0) {
        Write-Output "OK: memory clean ($bytes/$CapBytes bytes, $($topics.Count) topics, $($indexed.Count) pointers)"
    } else {
        Write-Output "HARD issues: $($hard.Count)   SOFT issues: $($soft.Count)   ($bytes/$CapBytes bytes, $($topics.Count) topics)"
        $hard | ForEach-Object { Write-Output "  [HARD] $_" }
        $soft | ForEach-Object { Write-Output "  [soft] $_" }
    }
}
if ($hard.Count -gt 0) { exit 2 } else { exit 0 }
