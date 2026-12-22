@echo off
rem Saves a backup of all CampusFix data now (it also backs up by itself once a day).
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0backup-campusfix.ps1"
pause
