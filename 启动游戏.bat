@echo off
chcp 65001 >nul
title 河南科技大学 · 开元风云
cd /d "%~dp0"
echo 正在启动开元校区本地游戏...
node server.mjs --open
pause
