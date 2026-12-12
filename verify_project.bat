@echo off
title IoT Testbed - System Verification
echo =======================================================
echo          IoT Testbed - Verification & Test Suite
echo =======================================================
echo.

cd /d "%~dp0Software\Source\backend"

if not exist "venv\Scripts\python.exe" (
    echo [ERROR] Virtual environment not found. Please run setup.bat first!
    pause
    exit /b 1
)

echo Running backend API and database tests...
venv\Scripts\python.exe test_api.py
if %errorlevel% equ 0 (
    echo.
    echo [SUCCESS] All backend, database, and API checks passed!
) else (
    echo.
    echo [FAILURE] Some API checks failed. Make sure backend is running or check error details above.
)

echo.
pause
