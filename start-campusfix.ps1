# Starts CampusFix on this Windows PC: database, AI service (if installed) and the website, then opens the browser.
# Double-click "Start CampusFix.bat", or run:  powershell -ExecutionPolicy Bypass -File .\start-campusfix.ps1
# The first run installs what it needs (internet required once). Close with Ctrl+C or by closing this window.
#   -NoBrowser    do not open the browser
#   -Background   for auto-start (install-autostart.ps1): no browser, and everything is written to logs\ instead of
#                 a window. Stop it with "Stop CampusFix.bat".
param([switch]$NoBrowser, [switch]$Background)

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$backend = Join-Path $root 'backend'
$frontend = Join-Path $root 'frontend'
$localDb = Join-Path $root 'tools\local-db'
$ai = Join-Path $root 'ai-service'
$logs = Join-Path $root 'logs'

if ($Background) {
  $NoBrowser = $true
  New-Item -ItemType Directory -Force $logs | Out-Null
  # One log per day; the last 14 days are kept
  Get-ChildItem $logs -Filter 'campusfix-*.log' | Sort-Object Name -Descending | Select-Object -Skip 14 | Remove-Item -Force
  Start-Transcript -Append -Path (Join-Path $logs ("campusfix-{0:yyyy-MM-dd}.log" -f (Get-Date))) | Out-Null
  # At log-on the network and disks may still be starting
  Start-Sleep -Seconds 20
}

function Write-Step($text) { Write-Host "-> $text" -ForegroundColor Cyan }
function Invoke-Checked($what, [scriptblock]$command) {
  & $command
  if ($LASTEXITCODE -ne 0) { throw "$what failed (exit code $LASTEXITCODE). See the messages above." }
}
function Test-Listening($port) {
  [bool](Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)
}

# Node.js: on the PATH, or in its default install folder
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  $nodeDir = Join-Path $env:ProgramFiles 'nodejs'
  if (Test-Path (Join-Path $nodeDir 'node.exe')) { $env:Path = "$nodeDir;$env:Path" }
  else { throw 'Node.js is not installed. Install the LTS version from https://nodejs.org, then run this again.' }
}

if (Test-Listening 4000) {
  Write-Host 'CampusFix is already running. Opening it in the browser.' -ForegroundColor Green
  if (-not $NoBrowser) { Start-Process 'http://localhost:4000' }
  return
}

# ---- First-run setup (each step is skipped once done) ----
foreach ($dir in @($localDb, $backend, $frontend)) {
  if (-not (Test-Path (Join-Path $dir 'node_modules'))) {
    Write-Step "Installing packages in $(Split-Path $dir -Leaf) (first run only)..."
    Push-Location $dir
    try { Invoke-Checked 'npm install' { npm ci --no-audit --no-fund } } finally { Pop-Location }
  }
}

if (-not (Test-Path (Join-Path $backend 'node_modules\.prisma\client\index.js'))) {
  Write-Step 'Preparing the database client...'
  Push-Location $backend
  try { Invoke-Checked 'prisma generate' { npx prisma generate } } finally { Pop-Location }
}

$envFile = Join-Path $backend '.env'
if (-not (Test-Path $envFile)) {
  Write-Step 'Creating backend\.env with a new random login secret...'
  $secret = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
  $text = (Get-Content (Join-Path $backend '.env.example') -Raw) -replace 'JWT_SECRET=.*', "JWT_SECRET=$secret"
  [IO.File]::WriteAllText($envFile, $text, (New-Object System.Text.UTF8Encoding $false))
}

# Rebuild the website when its source is newer than the last build
$built = Join-Path $frontend 'dist\index.html'
$newestSource = Get-ChildItem (Join-Path $frontend 'src'), (Join-Path $frontend 'index.html'), (Join-Path $frontend 'vite.config.js') -Recurse -File |
  Sort-Object LastWriteTime -Descending | Select-Object -First 1
if (-not (Test-Path $built) -or $newestSource.LastWriteTime -gt (Get-Item $built).LastWriteTime) {
  Write-Step 'Building the website...'
  Push-Location $frontend
  try { Invoke-Checked 'Website build' { npm run build } } finally { Pop-Location }
}

