@echo off
REM Double-click this file to run Dyad OUTSIDE the agent sandbox.
REM Running it from your own Explorer/PowerShell gives Dyad normal user rights,
REM so it can create app folders under E:\projects\dyad-apps.
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-dyad.ps1"
pause
