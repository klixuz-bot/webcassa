@echo off
setlocal
set "LAN_HOST=10.10.50.169"

echo ==========================================
echo          WebCassa LAN launcher
echo ==========================================
echo.

where py >nul 2>&1
if errorlevel 1 (
    echo ERROR: Windows cannot find the Python Launcher: py
    echo But you said py --version works. Make sure this is the same Windows account
    echo and that you are running this BAT on the laptop, not inside another shell.
    echo.
    pause
    exit /b 1
)

where pnpm >nul 2>&1
if errorlevel 1 (
    echo ERROR: pnpm was not found. Install/enable pnpm, then reopen this window.
    echo.
    pause
    exit /b 1
)

if not exist "%~dp0node_modules" (
    echo ERROR: node_modules folder is missing.
    echo Open a terminal in this folder and run: pnpm install
    echo.
    pause
    exit /b 1
)

echo Starting Django in a separate window...
start "WebCassa Django backend" "%ComSpec%" /k ""%~dp0run-backend.bat""
timeout /t 3 /nobreak >nul

echo Starting Next.js in a separate window...
start "WebCassa Next.js frontend" "%ComSpec%" /k ""%~dp0run-frontend.bat""

echo.
echo Launcher finished. Do NOT close the two server windows.
echo On your phone, open: http://%LAN_HOST%:3000
echo.
pause
endlocal
