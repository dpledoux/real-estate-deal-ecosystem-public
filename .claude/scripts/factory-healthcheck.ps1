# factory-healthcheck.ps1
# Watchdog for the factory heartbeat. Classifies the heartbeat log tail and
# alerts the human ONLY on WARN/FAIL (silent on expected pauses / idle).
# Scheduled (S4U logon, session 0, no window) hourly via FactoryHealthCheck task
# -- see register-healthcheck.ps1. S4U not Interactive: Interactive flashes a
# conhost window on every fire even with -WindowStyle Hidden.
# ASCII-only on purpose: PS 5.1 + UTF-8-no-BOM mangles non-ASCII.

$ProjectRoot = "C:\AI Projects\real-estate-deal-ecosystem"
$LogFile     = "$ProjectRoot\.claude\logs\factory-heartbeat.log"
$HealthFile  = "$ProjectRoot\.claude\logs\factory-health.txt"

# Minutes since the last heartbeat activity before we call the runner dead.
# Heartbeat cadence is 5 min; allow generous slack for a long in-flight run.
$StaleMinutes = 20

function Now { Get-Date -Format "yyyy-MM-ddTHH:mm:ss" }

# --- read log -----------------------------------------------------------------

if (-not (Test-Path $LogFile)) {
    $status = "FAIL"
    $detail = "heartbeat log missing: $LogFile"
    $lastActivity = $null
}
else {
    $lines = @(Get-Content $LogFile -Encoding UTF8 | Where-Object { $_.Trim() -ne "" })

    # Timestamp of the most recent activity. A line is "activity" if it STARTS
    # with a timestamp (filters out the old runner's freeform summary text).
    # Collapsed idle lines look like "firstTs -> latestTs  TAG xN: ..." - we must
    # take the LAST timestamp on the line (latestTs), not the leading firstTs,
    # otherwise a long idle run looks like a dead runner.
    $lastTs = $null
    for ($i = $lines.Count - 1; $i -ge 0; $i--) {
        if ($lines[$i] -notmatch "^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}") { continue }
        $all = [regex]::Matches($lines[$i], "\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}")
        $lastTs = [datetime]$all[$all.Count - 1].Value
        break
    }
    $lastActivity = $lastTs

    # Pull the last ~12 lines as the recent window for pattern checks.
    $tail = if ($lines.Count -gt 12) { $lines[($lines.Count - 12)..($lines.Count - 1)] } else { $lines }
    $tailStr = ($tail -join "`n")

    $ageMin = if ($lastTs) { [int]((Get-Date) - $lastTs).TotalMinutes } else { 9999 }

    # --- classify (most severe wins) -----------------------------------------
    if ($tailStr -match "Unknown command:\s*/factory") {
        # Command not resolving in headless mode -> factory stalled despite GO gate.
        $status = "FAIL"
        $detail = "heartbeat logged 'Unknown command: /factory' - project slash command not discovered; factory is stalled. Check Set-Location/CWD in factory-heartbeat.ps1."
    }
    elseif ($ageMin -gt $StaleMinutes) {
        $status = "FAIL"
        $detail = "no heartbeat activity for $ageMin min (threshold $StaleMinutes). Runner or scheduled task may be dead."
    }
    elseif ($tailStr -match "exit code\s+[1-9]") {
        $status = "WARN"
        $detail = "heartbeat reported a non-zero exit code in the recent window."
    }
    elseif ($tailStr -match "SESSION_LIMIT") {
        # Expected, healthy pause while the subscription pool refills.
        $status = "PAUSED"
        $detail = "subscription session limit reached; waiting for reset (expected, not an error)."
    }
    elseif ($tailStr -match "SKIP: queue empty") {
        $status = "OK"
        $detail = "idle - factory queue empty, nothing actionable."
    }
    else {
        $status = "OK"
        $detail = "heartbeat active; last activity $ageMin min ago."
    }
}

# --- write health file --------------------------------------------------------

$lastStr = if ($lastActivity) { $lastActivity.ToString("yyyy-MM-ddTHH:mm:ss") } else { "none" }
Set-Content -Path $HealthFile -Encoding UTF8 -Value @(
    "checked:       $(Now)",
    "status:        $status",
    "detail:        $detail",
    "last_activity: $lastStr"
)

# --- alert ONLY on WARN/FAIL --------------------------------------------------

if ($status -eq "WARN" -or $status -eq "FAIL") {
    $title = "Factory $status"
    $body  = $detail
    try {
        Add-Type -AssemblyName System.Windows.Forms -ErrorAction Stop
        [System.Windows.Forms.MessageBox]::Show($body, $title, 'OK', 'Warning') | Out-Null
    }
    catch {
        # Headless fallback: msg.exe to the console session.
        try { & msg.exe * "$title - $body" } catch { }
    }
}

# Exit non-zero on FAIL so Task Scheduler "Last Run Result" also reflects it.
if ($status -eq "FAIL") { exit 1 } else { exit 0 }
