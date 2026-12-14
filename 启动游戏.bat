@echo off
chcp 65001 >nul
title WARD 404: NIGHT SHIFT - 本地游戏服务器
cd /d "%~dp0"
echo 正在启动《404病房：夜班》本地服务器...
start "" "http://localhost:4040"
node server.mjs
pause
