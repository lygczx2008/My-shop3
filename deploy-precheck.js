/**
 * 云函数部署前环境检查脚本
 * 用于验证生产环境配置和依赖
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 开始部署前环境检查...');
console.log('=====================================');

// 1. 检查环境配置
console.log('\n1️⃣ 检查云开发环境配置...');
try {
  const cloudbasercPath = path.join(__dirname, 'cloudbaserc.json');
  if (fs.existsSync(cloudbasercPath)) {
    const cloudbaserc = JSON.parse(fs.readFileSync(cloudbasercPath, 'utf8'));
    console.log('✅ cloudbaserc.json 存在');
    console.log('📋 环境ID:', cloudbaserc.envId || 'cloud1-5gx7973w470e3dad');
    
    // 检查函数配置
    if (cloudbaserc.functions) {
      console.log('📋 已配置的云函数数量:', Object.keys(cloudbaserc.functions).length);
    } else {
      console.log('⚠️  cloudbaserc.json 中没有函数配置');
    }
  } else {
    console.log('❌ cloudbaserc.json 不存在');
  }
} catch (error) {
  console.log('❌ 读取 cloudbaserc.json 失败:', error.message);
}

// 2. 检查云函数目录结构
console.log('\n2️⃣ 检查云函数目录结构...');
const cloudfunctionsPath = path.join(__dirname, 'cloudfunctions');

if (fs.existsSync(cloudfunctionsPath)) {
  const functions = fs.readdirSync(cloudfunctionsPath).filter(item => {
    const itemPath = path.join(cloudfunctionsPath, item);
    return fs.statSync(itemPath).isDirectory();
  });
  
  console.log('✅ cloudfunctions 目录存在');
  console.log('📋 发现的云函数:', functions.join(', '));
  
  // 检查关键函数
  const requiredFunctions = ['goodsManager', 'testGoodsQuery'];
  const missingFunctions = requiredFunctions.filter(func => !functions.includes(func));
  
  if (missingFunctions.length === 0) {
    console.log('✅ 所有必需的云函数都存在');
  } else {
    console.log('⚠️  缺少的云函数:', missingFunctions.join(', '));
  }
} else {
  console.log('❌ cloudfunctions 目录不存在');
}

// 3. 检查云函数文件完整性
console.log('\n3️⃣ 检查云函数文件完整性...');
const checkFunctionFiles = (functionName) => {
  const functionPath = path.join(cloudfunctionsPath, functionName);
  const requiredFiles = ['index.js', 'package.json'];
  
  const missing = requiredFiles.filter(file => !fs.existsSync(path.join(functionPath, file)));
  
  if (missing.length === 0) {
    console.log(`✅ ${functionName}: 文件完整`);
    return true;
  } else {
    console.log(`❌ ${functionName}: 缺少文件 ${missing.join(', ')}`);
    return false;
  }
};

['goodsManager', 'testGoodsQuery'].forEach(func => {
  if (fs.existsSync(path.join(cloudfunctionsPath, func))) {
    checkFunctionFiles(func);
  }
});

// 4. 检查依赖包
console.log('\n4️⃣ 检查依赖包配置...');
try {
  const packagePath = path.join(cloudfunctionsPath, 'testGoodsQuery', 'package.json');
  if (fs.existsSync(packagePath)) {
    const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    console.log('✅ testGoodsQuery package.json 存在');
    console.log('📋 依赖包:', Object.keys(packageJson.dependencies || {}).join(', '));
    
    if (packageJson.dependencies && packageJson.dependencies['wx-server-sdk']) {
      console.log('✅ wx-server-sdk 依赖已配置');
    } else {
      console.log('⚠️  wx-server-sdk 依赖缺失');
    }
  }
} catch (error) {
  console.log('❌ 检查依赖包失败:', error.message);
}

// 5. 检查权限配置
console.log('\n5️⃣ 检查权限配置...');
try {
  const configPath = path.join(cloudfunctionsPath, 'testGoodsQuery', 'config.json');
  if (fs.existsSync(configPath)) {
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    console.log('✅ testGoodsQuery config.json 存在');
    console.log('📋 权限配置:', JSON.stringify(config.permissions, null, 2));
  } else {
    console.log('⚠️  testGoodsQuery config.json 不存在，将使用默认权限');
  }
} catch (error) {
  console.log('❌ 检查权限配置失败:', error.message);
}

// 6. 生成检查报告
console.log('\n📊 环境检查总结');
console.log('=====================================');
console.log('✅ 环境检查完成');
console.log('📝 请检查上述输出，确认所有项目都正常后再进行部署');
console.log('');
console.log('⚠️  注意事项:');
console.log('   1. 确保云开发环境已正确配置');
console.log('   2. 确认所有必需的云函数文件都存在');
console.log('   3. 验证依赖包配置正确');
console.log('   4. 检查权限配置是否符合要求');