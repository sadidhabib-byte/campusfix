# Installs the CampusFix AI service (optional). Without it CampusFix still works: suggestions use keyword rules.
#   Full:   powershell -ExecutionPolicy Bypass -File .\setup-ai.ps1          (about 1 GB download, needs Python 3.12)
#   Light:  powershell -ExecutionPolicy Bypass -File .\setup-ai.ps1 -Light   (moderation only, no model, small)
# Run it once per PC, with internet. It also downloads the model now, so the app works offline afterwards.
param([switch]$Light)

$ErrorActionPreference = 'Stop'
$ai = Join-Path $PSScriptRoot 'ai-service'
$venvPython = Join-Path $ai '.venv\Scripts\python.exe'

# Find Python 3.12: the py launcher first, then python on the PATH
$python = $null
if (Get-Command py -ErrorAction SilentlyContinue) {
  & py -3.12 --version *> $null
  if ($LASTEXITCODE -eq 0) { $python = @('py', '-3.12') }
}
if (-not $python -and (Get-Command python -ErrorAction SilentlyContinue)) {
  $version = & python --version 2>&1
  if ($version -match 'Python 3\.12') { $python = @('python') }
}
if (-not $python) {
  throw 'Python 3.12 was not found. Install it from https://www.python.org/downloads/ (tick "Add python.exe to PATH") and run this again.'
}

if (-not (Test-Path $venvPython)) {
  Write-Host 'Creating the AI environment (ai-service\.venv)...' -ForegroundColor Cyan
  $exe = $python[0]
  $pyArgs = @($python | Select-Object -Skip 1) + @('-m', 'venv', (Join-Path $ai '.venv'))
  & $exe @pyArgs
  if ($LASTEXITCODE -ne 0) { throw 'Could not create the Python environment.' }
}

$requirements = if ($Light) { 'requirements.txt' } else { 'requirements-ml.txt' }
Write-Host "Installing $requirements (this can take several minutes)..." -ForegroundColor Cyan
& $venvPython -m pip install --disable-pip-version-check -q -r (Join-Path $ai $requirements)
if ($LASTEXITCODE -ne 0) { throw 'Installing the AI packages failed. Check the internet connection and try again.' }

if (-not $Light) {
  Write-Host 'Downloading the AI model (about 90 MB) so it works offline later...' -ForegroundColor Cyan
  & $venvPython -c "from sentence_transformers import SentenceTransformer; SentenceTransformer('sentence-transformers/all-MiniLM-L6-v2'); print('model ready')"
  if ($LASTEXITCODE -ne 0) { throw 'Downloading the model failed. Check the internet connection and try again.' }
}

Write-Host ''
Write-Host 'AI service installed. Start CampusFix as usual; it starts the AI service by itself.' -ForegroundColor Green
