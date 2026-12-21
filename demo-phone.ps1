# Starts CampusFix for a phone demo: builds the website, starts the AI service in a second window, and runs the
# API + website on port 4000. Phones on the same Wi-Fi use the address printed below (browser or the Android app).
# Usage (from the repo folder):  powershell -ExecutionPolicy Bypass -File .\demo-phone.ps1

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot

Write-Host "Building the website..." -ForegroundColor Cyan
Push-Location (Join-Path $root 'frontend')
npm run build | Out-Null
if ($LASTEXITCODE -ne 0) { Pop-Location; throw 'Website build failed' }
Pop-Location

# The AI service runs in its own window; if it is missing, CampusFix still works with keyword suggestions
$python = Join-Path $root 'ai-service\.venv\Scripts\python.exe'
if (Test-Path $python) {
  Write-Host "Starting the AI service (the model takes about 20 s to load)..." -ForegroundColor Cyan
  Start-Process -FilePath $python -WorkingDirectory (Join-Path $root 'ai-service') `
    -ArgumentList '-m', 'uvicorn', 'app.main:app', '--host', '127.0.0.1', '--port', '8000'
} else {
  Write-Host "AI service not installed (ai-service\.venv); suggestions will use keywords." -ForegroundColor Yellow
}

if (-not (Get-NetFirewallRule -DisplayName 'CampusFix demo (port 4000)' -ErrorAction SilentlyContinue)) {
  Write-Host "Warning: no firewall rule for port 4000, so the phone may not connect. See docs/PHONE_DEMO.md." -ForegroundColor Yellow
}

$ips = Get-NetIPAddress -AddressFamily IPv4 |
  Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254*' -and $_.PrefixOrigin -ne 'WellKnown' } |
  Select-Object -ExpandProperty IPAddress
Write-Host ""
Write-Host "Phones on the same Wi-Fi:" -ForegroundColor Green
foreach ($ip in $ips) {
  Write-Host "    Browser:      http://${ip}:4000" -ForegroundColor Green
  Write-Host "    Android app:  type ${ip}:4000 as the server address" -ForegroundColor Green
}
Write-Host "Every demo password is campusfix123. Press Ctrl+C here to stop the server."
Write-Host ""

Push-Location (Join-Path $root 'backend')
try { npm run dev } finally { Pop-Location }
