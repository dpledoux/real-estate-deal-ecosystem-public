# register-weekly-report.ps1
# Registers the FactoryWeeklyReport scheduled task (the weekly factory-metrics
# digest, factory-metrics-report.ps1) -- runs Monday mornings; read-only.
#
# Run ELEVATED (admin) ONCE -- Register-ScheduledTask needs rights to create an
# S4U (run-whether-logged-on-or-not, no stored password) task, the same identity
# the other factory tasks use. S4U is what keeps it in SESSION 0 with NO visible
# window: an Interactive-logon task flashes a conhost window on every fire even
# with -WindowStyle Hidden. This is a Tier-B manual step by design: standing
# autonomous jobs get an explicit, elevated sign-off.
# ASCII-only on purpose.

$ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$script = Join-Path $ProjectRoot ".claude\scripts\factory-metrics-report.ps1"
if (-not (Test-Path $script)) { throw "metrics-report script not found: $script" }

$arg = '-NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -File "' + $script + '"'
$action    = New-ScheduledTaskAction    -Execute "powershell.exe" -Argument $arg
$trigger   = New-ScheduledTaskTrigger   -Weekly -DaysOfWeek Monday -At "09:07"
$principal = New-ScheduledTaskPrincipal -UserId $env:USERNAME -LogonType S4U -RunLevel Limited
$settings  = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 5)

Register-ScheduledTask -TaskName "FactoryWeeklyReport" -Action $action -Trigger $trigger `
    -Principal $principal -Settings $settings -Force | Out-Null

Write-Host "Registered FactoryWeeklyReport (weekly Mon 09:07, S4U)."
Write-Host "Run once now:  Start-ScheduledTask -TaskName FactoryWeeklyReport"
