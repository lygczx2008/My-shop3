# 商品管理功能部署指南

## 🚀 快速开始

### 方法一：使用微信开发者工具部署（推荐）

1. **打开微信开发者工具**
2. **上传并部署云函数**：
   - 在左侧文件树中找到 cloudfunctions 文件夹
   - 右键点击 productManager 文件夹，选择"上传并部署：云端安装依赖"
   - 右键点击 initProductManager 文件夹，选择"上传并部署：云端安装依赖"

3. **初始化数据库**：
   部署完成后，在微信开发者工具控制台执行：
   ```javascript
   wx.cloud.callFunction({
     name: 'initProductManager'
   }).then(res => {
     console.log('初始化结果:', res.result)
   })
   ```

4. **访问商品管理**：
   - 在 tabBar 中新增的"管理"选项
   - 开始使用商品管理功能

## 🔧 手动创建集合（备用方案）

如果云函数部署失败，可以在云开发控制台手动创建以下集合：

### 1. 创建 products 集合
```json
{
  "_id": "自动生成",
  "name": "商品名称",
  "description": "商品描述",
  "price": 99.99,
  "originalPrice": 129.99,
  "category": "分类ID",
  "images": ["图片URL数组"],
  "stock": 100,
  "status": "active",
  "createTime": "时间戳",
  "updateTime": "时间戳"
}
```

### 2. 创建 categories 集合
```json
{
  "_id": "cat_001",
  "name": "分类名称",
  "level": 1,
  "parentId": null,
  "icon": "/images/category/electronics.png",
  "sort": 1,
  "status": "active",
  "createTime": "时间戳",
  "updateTime": "时间戳"
}
```

### 3. 创建 product_stats 集合
```json
{
  "_id": "自动生成",
  "date": "2025-01-01",
  "totalProducts": 100,
  "activeProducts": 80,
  "totalStock": 1000,
  "totalRevenue": 10000
}
```

## 🛡️ 权限配置

在云开发控制台设置以下权限：
- products：所有用户可读，仅创建者可写
- categories：所有用户可读，管理员可写
- product_stats：仅管理员可读写

## 📱 测试步骤

1. 在 tabBar 中点击"管理"进入商品管理页面
2. 点击"+"按钮添加新商品
3. 填写商品信息并上传图片
4. 保存商品后检查列表显示
5. 测试编辑和删除功能

## 🚨 常见问题

### Q: 提示"数据库集合不存在"
A: 确保已部署 initProductManager 云函数并成功运行初始化

### Q: 图片上传失败
A: 检查云存储权限配置，确保已开启文件上传权限

### Q: 分类无法加载
A: 检查 categories 集合是否有数据，必要时手动添加初始分类

### Q: 权限错误
A: 在云开发控制台检查数据库权限设置

## 📞 技术支持

如遇到问题，请检查：
1. 云函数是否部署成功
2. 数据库集合是否创建
3. 权限配置是否正确
4. 网络连接是否正常