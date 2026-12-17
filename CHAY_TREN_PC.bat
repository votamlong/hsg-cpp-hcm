@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================================
echo   HE THONG ON LUYEN C++ HSG THCS TP.HCM - CHUAN THEMIS
echo ============================================================
echo.
if not exist "dist\index.html" (
  echo Dang build giao dien web lan dau...
  call npm.cmd run build
)
echo Dang khoi dong May cham Themis cuc bo (MinGW g++) tai http://localhost:3001 ...
start "" http://localhost:3001
node server/themis-server.mjs
pause
