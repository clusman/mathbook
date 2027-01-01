@echo off
title Mathbook
cd /d "%~dp0"
set PY=
where py >nul 2>nul && set PY=py -3
if not defined PY where python >nul 2>nul && set PY=python
if not defined PY (echo Mathbook needs Python. Get it from python.org or the Microsoft Store, then start this file again.& pause & exit /b 1)
start "" http://localhost:8768/
%PY% -m http.server 8768 --bind 127.0.0.1
pause
