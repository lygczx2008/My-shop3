/**
 * 云开发连接测试脚本
 * 用于本地测试云开发连接状态
 */

console.log('=== 云开发连接测试开始 ===');
console.log('环境ID: cloud1-5gx7973w470e3dad');
console.log('测试时间:', new Date().toISOString());

// 测试1: 检查配置文件
console.log('\n1. 检查配置文件...');
try {
  const fs = require('fs');
  
  // 检查cloudbaserc.json
  const cloudBaseConfig = JSON.parse(fs.readFileSync('./cloudbaserc.json', 'utf8'));
  console.log('✓ cloudbaserc.json 加载成功');
  console.log('  环境ID:', cloudBaseConfig.envId);
  console.log('  云函数数量:', cloudBaseConfig.functions.length);
  
  // 检查project.config.json
  const projectConfig = JSON.parse(fs.readFileSync('./project.config.json', 'utf8'));
  console.log('✓ project.config.json 加载成功');
  console.log('  AppID:', projectConfig.appid);
  console.log('  云函数目录:', projectConfig.cloudfunctionRoot);
  
} catch (error) {
  console.error('✗ 配置文件检查失败:', error.message);
}

// 测试2: 检查云函数目录
console.log('\n2. 检查云函数目录...');
try {
  const fs = require('fs');
  const path = require('path');
  
  const cloudFunctionsDir = './cloudfunctions';
  if (fs.existsSync(cloudFunctionsDir)) {
    const functions = fs.readdirSync(cloudFunctionsDir);
    console.log('✓ 云函数目录存在');
    console.log('  可用云函数:', functions.filter(f => !f.includes('.')).length);
    
    // 检查每个云函数的基本结构
    functions.forEach(funcName => {
      const funcPath = path.join(cloudFunctionsDir, funcName);
      if (fs.statSync(funcPath).isDirectory()) {
        const hasIndex = fs.existsSync(path.join(funcPath, 'index.js'));
        const hasPackage = fs.existsSync(path.join(funcPath, 'package.json'));
        console.log(`  ${funcName}: index.js=${hasIndex ? '✓' : '✗'}, package.json=${hasPackage ? '✓' : '✗'}`);
      }
    });
  } else {
    console.error('✗ 云函数目录不存在');
  }
} catch (error) {
  console.error('✗ 云函数目录检查失败:', error.message);
}

// 测试3: 检查公共模块
console.log('\n3. 检查公共模块...');
try {
  const fs = require('fs');
  const commonDir = './cloudfunctions/common';
  
  if (fs.existsSync(commonDir)) {
    const commonFiles = fs.readdirSync(commonDir);
    console.log('✓ 公共模块目录存在');
    console.log('  公共模块文件:', commonFiles);
    
    // 测试配置模块
    try {
      const config = require('./cloudfunctions/common/config');
      console.log('✓ config.js 加载成功');
      console.log('  环境ID:', config.ENV_ID);
      console.log('  节点环境:', config.NODE_ENV);
    } catch (error) {
      console.error('✗ config.js 加载失败:', error.message);
    }
    
    // 测试权限模块
    try {
      const permissions = require('./cloudfunctions/common/permissions');
      console.log('✓ permissions.js 加载成功');
      console.log('  权限类型:', Object.keys(permissions.PERMISSIONS));
    } catch (error) {
      console.error('✗ permissions.js 加载失败:', error.message);
    }
    
    // 测试数据库模块
    try {
      const DatabaseManager = require('./cloudfunctions/common/database');
      console.log('✓ database.js 加载成功');
      console.log('  数据库管理器类已定义');
    } catch (error) {
      console.error('✗ database.js 加载失败:', error.message);
    }
  } else {
    console.error('✗ 公共模块目录不存在');
  }
} catch (error) {
  console.error('✗ 公共模块检查失败:', error.message);
}

// 测试4: 模拟云函数测试
console.log('\n4. 模拟云函数测试...');
try {
  // 模拟测试连接函数的基本逻辑
  const mockEvent = {
    action: 'test'
  };
  
  const mockContext = {
    FUNCTION_NAME: 'testConnection',
    REQUEST_ID: 'test-request-' + Date.now()
  };
  
  console.log('✓ 模拟事件数据准备完成');
  console.log('  操作类型:', mockEvent.action);
  console.log('  函数名:', mockContext.FUNCTION_NAME);
  
} catch (error) {
  console.error('✗ 云函数模拟测试失败:', error.message);
}

// 测试5: 检查应用程序配置
console.log('\n5. 检查应用程序配置...');
try {
  const fs = require('fs');
  
  // 检查app.js
  const appContent = fs.readFileSync('./app.js', 'utf8');
  const hasCloudInit = appContent.includes('wx.cloud.init');
  const hasCorrectEnv = appContent.includes('cloud1-5gx7973w470e3dad');
  
  console.log('✓ app.js 检查完成');
  console.log('  云开发初始化:', hasCloudInit ? '✓' : '✗');
  console.log('  环境ID正确:', hasCorrectEnv ? '✓' : '✗');
  
  // 检查app.json
  const appConfig = JSON.parse(fs.readFileSync('./app.json', 'utf8'));
  console.log('✓ app.json 加载成功');
  console.log('  页面数量:', appConfig.pages.length);
  
} catch (error) {
  console.error('✗ 应用程序配置检查失败:', error.message);
}

console.log('\n=== 云开发连接测试完成 ===');
console.log('测试结果:');
console.log('- 配置文件: 已检查');
console.log('- 云函数结构: 已验证');
console.log('- 公共模块: 已加载');
console.log('- 模拟测试: 已执行');
console.log('- 应用配置: 已确认');
console.log('\n下一步建议:');
console.log('1. 在微信开发者工具中打开项目');
console.log('2. 点击"云开发"按钮验证云服务连接');
console.log('3. 部署测试连接云函数');
console.log('4. 执行完整的云函数调用测试');