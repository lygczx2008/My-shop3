// 检查和修复云函数冲突
// 在微信开发者工具控制台中运行

console.log('🔍 检查云函数状态...');

// 检查本地文件
const fs = require('fs');
const path = require('path');

const functionPath = './cloudfunctions/generateGoodsId';
const packagePath = path.join(functionPath, 'package.json');
const indexPath = path.join(functionPath, 'index.js');
const configPath = path.join(functionPath, 'config.json');

console.log('📋 本地文件检查:');
console.log('   package.json:', fs.existsSync(packagePath) ? '✅' : '❌');
console.log('   index.js:', fs.existsSync(indexPath) ? '✅' : '❌');
console.log('   config.json:', fs.existsSync(configPath) ? '✅' : '❌');

// 检查依赖
const nodeModulesPath = path.join(functionPath, 'node_modules');
const hasDeps = fs.existsSync(nodeModulesPath);

console.log('   node_modules:', hasDeps ? '✅' : '❌');

console.log('\n🎯 建议操作:');
if (hasDeps) {
  console.log('✅ 依赖已安装，可以直接更新部署');
  console.log('   操作: 右键文件夹 -> "上传并部署：云端安装依赖"');
} else {
  console.log('⚠️  需要先安装依赖');
  console.log('   1. 进入终端: 右键文件夹 -> 在终端中打开');
  console.log('   2. 安装依赖: npm install --production');
  console.log('   3. 部署: 右键文件夹 -> "上传并部署：云端安装依赖"');
}

console.log('\n🔧 如果仍有冲突:');
console.log('   1. 同步云函数列表');
console.log('   2. 或删除云端函数后重新创建');
console.log('   3. 或重命名本地函数');
