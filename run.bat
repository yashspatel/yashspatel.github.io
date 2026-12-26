@echo off
rem Double-click to open this portfolio on your own computer.
title portfolio2 - close this window to stop
cd /d "%~dp0"
set PORT=8082
set URL=http://localhost:%PORT%/

rem Already running? Then only open the page.
netstat -ano | findstr /r /c:"127.0.0.1:%PORT% .*LISTENING" >nul && start "" "%URL%" && exit /b

set PY=
python --version >nul 2>&1 && set PY=python
if not defined PY py --version >nul 2>&1 && set PY=py
if not defined PY goto nopython

echo.
echo   portfolio2 is running at %URL%
echo   Keep this window open. Close it to stop.
echo.
start "" /b cmd /c "ping -n 2 127.0.0.1 >nul & start %URL%"
%PY% -m http.server %PORT% --bind 127.0.0.1
echo.
echo   The site stopped. If you see an error above, send it to Claude.
pause
exit /b

:nopython
echo   Python was not found, so the page will open directly as a file.
start "" "%~dp0index.html"
