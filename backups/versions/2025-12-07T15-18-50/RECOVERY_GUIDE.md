# 版本恢复指南

## 版本信息
- 版本: 1.0.0
- 构建时间: 2025-12-07T15:18:50.285Z
- 环境ID: cloud1-5gx7973w470e3dad
- 备份时间: 2025-12-07T15-18-50

## 恢复步骤

### 1. 配置文件恢复
```bash
# 恢复云开发配置
cp 2025-12-07T15-18-50/cloudbaserc.json ./

# 恢复项目配置
cp 2025-12-07T15-18-50/project.config.json ./

# 恢复应用配置
cp 2025-12-07T15-18-50/app.json ./

# 恢复入口文件
cp 2025-12-07T15-18-50/app.js ./
```

### 2. 云函数恢复
```bash
# 恢复公共模块
cp -r 2025-12-07T15-18-50/cloudfunctions/common ./cloudfunctions/

# 检查云函数清单
cat 2025-12-07T15-18-50/cloudfunctions/functions-manifest.json

# 根据清单重新部署云函数
```

### 3. 数据库配置恢复
使用版本备份中的配置文件恢复数据库权限和集合设置。

### 4. 验证恢复
```bash
# 运行连接测试
node testCloudConnection.js

# 运行云函数测试
node testCloudFunctions.js

# 运行服务验证
node verifyCloudServices.js
```

## 注意事项
1. 恢复前请备份当前版本
2. 确保环境ID一致
3. 验证所有功能正常后再投入使用
4. 重要数据请使用数据库备份恢复

## 联系支持
如遇到恢复问题，请参考：
- 部署报告: 2025-12-07T15-18-50/deploy-report.json
- 验证报告: 2025-12-07T15-18-50/verification-report.json
- 版本信息: 2025-12-07T15-18-50/version-info.json
