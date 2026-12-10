# register-evidence-check.ps1
# Registers the FactoryEvidenceCheck daily scheduled task (the self-healing
# integrity loop, factory-evidence-check.ps1).
#
# Run ELEVATED (admin) ONCE -- Register-ScheduledTask needs rights to create an
# S4U (run-whether-logged-on-or-not, no stored password) task, the same identity
# the other factory tasks use. This is a Tier-B manual step by design: standing
# autonomous jobs get an explicit, elevated sign-off.
# ASCII-only on purpose.

$ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$script = Join-Path $ProjectRoot ".claude\scripts\factory-evidence-check.ps1"
if (-not (Test-Path $script)) { throw "evidence-check script not found: $script" }

$arg = '-NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -File "' + $script + '"'
$action    = New-ScheduledTaskAction    -Execute "powershell.exe" -Argument $arg
$trigger   = New-ScheduledTaskTrigger   -Daily -At "08:15"
$principal = New-ScheduledTaskPrincipal -UserId $env:USERNAME -LogonType S4U -RunLevel Limited
$settings  = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 15)

Register-ScheduledTask -TaskName "FactoryEvidenceCheck" -Action $action -Trigger $trigger `
    -Principal $principal -Settings $settings -Force | Out-Null

Write-Host "Registered FactoryEvidenceCheck (daily 08:15)."
Write-Host "Validate read-only now:  powershell -NoProfile -ExecutionPolicy Bypass -File `"$script`" -DryRun"
