@echo off
REM Kiểm tra xem node có được cài đặt không
where node >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo Node.js không được cài đặt. Vui lòng cài đặt Node.js trước.
    pause
    exit /b 1
)

REM Di chuyển đến thư mục chứa server.js
cd /d %~dp0

REM Mở terminal và chạy node server.js
start cmd /k node server.js