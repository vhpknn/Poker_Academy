@echo off
chcp 65001 >nul
title Adaptive Poker Academy (Python Server)

:: ถอยจาก Poker_Academy\sever ขึ้นไปที่โฟลเดอร์หลัก Poker_Academy
cd /d "%~dp0.."

:: ถ้ายังไม่เคย Build โฟลเดอร์ dist ให้สั่ง Build อัตโนมัติในครั้งแรก
if not exist "dist\index.html" (
    echo [1/2] กำลังรวมไฟล์ตัวเกมครั้งแรก ^(npm run build^)... รอสักครู่นะครับ
    call npm run build
)

echo [พร้อมเล่น] กำลังรันเซิร์ฟเวอร์ด้วย Python จากโฟลเดอร์ sever...
where python >nul 2>nul
if %errorlevel%==0 (
    python "%~dp0server.py"
) else (
    py "%~dp0server.py"
)
pause