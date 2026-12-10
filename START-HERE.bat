@echo off
setlocal EnableExtensions
title EventBy - One-Click Launcher
set "ROOT=%~dp0"
set "BACKEND=%ROOT%backend"
set "FRONTEND=%ROOT%frontend"

echo.
echo  ============================================
echo    EventBy - one-click launcher
echo  ============================================
echo.

REM ---------- 1. Node.js / npm ----------
where node >nul 2>nul
if errorlevel 1 goto NONODE
where npm >nul 2>nul
if errorlevel 1 goto NONODE
echo  [OK] Node.js: & node -v
goto NODEOK
:NONODE
echo  [ERROR] Node.js is not installed or not in PATH.
echo  Install Node.js 20.19 or newer from https://nodejs.org/
echo  (choose the LTS installer, restart the PC, then run this file again).
echo.
pause
exit /b 1
:NODEOK

REM ---------- 2. MySQL ----------
powershell -NoProfile -Command "try { $c = New-Object Net.Sockets.TcpClient('127.0.0.1',3306); $c.Close(); exit 0 } catch { exit 1 }"
if errorlevel 1 (
  echo  [WARNING] MySQL is not reachable on port 3306.
  echo  Open XAMPP Control Panel and click START next to MySQL,
  echo  then run this file again. (Press any key to try anyway.)
  echo.
  pause
)

REM ---------- 3. backend .env ----------
if not exist "%BACKEND%\.env" (
  echo  [SETUP] backend\.env is missing...
  if exist "%BACKEND%\.env.example" (
    copy /y "%BACKEND%\.env.example" "%BACKEND%\.env" >nul
  ) else (
    echo  [WARNING] .env.example was not in the ZIP. Creating a minimal .env...
    (
      echo PORT=5000
      echo NODE_ENV=development
      echo CLIENT_URL=http://localhost:5173
      echo DATABASE_URL="mysql://root@localhost:3306/eventbyy"
      echo JWT_SECRET=change_this_to_a_long_random_text_at_least_32_chars
      echo PAYMENT_WINDOW_MINUTES=15
      echo ESEWA_MERCHANT_CODE=EPAYTEST
    ) > "%BACKEND%\.env"
  )
  echo  [ACTION REQUIRED] Check these lines in the file that just opened:
  echo    DATABASE_URL="mysql://root@localhost:3306/eventbyy"
  echo    JWT_SECRET=some-long-random-text-at-least-32-characters
  echo    CLIENT_URL=http://localhost:5173
  echo  Also create a MySQL database named: eventbyy
  echo  (In XAMPP: http://localhost/phpmyadmin -^> Databases -^> eventbyy -^> Create)
  echo.
  notepad "%BACKEND%\.env"
  echo.
)

REM ---------- 4. Dependencies ----------
if not exist "%BACKEND%\node_modules" (
  echo  [SETUP] Installing backend packages ^(npm ci^) - first time only...
  pushd "%BACKEND%" && npm ci && popd
  if errorlevel 1 goto FAIL
)
if not exist "%FRONTEND%\node_modules" (
  echo  [SETUP] Installing frontend packages ^(npm ci^) - first time only...
  pushd "%FRONTEND%" && npm ci && popd
  if errorlevel 1 goto FAIL
)

REM ---------- 5. Prisma client ----------
if not exist "%BACKEND%\node_modules\.prisma" (
  echo  [SETUP] Generating Prisma client...
  pushd "%BACKEND%" && npm run prisma:generate && popd
)

REM ---------- 6. Database setup (once) ----------
if not exist "%BACKEND%\.db-setup-done" (
  echo.
  choice /c YN /n /m "  First time here: create the database tables and seed categories? [Y/N] "
  if errorlevel 2 goto DBSKIP
  pushd "%BACKEND%" && npm run prisma:migrate:deploy && npm run prisma:seed && popd
  if errorlevel 1 (
    echo  [ERROR] Database setup failed. Check DATABASE_URL in backend\.env and that MySQL is running.
    pause
    exit /b 1
  )
  echo done > "%BACKEND%\.db-setup-done"
)
:DBSKIP

REM ---------- 7. Start servers ----------
echo.
echo  Starting servers...
start "EventBy API (port 5000)" cmd /k "cd /d "%BACKEND%" && npm run dev"
start "EventBy Web (port 5173)" cmd /k "cd /d "%FRONTEND%" && npm run dev"

REM ---------- 8. Wait until both are actually listening ----------
echo  Waiting for both servers to be ready (up to 90 seconds)...
set /a TRIES=0
:WAITLOOP
set /a TRIES+=1
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 http://localhost:5000/api/health; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }"
if errorlevel 1 goto NOTREADY
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 http://localhost:5173; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }"
if errorlevel 1 goto NOTREADY
goto READY
:NOTREADY
if %TRIES% GEQ 90 goto TIMEOUT
timeout /t 1 /nobreak >nul
goto WAITLOOP

:READY
echo.
echo  [OK] Both servers are ready. Opening http://localhost:5173
start http://localhost:5173
echo.
echo  Keep BOTH black terminal windows open while using the app.
echo  To stop: close the two terminal windows.
echo.
pause
exit /b 0

:TIMEOUT
echo.
echo  [ERROR] Servers did not start in time.
echo  Check the two terminal windows for errors (red text).
echo  Common fixes:
echo   - MySQL not running (XAMPP -^> Start MySQL)
echo   - backend\.env has wrong DATABASE_URL
echo   - ports 5000 or 5173 already used by another program
echo   - npm ci failed (no internet on first run)
echo.
pause
exit /b 1

:FAIL
echo  [ERROR] Package installation failed. Check internet connection and try again.
echo.
pause
exit /b 1
