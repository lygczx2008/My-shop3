#!/bin/bash
echo "🚀 快速启动云函数监控..."

# 检查依赖
if ! command -v node &> /dev/null; then
    echo "❌ Node.js 未安装"
    exit 1
fi

echo "📊 启动监控服务..."
node monitoring.js

echo "📋 监控已启动，按 Ctrl+C 停止"
echo "📖 查看文档: cat MONITORING_GUIDE.md"
