@echo off
echo Stopping server on port 4000...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :4000 ^| findstr LISTENING') do (
    echo Killing process %%a
    taskkill /PID %%a /F
)
timeout /t 2 /nobreak > nul
echo Starting server...
node server.js

