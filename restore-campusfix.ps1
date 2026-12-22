# Puts back the data from a backup, replacing ALL current data. Use it after a broken PC or a mistake.
#   powershell -ExecutionPolicy Bypass -File .\restore-campusfix.ps1                   lists backups and asks which one
#   powershell -ExecutionPolicy Bypass -File .\restore-campusfix.ps1 -File <backup>    restores that file
# CampusFix is stopped first, and the current data is saved as a backup before anything is replaced, so a restore
# can itself be undone. On a new PC: run "Start CampusFix.bat" once (it sets everything up), close it, then restore.
param([string]$File, [switch]$Yes)

# Only exit codes decide failure: npm and node print harmless warnings on stderr
$ErrorActionPreference = 'Continue'
$root = $PSScriptRoot
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { $env:Path = "$(Join-Path $env:ProgramFiles 'nodejs');$env:Path" }
$db = Join-Path $root 'tools\local-db\db.mjs'
$backend = Join-Path $root 'backend'

if (-not $File) {
  # Same folder the server uses: BACKUP_DIR from backend\.env, or the backups folder
  $dir = Join-Path $root 'backups'
  $line = Get-Content (Join-Path $backend '.env') -ErrorAction SilentlyContinue | Where-Object { $_ -match '^\s*BACKUP_DIR\s*=' } | Select-Object -First 1
  if ($line -match '^\s*BACKUP_DIR\s*=\s*(.+)$' -and $Matches[1].Trim('" ') -ne 'off') { $dir = $Matches[1].Trim('" ') }
  $all = @(Get-ChildItem $dir -Filter 'campusfix-*.json.gz' -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending)
  if (-not $all.Count) { throw "No backups found in $dir." }
  Write-Host "Backups in ${dir}:"
  for ($i = 0; $i -lt $all.Count; $i++) { Write-Host ("  {0,2}. {1:dd MMM yyyy, HH:mm}   {2}" -f ($i + 1), $all[$i].LastWriteTime, $all[$i].Name) }
  $pick = Read-Host 'Number of the backup to restore (Enter to cancel)'
  if (-not $pick) { return }
  if ($pick -notmatch '^\d+$' -or [int]$pick -lt 1 -or [int]$pick -gt $all.Count) { throw "$pick is not one of the numbers above." }
  $File = $all[[int]$pick - 1].FullName
}
$File = (Resolve-Path $File -ErrorAction Stop).Path

if (-not $Yes) {
  Write-Host ''
  Write-Host "This replaces ALL current CampusFix data with the backup $([IO.Path]::GetFileName($File))." -ForegroundColor Yellow
  Write-Host 'Reports, accounts and changes made after that backup will be gone (a copy of today''s data is saved first).' -ForegroundColor Yellow
  if ((Read-Host 'Type YES to continue') -cne 'YES') { Write-Host 'Cancelled. Nothing was changed.'; return }
}

& (Join-Path $root 'stop-campusfix.ps1') | Out-Null
node $db start | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'The database did not start.' }
Push-Location $backend
try {
  Write-Host 'Saving the current data first...'
  npm run backup --silent
  if ($LASTEXITCODE -ne 0) { throw 'Could not back up the current data, so nothing was restored.' }
  npx prisma migrate deploy | Out-Null
  npm run restore --silent -- $File
  if ($LASTEXITCODE -ne 0) { throw 'The restore failed. The data from before is in the newest backup.' }
} finally {
  Pop-Location
  node $db stop | Out-Null
}
Write-Host 'Restored. Start CampusFix again with "Start CampusFix.bat" (or log out and in if auto-start is on).' -ForegroundColor Green
