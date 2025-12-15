// 微信开发者工具部署脚本
// 在微信开发者工具控制台中运行此脚本

console.log('🚀 开始部署 generateGoodsId 云函数...');

// 1. 安装依赖
console.log('📦 安装依赖...');
const { execSync } = require('child_process');

try {
  execSync('npm install --production', { 
    stdio: 'inherit',
    cwd: './cloudfunctions/generateGoodsId' 
  });
  console.log('✅ 依赖安装成功');
} catch (error) {
  console.error('❌ 依赖安装失败:', error.message);
  console.log('💡 请手动安装: npm install --production');
}

// 2. 验证依赖
const fs = require('fs');
const path = require('path');

const nodeModulesPath = path.join('./cloudfunctions/generateGoodsId', 'node_modules', 'wx-server-sdk');
if (fs.existsSync(nodeModulesPath)) {
  console.log('✅ 依赖验证通过');
} else {
  console.log('❌ 依赖验证失败');
}

console.log('🎯 接下来请在云函数目录右键选择: "上传并部署：云端安装依赖"');
