#!/usr/bin/env bash
# ============================================================
#  算法面试重学指南 - macOS / Linux 一键启动脚本
#  用途：在当前目录启动 Python 静态文件服务器（端口 8080）
#  注意：本项目使用原生 ES Modules，必须通过 http:// 访问，
#        不能直接双击 index.html 用 file:// 打开。
# ============================================================

set -u

# 切换到脚本所在目录（无论从何处执行）
cd "$(dirname "$0")" || exit 1

PORT="${1:-8080}"
PY_CMD=""

if command -v python3 >/dev/null 2>&1; then
  PY_CMD="python3"
elif command -v python >/dev/null 2>&1; then
  PY_CMD="python"
fi

if [ -z "$PY_CMD" ]; then
  echo ""
  echo "[错误] 未检测到 Python。"
  echo ""
  echo "请任选其一："
  echo "  1. 安装 Python 3（macOS 可用: brew install python3）"
  echo "  2. 使用 Node.js：npx serve ."
  echo "  3. 使用 VS Code 的 Live Server 扩展"
  echo ""
  exit 1
fi

echo ""
echo "============================================================"
echo "  算法面试重学指南 - 本地静态服务器"
echo "============================================================"
echo "  访问地址: http://localhost:${PORT}"
echo "  专题示例: http://localhost:${PORT}/topics/01-complexity.html"
echo ""
echo "  提示: 本项目使用原生 ES Modules，请勿用 file:// 直接打开。"
echo "  停止服务器: 按 Ctrl+C"
echo "  自定义端口: ./start-server.sh 8081"
echo "============================================================"
echo ""

exec "$PY_CMD" -m http.server "$PORT"
