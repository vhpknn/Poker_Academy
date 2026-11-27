@echo off
chcp 65001 >nul
title Rebuild Adaptive Poker Academy

:: ถอยขึ้นไปรันคำสั่ง Build ที่โฟลเดอร์หลัก Poker_Academy
cd /d "%~dp0.."

echo กำลังอัปเดตไฟล์ตัวเกมชุดใหม่เข้าโฟลเดอร์ dist...
call npm run build
echo.
echo อัปเดตเสร็จสมบูรณ์! กดเปิด Start_Poker.bat เข้าเล่นได้เลยครับ
pause