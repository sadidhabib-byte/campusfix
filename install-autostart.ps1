# Starts CampusFix automatically, with no window, whenever this Windows user logs in, so the school PC serves it
# all day without anyone opening it. Adds a shortcut to this user's Startup folder (no admin rights needed).
#   Install:  double-click "Install auto-start.bat"     (or: powershell -ExecutionPolicy Bypass -File .\install-autostart.ps1)
#   Remove:   powershell -ExecutionPolicy Bypass -File .\install-autostart.ps1 -Remove
# While it runs in the background: open it with "Start CampusFix.bat", stop it with "Stop CampusFix.bat",
# and read what it did in the logs folder.
param([switch]$Remove, [string]$StartupFolder = [Environment]::GetFolderPath('Startup'))

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$link = Join-Path $StartupFolder 'CampusFix.lnk'

if ($Remove) {
  if (Test-Path $link) { Remove-Item $link -Force; Write-Host 'Auto-start removed. CampusFix no longer starts at log-in.' -ForegroundColor Green }
  else { Write-Host 'Auto-start was not installed.' }
  return
}

$shell = New-Object -ComObject WScript.Shell
$shortcut = $shell.CreateShortcut($link)
$shortcut.TargetPath = Join-Path $PSHOME 'powershell.exe'
$shortcut.Arguments = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$(Join-Path $root 'start-campusfix.ps1')`" -Background"
$shortcut.WorkingDirectory = $root
$shortcut.WindowStyle = 7 # minimised, for the moment before PowerShell hides itself
$shortcut.Description = 'Starts the CampusFix server in the background'
$shortcut.Save()
Write-Host "Auto-start installed: CampusFix will start by itself each time $env:USERNAME logs in." -ForegroundColor Green
Write-Host "  Shortcut: $link"

# Things that would stop a school server from working, checked here so they are fixed on day one
$envFile = Join-Path $root 'backend\.env'
if ((Test-Path $envFile) -and (Select-String -Path $envFile -Pattern '^\s*DEMO_MODE\s*=\s*1' -Quiet)) {
  Write-Host ''
  Write-Host 'WARNING: demo mode is on. Anyone can press "Reset demo" and erase real reports.' -ForegroundColor Yellow
  Write-Host '  For real use, open backend\.env in Notepad and change DEMO_MODE=1 to DEMO_MODE=0.' -ForegroundColor Yellow
}
if ((Test-Path $envFile) -and (Select-String -Path $envFile -Pattern '^\s*SHOW_LOGINS\s*=\s*1' -Quiet)) {
  Write-Host ''
  Write-Host 'WARNING: the login page lists every account (SHOW_LOGINS=1), on every phone and PC.' -ForegroundColor Yellow
  Write-Host '  For real use, open backend\.env in Notepad and change SHOW_LOGINS=1 to SHOW_LOGINS=0.' -ForegroundColor Yellow
}
$sleep = powercfg /query SCHEME_CURRENT SUB_SLEEP STANDBYIDLE 2>$null | Select-String 'Current AC Power Setting Index: 0x([0-9a-f]+)'
if ($sleep -and [Convert]::ToInt32($sleep.Matches[0].Groups[1].Value, 16) -ne 0) {
  Write-Host ''
  Write-Host 'NOTE: this PC goes to sleep when idle, and phones cannot reach CampusFix while it sleeps.' -ForegroundColor Yellow
  Write-Host '  Settings > System > Power > Screen and sleep: set "When plugged in, put my device to sleep after" to Never.' -ForegroundColor Yellow
}
