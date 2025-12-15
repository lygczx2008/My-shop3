
# 云函数监控和回滚方案

## 📊 监控配置

### 监控指标
- **性能指标**: 响应时间、错误率、内存使用
- **业务指标**: 调用次数、成功率

### 告警阈值
- 响应时间 > 5秒
- 错误率 > 5%
- 成功率 < 95%

### 监控频率
- 健康检查: 每30秒
- 性能监控: 每5分钟

## 🔄 回滚方案

### 回滚触发条件
1. 错误率持续超过10%
2. 响应时间持续超过10秒
3. 关键功能不可用
4. 数据一致性问题

### 回滚步骤
1. 停止当前云函数
2. 恢复备份版本
3. 重新部署云函数
4. 验证功能正常
5. 通知相关团队

### 回滚验证
- testGoodsQuery.getGoodsList
- testGoodsQuery.getGoodsDetail
- goodsManager.getGoodsList

## 🚨 应急响应

### 快速回滚命令
```bash
# 使用最新备份回滚
./rollback.sh

# 使用指定备份回滚
./rollback.sh 2025-12-08T02-03-03-746Z
```

### 监控检查
```bash
# 启动监控
node monitoring.js

# 检查特定函数
node monitor-single.js testGoodsQuery
```

### 功能验证
```javascript
// 验证商品查询功能
wx.cloud.callFunction({
  name: 'testGoodsQuery',
  data: { action: 'getGoodsList' }
}).then(res => {
  console.log('查询成功:', res.result);
});
```

## 📈 性能优化建议

1. **缓存策略**: 为频繁查询的商品数据添加缓存
2. **数据库优化**: 优化查询索引和分页
3. **并发控制**: 限制并发请求数量
4. **资源配额**: 根据实际使用调整内存和超时设置
