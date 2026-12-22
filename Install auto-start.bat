@echo off
rem Makes CampusFix start by itself, in the background, whenever this Windows user logs in.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0install-autostart.ps1"
pause
