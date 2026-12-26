# Builds CampusFix.apk (debug build) in the repo folder from the current website.
# Needs Android Studio (its bundled Java and SDK). Usage:  powershell -ExecutionPolicy Bypass -File .\tools\android\build-apk.ps1

$ErrorActionPreference = 'Stop'
$root = Resolve-Path (Join-Path $PSScriptRoot '..\..')

# Java: Android Studio's bundled JDK, wherever Android Studio is installed (found through its uninstall entry)
$studioDirs = @('C:\Program Files\Android\Android Studio') + @(
  Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*', 'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*' -ErrorAction SilentlyContinue |
    Where-Object { $_.DisplayName -eq 'Android Studio' -and $_.UninstallString } |
    ForEach-Object { Split-Path ($_.UninstallString.Trim('"')) -Parent })
$jbr = $studioDirs | ForEach-Object { Join-Path $_ 'jbr' } | Where-Object { Test-Path (Join-Path $_ 'bin\java.exe') } | Select-Object -First 1
if ($jbr) { $env:JAVA_HOME = $jbr }
elseif (-not $env:JAVA_HOME) { throw 'Android Studio was not found. Install it from https://developer.android.com/studio and run this again.' }

# Android SDK: ANDROID_HOME, or where Android Studio puts it by default
if (-not $env:ANDROID_HOME) { $env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
if (-not (Test-Path (Join-Path $env:ANDROID_HOME 'platforms'))) {
  throw "No Android SDK at $env:ANDROID_HOME. Open Android Studio once and let it install the SDK, then run this again."
}
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
  $nodeDir = Join-Path $env:ProgramFiles 'nodejs'
  if (Test-Path (Join-Path $nodeDir 'node.exe')) { $env:Path = "$nodeDir;$env:Path" }
  else { throw 'Node.js is not installed. Install the LTS version from https://nodejs.org, then run this again.' }
}
Write-Host "Java: $env:JAVA_HOME"
Write-Host "Android SDK: $env:ANDROID_HOME"

Push-Location (Join-Path $root 'frontend')
# npm, npx and Gradle print warnings on stderr (for example "Picked up JAVA_TOOL_OPTIONS"); with 'Stop' PowerShell
# would treat those as failures, so from here on only the exit codes decide
$ErrorActionPreference = 'Continue'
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
