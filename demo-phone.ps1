# Starts CampusFix for a phone demo: builds the website and runs the API + website on port 4000.
# The phone must be on the same Wi-Fi and open the address printed below.
# Usage (from the repo folder):  powershell -ExecutionPolicy Bypass -File .\demo-phone.ps1

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot

Write-Host "Building the website..." -ForegroundColor Cyan
Push-Location (Join-Path $root 'frontend')
npm run build | Out-Null
if ($LASTEXITCODE -ne 0) { Pop-Location; throw 'Website build failed' }
Pop-Location

if (-not (Get-NetFirewallRule -DisplayName 'CampusFix demo (port 4000)' -ErrorAction SilentlyContinue)) {
  Write-Host "Warning: no firewall rule for port 4000, so the phone may not connect. See docs/PHONE_DEMO.md." -ForegroundColor Yellow
}

$ips = Get-NetIPAddress -AddressFamily IPv4 |
  Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254*' -and $_.PrefixOrigin -ne 'WellKnown' } |
  Select-Object -ExpandProperty IPAddress
Write-Host ""
Write-Host "On the phone (same Wi-Fi), open Safari and go to:" -ForegroundColor Green
foreach ($ip in $ips) { Write-Host "    http://${ip}:4000" -ForegroundColor Green }
Write-Host "Every demo password is campusfix123. Press Ctrl+C here to stop the server."
Write-Host ""

Push-Location (Join-Path $root 'backend')
try { npm run dev } finally { Pop-Location }
