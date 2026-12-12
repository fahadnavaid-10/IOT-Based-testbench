@echo off
title IoT Testbed Setup - Next.js
echo =======================================================
echo          IoT Testbed Remote Platform - Setup
echo =======================================================
echo.

cd /d "%~dp0"

:: Check Node / npm
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed or not in your system PATH!
    echo Please install Node.js LTS version from https://nodejs.org/
    pause
    exit /b 1
)
echo [OK] Node.js found:
node --version
echo.

echo Installing Next.js dependencies...
call npm install
if %errorlevel% neq 0 (
    echo [ERROR] npm install encountered an issue.
    pause
    exit /b 1
)

echo.
echo =======================================================
echo                 SETUP COMPLETE!
echo =======================================================
echo You can now double-click "run_project.bat" to launch!
echo.
pause
