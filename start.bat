@echo off
set "MY_APP_DIR=%~dp0"
cd /d "%MY_APP_DIR%"

:: Start Next.js server in the background using hidden window via VBS script trick or directly minimized
start /min cmd /c "set PATH=%PATH%;C:\Program Files\nodejs & npm run dev"

:: Wait a few seconds for server to start
timeout /t 4 /nobreak >nul

:: Open Edge
start msedge http://localhost:3001
exit
