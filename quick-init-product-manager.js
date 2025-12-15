// 快速初始化商品管理功能的脚本
const fs = require('fs')
const path = require('path')

console.log('开始初始化商品管理功能...\n')

// 1. 检查云函数目录
const checkDirectories = () => {
  const requiredDirs = [
    'cloudfunctions/productManager',
    'cloudfunctions/initProductManager'
  ]
  
  console.log('1. 检查云函数目录...')
  requiredDirs.forEach(dir => {
    if (fs.existsSync(dir)) {
      console.log(`✓ ${dir} 目录存在`)
    } else {
      console.log(`✗ ${dir} 目录不存在`)
    }
  })
  console.log('')
}

// 2. 创建简化的部署说明
const createDeployGuide = () => {
  const guide = `# 商品管理功能部署指南

## 方法一：使用微信开发者工具部署（推荐）

1. **打开微信开发者工具**
2. **上传并部署云函数**：
   - 在左侧文件树中找到 cloudfunctions 文件夹
   - 右键点击 productManager 文件夹，选择"上传并部署：云端安装依赖"
   - 右键点击 initProductManager 文件夹，选择"上传并部署：云端安装依赖"

3. **初始化数据库**：
   - 部署完成后，在微信开发者工具控制台执行：
   \`\`\`javascript
   wx.cloud.callFunction({
     name: 'initProductManager'
   }).then(res => {
     console.log('初始化结果:', res.result)
   })
   \`\`\`

4. **访问商品管理**：
   - 在 tabBar 中点击"管理"选项
   - 开始使用商品管理功能

## 方法二：手动创建集合（备用方案）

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
  "status": "active|inactive|out_of_stock",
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
  "parentId": "父分类ID",
  "icon": "分类图标",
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

## 权限配置

在云开发控制台设置以下权限：
- products：所有用户可读，仅创建者可写
- categories：所有用户可读，管理员可写
- product_stats：仅管理员可读写

## 测试方法

1. 在商品管理页面点击"添加商品"
2. 填写商品信息并上传图片
3. 保存商品后检查列表显示
4. 测试编辑和删除功能
`

  fs.writeFileSync('PRODUCT_MANAGER_DEPLOY_GUIDE.md', guide, 'utf8')
  console.log('2. ✓ 已创建部署指南: PRODUCT_MANAGER_DEPLOY_GUIDE.md')
}

// 执行初始化步骤
checkDirectories()
createDeployGuide()

console.log('\n🚀 接下来的操作步骤：')
console.log('1. 在微信开发者工具中部署云函数')
console.log('2. 运行数据库初始化')
console.log('3. 开始使用商品管理功能')
console.log('\n详细说明请查看: PRODUCT_MANAGER_DEPLOY_GUIDE.md')