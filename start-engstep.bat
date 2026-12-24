@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
title EngStep 拾级英语

where node >nul 2>nul
if errorlevel 1 (
  echo [错误] 未检测到 Node.js，请先安装 Node.js 18 或更高版本：https://nodejs.org/
  echo.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo 首次运行：正在安装依赖，请稍候...
  call npm install
  if errorlevel 1 (
    echo.
    echo [错误] 依赖安装失败，请检查网络连接后重新运行本脚本。
    echo.
    pause
    exit /b 1
  )
)

echo 正在启动 EngStep 拾级英语...
echo 浏览器会自动打开应用页面，关闭本窗口即可停止服务。
echo.
call npm run dev -- --open
if errorlevel 1 (
  echo.
  echo 服务异常退出，请查看上方错误信息。
  pause
)
endlocal
