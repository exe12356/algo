@echo off
setlocal
chcp 65001 >nul

rem ============================================================
rem  算法面试重学指南 - Windows 一键启动脚本
rem  用途：在当前目录启动 Python 静态文件服务器（端口 8080）
rem  注意：本项目使用原生 ES Modules，必须通过 http:// 访问，
rem        不能直接双击 index.html 用 file:// 打开。
rem ============================================================

cd /d "%~dp0"

set "PORT=8080"
set "PY_CMD="

where python >nul 2>nul
if not errorlevel 1 (
  set "PY_CMD=python"
) else (
  where py >nul 2>nul
  if not errorlevel 1 set "PY_CMD=py -3"
)

if not defined PY_CMD (
  echo.
  echo [错误] 未检测到 Python。
  echo.
  echo 请任选其一：
  echo   1. 安装 Python 3：https://www.python.org/downloads/
  echo      安装时请勾选 "Add Python to PATH"
  echo   2. 使用 Node.js：npx serve .
  echo   3. 使用 VS Code 的 Live Server 扩展
  echo.
  pause
  exit /b 1
)

echo.
echo ============================================================
echo   算法面试重学指南 - 本地静态服务器
echo ============================================================
echo   访问地址: http://localhost:%PORT%
echo   专题示例: http://localhost:%PORT%/topics/01-complexity.html
echo.
echo   提示: 本项目使用原生 ES Modules，请勿用 file:// 直接打开。
echo   停止服务器: 按 Ctrl+C
echo ============================================================
echo.

%PY_CMD% -m http.server %PORT%

echo.
echo 服务器已停止。
pause
endlocal
