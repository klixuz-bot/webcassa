@echo off
setlocal
if not defined LAN_HOST set "LAN_HOST=10.10.50.169"
title WebCassa Next.js frontend
cd /d "%~dp0"
echo Starting Next.js on 0.0.0.0:3000 ...
pnpm dev --hostname 0.0.0.0
echo.
echo Next.js stopped or exited with an error. Read the message above.
pause
