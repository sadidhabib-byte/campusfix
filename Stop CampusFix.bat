@echo off
rem Double-click to stop CampusFix if its window was closed.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0stop-campusfix.ps1"
pause
