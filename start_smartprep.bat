@echo off
title SmartPrep AI - Single Click Launcher

echo ========================================================
echo        SMARTPREP AI - SYSTEM LAUNCHER (COMSATS FYP)
echo ========================================================
echo.

rem ---- Start Backend Server (Port 5000) ----
echo Starting Backend Server on port 5000...
rem Use an empty title for the new window and then run the command
start "" cmd /k "cd /d D:\\.gemini\antigravity\scratch\smartprep-ai\server && node server.js"

timeout /t 2 /nobreak > nul

rem ---- Start Frontend Web App (Port 3000) ----
echo Starting Frontend Web App on port 3000...
start "" cmd /k "cd /d D:\\.gemini\antigravity\scratch\smartprep-ai\client && npm run dev"

timeout /t 3 /nobreak > nul

echo.
echo ========================================================
echo  All Services Running!
echo  Opening browser at http://localhost:3000 ...
echo ========================================================
start "" http://localhost:3000

pause