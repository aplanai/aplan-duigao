@echo off
rem Keep this file ASCII only. cmd breaks lines that contain Chinese text.
chcp 65001 >nul
title A-Plan DuiGao
cd /d "%~dp0"
if not exist "tool\start.mjs" goto unzip
where node >nul 2>nul
if errorlevel 1 goto nonode
node "tool\start.mjs"
if errorlevel 1 pause
exit /b

:unzip
powershell -NoProfile -Command "[Console]::OutputEncoding=[Text.Encoding]::UTF8; [regex]::Unescape('\n\u9084\u6c92\u89e3\u58d3\u7e2e\u3002\n\u8acb\u5148\u5728\u4e0b\u8f09\u7684 ZIP \u4e0a\u6309\u53f3\u9375\uff0c\u9078\u300c\u89e3\u58d3\u7e2e\u5168\u90e8\u300d\uff0c\u518d\u5230\u89e3\u958b\u7684\u8cc7\u6599\u593e\u88e1\u9ede\u5169\u4e0b\u3002\n')"
pause
exit /b 1

:nonode
powershell -NoProfile -Command "[Console]::OutputEncoding=[Text.Encoding]::UTF8; [regex]::Unescape('\n\u9019\u53f0\u96fb\u8166\u9084\u6c92\u6709 Node.js\uff0c\u5c0d\u7a3f\u8981\u9760\u5b83\u624d\u80fd\u8dd1\u3002\n\u6309\u4efb\u610f\u9375\u6703\u6253\u958b\u4e0b\u8f09\u9801\uff0c\u9078 LTS \u7248\uff0c\u88dd\u597d\u5f8c\u518d\u9ede\u5169\u4e0b\u4e00\u6b21\u3002\n')"
pause
start "" "https://nodejs.org/"
exit /b 1
