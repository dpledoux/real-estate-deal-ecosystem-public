# Register a logon scheduled task that KEEPS the WSL gate distro alive so its systemd
# gate-daemon service polls continuously. ASCII-only.
#
# Why a keep-alive (not a one-shot boot): WSL2 tears down its VM ~8 seconds after the
# last session detaches, which kills systemd and the gate-daemon with it. So merely
# "booting" the distro is not enough -- gating would stop the moment the box goes idle.
# This task launches ONE long-lived, never-exiting wsl process (`sleep infinity`) at
# logon, which holds the VM up for the whole login session; systemd then keeps
# gate-daemon polling. `conhost --headless` runs it with no visible console window.
# If the hold ever dies (e.g. `wsl --shutdown`), the task auto-restarts it so gating
# recovers without a human. (Safe failure: while WSL is down, factory PRs just wait for
# their local-gate status -- nothing merges un-gated.)
#
# REQUIRES ELEVATION (one-time): registering a Scheduled Task in this environment needs
# an elevated "Run as administrator" PowerShell. Both Register-ScheduledTask and
# schtasks return Access denied when non-elevated here. (An earlier version of this
# script claimed no elevation was needed -- that was wrong.)
$ErrorActionPreference = 'Stop'

$distro = 'Ubuntu-24.04'
# One long-lived process holds the VM up; conhost --headless = no console window.
$argline = "--headless wsl.exe -d $distro -u donovan -- sleep infinity"
$action  = New-ScheduledTaskAction -Execute 'conhost.exe' -Argument $argline
$trigger = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME
# ExecutionTimeLimit 0 = run forever (any finite cap would kill the keep-alive);
# auto-restart the hold if it ever dies so gating self-recovers.
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
              -StartWhenAvailable -ExecutionTimeLimit ([TimeSpan]::Zero) `
              -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1) `
              -MultipleInstances IgnoreNew
$principal = New-ScheduledTaskPrincipal -UserId $env:USERNAME -LogonType Interactive -RunLevel Limited

Register-ScheduledTask -TaskName 'GateWslKeepAlive' -Action $action -Trigger $trigger `
    -Settings $settings -Principal $principal -Force | Out-Null

Write-Host "Registered logon task 'GateWslKeepAlive' (holds $distro up -> systemd -> gate-daemon)."
Write-Host "Start now (no logoff needed):  Start-ScheduledTask -TaskName GateWslKeepAlive"
Write-Host "Verify WSL stays up:           wsl.exe --list --running"
Write-Host "Remove:                        Unregister-ScheduledTask -TaskName GateWslKeepAlive -Confirm:`$false"
