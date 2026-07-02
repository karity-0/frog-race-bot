@echo off

echo compiling script
call frida-compile script.ts -o _script.js -S -c

if %ERRORLEVEL% NEQ 0 (
    pause
    exit /b %ERRORLEVEL%
)

echo starting spawner
call python spawner.py

pause