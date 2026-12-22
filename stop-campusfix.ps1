# Stops CampusFix if its window was closed without Ctrl+C: the website/API (port 4000), the AI service (port 8000)
# and the database. Double-click "Stop CampusFix.bat", or run:  powershell -ExecutionPolicy Bypass -File .\stop-campusfix.ps1
$root = $PSScriptRoot

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  $nodeDir = Join-Path $env:ProgramFiles 'nodejs'
  if (Test-Path (Join-Path $nodeDir 'node.exe')) { $env:Path = "$nodeDir;$env:Path" }
}

# Only stop the programs CampusFix runs on its ports: node for the API, python for the AI service
foreach ($entry in @(@{ Port = 4000; Name = 'node' }, @{ Port = 8000; Name = 'python' })) {
  Get-NetTCPConnection -LocalPort $entry.Port -State Listen -ErrorAction SilentlyContinue |
    ForEach-Object { Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue } |
    Where-Object { $_.ProcessName -eq $entry.Name } |
    ForEach-Object { Write-Host "Stopping $($_.ProcessName) on port $($entry.Port)"; Stop-Process -Id $_.Id -Force }
}

node (Join-Path $root 'tools\local-db\db.mjs') stop
Write-Host 'CampusFix stopped.' -ForegroundColor Green
