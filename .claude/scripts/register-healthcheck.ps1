# register-healthcheck.ps1
# Registers the FactoryHealthCheck scheduled task (the heartbeat watchdog,
# factory-healthcheck.ps1) -- runs hourly and alerts only on WARN/FAIL.
#
# Run ELEVATED (admin) ONCE -- Register-ScheduledTask needs rights to create an
# S4U (run-whether-logged-on-or-not, no stored password) task, the same identity
# the other factory tasks use. S4U is what keeps it in SESSION 0 with NO visible
# window: an Interactive-logon task flashes a conhost window on every fire even
# with -WindowStyle Hidden. This is a Tier-B manual step by design: standing
# autonomous jobs get an explicit, elevated sign-off.
# ASCII-only on purpose.

$ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$script = Join-Path $ProjectRoot ".claude\scripts\factory-healthcheck.ps1"
if (-not (Test-Path $script)) { throw "healthcheck script not found: $script" }

$arg = '-NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -File "' + $script + '"'
$action    = New-ScheduledTaskAction    -Execute "powershell.exe" -Argument $arg
$trigger   = New-ScheduledTaskTrigger   -Once -At "21:31" -RepetitionInterval (New-TimeSpan -Hours 1)
$principal = New-ScheduledTaskPrincipal -UserId $env:USERNAME -LogonType S4U -RunLevel Limited
$settings  = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 5)

Register-ScheduledTask -TaskName "FactoryHealthCheck" -Action $action -Trigger $trigger `
    -Principal $principal -Settings $settings -Force | Out-Null

Write-Host "Registered FactoryHealthCheck (hourly, S4U)."
Write-Host "Run once now:  Start-ScheduledTask -TaskName FactoryHealthCheck"
