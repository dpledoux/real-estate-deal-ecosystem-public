# register-axi-sweep.ps1
# Registers the AxiSweep daily scheduled task -- runs the AXI conformance sweep
# (.claude/scripts/axi-sweep.ps1) in ACTUATE mode: scores this project's
# agent-facing surfaces with the deployed axi checker and enqueues/resolves
# tracked retrofit cards (sensor->actuator). This is the R4 activation of the
# AXI integration roadmap -- a sweep that never runs is a dead end.
#
# Run ELEVATED (admin) ONCE. Register-ScheduledTask needs rights to create the
# S4U (run-whether-logged-on-or-not, no stored password) task, the same identity
# the other factory tasks use. Standing autonomous jobs get an explicit elevated
# sign-off by design.
# ASCII-only on purpose (PS 5.1 + UTF-8-no-BOM mangles non-ASCII).

$ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$script = Join-Path $ProjectRoot ".claude\scripts\axi-sweep.ps1"
if (-not (Test-Path $script)) { throw "axi-sweep script not found: $script" }

# -WorkingDirectory = the project root so graphify resolves graphify-out/ in the
# task context (the sweep is fail-soft if a probe is unavailable, but this lets
# the graphify probe actually run).
$arg = '-NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -File "' + $script + '"'
$action    = New-ScheduledTaskAction    -Execute "powershell.exe" -Argument $arg -WorkingDirectory $ProjectRoot
$trigger   = New-ScheduledTaskTrigger   -Daily -At "08:30"
$principal = New-ScheduledTaskPrincipal -UserId $env:USERNAME -LogonType S4U -RunLevel Limited
$settings  = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 10)

Register-ScheduledTask -TaskName "AxiSweep" -Action $action -Trigger $trigger `
    -Principal $principal -Settings $settings -Force | Out-Null

Write-Host "Registered AxiSweep (daily 08:30, actuate mode)."
Write-Host "Preview read-only now:  powershell -NoProfile -ExecutionPolicy Bypass -File `"$script`" -DryRun"
Write-Host "Unregister:             Unregister-ScheduledTask -TaskName AxiSweep -Confirm:`$false"
