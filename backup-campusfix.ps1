# Saves a backup of all CampusFix data now. CampusFix also does this by itself once a day while it runs.
# Backups go to the backups folder, or to BACKUP_DIR in backend\.env (for example a Google Drive or OneDrive folder,
# so a copy survives if this PC breaks). Double-click "Backup CampusFix now.bat", or run this file.
# Only exit codes decide failure: npm and node print harmless warnings on stderr
$ErrorActionPreference = 'Continue'
$root = $PSScriptRoot
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { $env:Path = "$(Join-Path $env:ProgramFiles 'nodejs');$env:Path" }
$db = Join-Path $root 'tools\local-db\db.mjs'

# The database may be stopped (CampusFix closed): start it just for the backup
node $db status *> $null
$wasRunning = $LASTEXITCODE -eq 0
if (-not $wasRunning) { node $db start | Out-Null; if ($LASTEXITCODE -ne 0) { throw 'The database did not start.' } }
Push-Location (Join-Path $root 'backend')
try {
  npm run backup --silent
  if ($LASTEXITCODE -ne 0) { throw 'The backup failed. See the messages above.' }
} finally {
  Pop-Location
  if (-not $wasRunning) { node $db stop | Out-Null }
}
