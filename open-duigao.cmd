@echo off
title Duigao
cd /d "%~dp0"
if not exist "tool\start.mjs" goto unzip
where node >nul 2>nul
if errorlevel 1 goto nonode
chcp 65001 >nul
node "tool\start.mjs" en
if errorlevel 1 pause
exit /b

:unzip
echo.
echo The ZIP has not been extracted yet.
echo Right-click the ZIP you downloaded, choose "Extract All",
echo then double-click this file again inside the extracted folder.
echo.
pause
exit /b 1

:nonode
echo.
echo Node.js is not installed on this computer, and Duigao needs it to run.
echo Press any key to open the download page. Choose the LTS version,
echo install it, then double-click this file again.
echo.
pause
start "" "https://nodejs.org/"
exit /b 1
