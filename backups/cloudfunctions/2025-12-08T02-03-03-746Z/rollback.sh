#!/bin/bash
# 云函数回滚脚本
# 自动生成于 2025-12-08T02:03:05.381Z

BACKUP_DIR="D:\My shop3\backups\cloudfunctions\2025-12-08T02-03-03-746Z"
CLOUDFUNCTIONS_DIR="D:\My shop3\cloudfunctions"

echo "🔄 开始回滚云函数..."
echo "备份目录: $BACKUP_DIR"
echo "目标目录: $CLOUDFUNCTIONS_DIR"

# 回滚函数

# 回滚 goodsManager
if [ -d "$BACKUP_DIR/goodsManager" ]; then
  echo "回滚 goodsManager..."
  rm -rf "$CLOUDFUNCTIONS_DIR/goodsManager"
  cp -r "$BACKUP_DIR/goodsManager" "$CLOUDFUNCTIONS_DIR/"
  echo "✅ goodsManager 回滚成功"
else
  echo "❌ goodsManager 备份不存在"
fi
# 回滚 testGoodsQuery
if [ -d "$BACKUP_DIR/testGoodsQuery" ]; then
  echo "回滚 testGoodsQuery..."
  rm -rf "$CLOUDFUNCTIONS_DIR/testGoodsQuery"
  cp -r "$BACKUP_DIR/testGoodsQuery" "$CLOUDFUNCTIONS_DIR/"
  echo "✅ testGoodsQuery 回滚成功"
else
  echo "❌ testGoodsQuery 备份不存在"
fi
# 回滚 common
if [ -d "$BACKUP_DIR/common" ]; then
  echo "回滚 common..."
  rm -rf "$CLOUDFUNCTIONS_DIR/common"
  cp -r "$BACKUP_DIR/common" "$CLOUDFUNCTIONS_DIR/"
  echo "✅ common 回滚成功"
else
  echo "❌ common 备份不存在"
fi

echo "🎉 云函数回滚完成"
echo "请重新部署云函数到生产环境"
