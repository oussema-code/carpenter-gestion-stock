@echo off
title BAM Stock Management
echo.
echo ========================================
echo   BAM Stock Management System
echo ========================================
echo.
echo Starting server...
echo.

cd /d "%~dp0"
cd server

REM Check if Node.js is available
node --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Node.js is not installed or not in PATH
    echo.
    echo Please install Node.js from: https://nodejs.org
    echo Download the LTS version and install it.
    echo.
    pause
    exit /b 1
)

REM Start the server
echo Server starting on port 5000...
start /B node server.js

REM Wait for server to start
timeout /t 5 /nobreak >nul

REM Open browser
echo Opening application...
start http://localhost:5000

echo.
echo ========================================
echo Application is running!
echo.
echo Server: http://localhost:5000
echo.
echo Close this window to stop the server.
echo ========================================
echo.

REM Keep the window open
pause >nul