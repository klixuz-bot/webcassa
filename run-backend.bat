@echo off
setlocal
set "LAN_HOST=10.10.50.169"
title WebCassa Django backend
cd /d "%~dp0backend"
echo Starting Django on 0.0.0.0:8000 ...
py manage.py runserver 0.0.0.0:8000
echo.
echo Django stopped or exited with an error. Read the message above.
pause
