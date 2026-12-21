# Builds CampusFix.apk (debug build) in the repo folder from the current website.
# Needs Android Studio (its bundled Java and SDK). Usage:  powershell -ExecutionPolicy Bypass -File .\tools\android\build-apk.ps1

$ErrorActionPreference = 'Stop'
$root = Resolve-Path (Join-Path $PSScriptRoot '..\..')
$env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr'

Push-Location (Join-Path $root 'frontend')
try {
  npm run build | Out-Null
  if ($LASTEXITCODE -ne 0) { throw 'Website build failed' }
  npx cap sync android
  if ($LASTEXITCODE -ne 0) { throw 'Capacitor sync failed' }
  Push-Location android
  try {
    .\gradlew.bat assembleDebug
    if ($LASTEXITCODE -ne 0) { throw 'Gradle build failed' }
  } finally { Pop-Location }
} finally { Pop-Location }

Copy-Item (Join-Path $root 'frontend\android\app\build\outputs\apk\debug\app-debug.apk') (Join-Path $root 'CampusFix.apk') -Force
Write-Host "Built $(Join-Path $root 'CampusFix.apk')" -ForegroundColor Green
