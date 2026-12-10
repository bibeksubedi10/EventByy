@echo off
title EventBy - Local development
set "ROOT=%~dp0"
echo.
echo  EventBy local startup
echo  1. Make sure MySQL is running (XAMPP Control Panel - Start MySQL).
echo  2. Two server windows will open; keep them open while using the app.
echo.

start "EventBy API (port 5000)" cmd /k "cd /d %ROOT%backend && npm run dev"
start "EventBy Web (port 5173)" cmd /k "cd /d %ROOT%frontend && npm run dev"

timeout /t 8 /nobreak >nul
start http://localhost:5173
echo App opened at http://localhost:5173
pause
