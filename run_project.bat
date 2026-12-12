@echo off
title IoT Testbed Launcher - Next.js Full Stack
echo =======================================================
echo     IoT Testbed Remote Platform - Next.js Cloud
echo =======================================================
echo.

cd /d "%~dp0"

:: Check if node_modules exists
if not exist "node_modules" (
    echo [INFO] Dependencies missing. Running setup.bat...
    call setup.bat
)

echo Starting Next.js Full-Stack Server on http://localhost:3000 ...
start "IoT Testbed Server (Port 3000)" cmd /k "title Next.js IoT Server (Port 3000) && cd /d "%~dp0" && npm run dev"

echo Waiting for Next.js to initialize...
timeout /t 4 /nobreak >nul

echo Launching browser at http://localhost:3000 ...
start http://localhost:3000

echo.
echo =======================================================
echo           IoT TESTBED SYSTEM IS NOW RUNNING!
echo =======================================================
echo.
echo   Application URL : http://localhost:3000
echo   API Base URL    : http://localhost:3000/api
echo   Database        : Neon Serverless PostgreSQL (Cloud)
echo.
echo   --- Login Credentials ---
echo   Admin:
echo     Email   : admin@iot.dev
echo     Password: password
echo.
echo   Researcher:
echo     Email   : researcher@iot.dev
echo     Password: password
echo.
echo   Fahad Account:
echo     Email   : fahad@gmail.com
echo     Password: password
echo.
echo   Note: Keep the server window open while using.
echo   To deploy to Vercel: Connect this repository to Vercel!
echo =======================================================
echo.
pause
