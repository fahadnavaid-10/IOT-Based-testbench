@echo off
title Stop IoT Testbed
echo Stopping IoT Testbed servers...

:: Find and kill process on port 3000 (Next.js)
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3000 ^| findstr LISTENING') do (
    taskkill /f /pid %%a >nul 2>nul
)

:: Also kill ports 5000 and 8080 if running from legacy
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :5000 ^| findstr LISTENING') do (
    taskkill /f /pid %%a >nul 2>nul
)
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :8080 ^| findstr LISTENING') do (
    taskkill /f /pid %%a >nul 2>nul
)

echo IoT Testbed Server stopped successfully.
echo.
pause