$aiProcess = $null
$backendProcess = $null
try {
  # ---- Database ----
  Write-Step 'Starting the database...'
  Invoke-Checked 'Starting the database' { node (Join-Path $localDb 'db.mjs') start }

  Push-Location $backend
  try {
    Write-Step 'Updating the database tables...'
    Invoke-Checked 'Database migration' { npx prisma migrate deploy }
    # Seed only an empty database, so changes made by the admin are never overwritten
    node --env-file=.env -e "import('@prisma/client').then(async ({ PrismaClient }) => { const p = new PrismaClient(); const n = await p.user.count(); await p.`$disconnect(); process.exit(n ? 0 : 10); })"
    if ($LASTEXITCODE -eq 10) {
      Write-Step 'Adding the demo school, accounts and sample issues...'
      Invoke-Checked 'Seeding the database' { npx prisma db seed }
    } elseif ($LASTEXITCODE -ne 0) {
      throw 'Could not read the database.'
    }
  } finally { Pop-Location }

  # ---- AI service (optional) ----
  $aiPython = Join-Path $ai '.venv\Scripts\python.exe'
  if (Test-Path $aiPython) {
    if (Test-Listening 8000) {
      Write-Host 'AI service already running.' -ForegroundColor Green
    } else {
      $hasModel = Test-Path (Join-Path $ai '.venv\Lib\site-packages\sentence_transformers')
      $env:LOAD_MODEL = if ($hasModel) { '1' } else { '0' }
      # The model was downloaded by setup-ai.ps1, so do not wait on the internet for it
      # Same lookup order as huggingface_hub: HF_HUB_CACHE, HF_HOME\hub, XDG_CACHE_HOME\huggingface\hub, ~\.cache
      $hub = if ($env:HF_HUB_CACHE) { $env:HF_HUB_CACHE }
             elseif ($env:HF_HOME) { Join-Path $env:HF_HOME 'hub' }
             elseif ($env:XDG_CACHE_HOME) { Join-Path $env:XDG_CACHE_HOME 'huggingface\hub' }
             else { Join-Path $env:USERPROFILE '.cache\huggingface\hub' }
      $cached = Join-Path $hub 'models--sentence-transformers--all-MiniLM-L6-v2'
      if ($hasModel -and (Test-Path $cached)) { $env:HF_HUB_OFFLINE = '1' }
      Write-Step ($(if ($hasModel) { 'Starting the AI service (the model takes about 20 s to load)...' } else { 'Starting the AI service (moderation only, no model)...' }))
      $aiProcess = Start-Process -FilePath $aiPython -WorkingDirectory $ai -WindowStyle $(if ($Background) { 'Hidden' } else { 'Minimized' }) -PassThru `
        -ArgumentList '-m', 'uvicorn', 'app.main:app', '--host', '127.0.0.1', '--port', '8000'
    }
  } else {
    Write-Host 'AI service not installed: suggestions use keyword rules. Run setup-ai.ps1 to add it.' -ForegroundColor Yellow
  }

  # ---- API + website on port 4000 ----
  Write-Step 'Starting CampusFix...'
  $serverArgs = @{ FilePath = 'node'; ArgumentList = '--env-file=.env', 'src/index.js'; WorkingDirectory = $backend; PassThru = $true }
  if ($Background) {
    # A hidden window has no screen to print to, so the server's own messages go to files
    $serverArgs.WindowStyle = 'Hidden'
    $serverArgs.RedirectStandardOutput = Join-Path $logs 'server.log'
    $serverArgs.RedirectStandardError = Join-Path $logs 'server-errors.log'
  } else {
    $serverArgs.NoNewWindow = $true
  }
  $backendProcess = Start-Process @serverArgs
  $ready = $false
  for ($i = 0; $i -lt 60 -and -not $backendProcess.HasExited; $i++) {
    try { Invoke-WebRequest 'http://localhost:4000/api/health' -UseBasicParsing -TimeoutSec 2 | Out-Null; $ready = $true; break } catch { Start-Sleep -Milliseconds 500 }
  }
  if (-not $ready) { throw 'CampusFix did not start. See the messages above.' }

  Write-Host ''
  Write-Host 'CampusFix is running:  http://localhost:4000' -ForegroundColor Green
  if (Select-String -Path (Join-Path $backend '.env') -Pattern '^DEMO_MODE=1' -Quiet) {
    Write-Host 'Demo accounts are listed on the login page. Every demo password is campusfix123.'
  }
  Write-Host 'Phones on the same Wi-Fi can use the "on this Wi-Fi" address above (see docs\PHONE_DEMO.md).'
  Write-Host 'Keep this window open while CampusFix is in use. Press Ctrl+C to stop.' -ForegroundColor Yellow
  Write-Host ''
  if (-not $NoBrowser) { Start-Process 'http://localhost:4000' }

  Wait-Process -Id $backendProcess.Id
} finally {
  Write-Host 'Stopping CampusFix...' -ForegroundColor Cyan
  if ($backendProcess -and -not $backendProcess.HasExited) { Stop-Process -Id $backendProcess.Id -Force -ErrorAction SilentlyContinue }
  if ($aiProcess -and -not $aiProcess.HasExited) { Stop-Process -Id $aiProcess.Id -Force -ErrorAction SilentlyContinue }
  node (Join-Path $localDb 'db.mjs') stop
  if ($Background) { Stop-Transcript | Out-Null }
}
