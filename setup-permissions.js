/**
 * 云函数权限和依赖管理脚本
 * 确保云函数具有正确的数据库访问权限
 */

const fs = require('fs');
const path = require('path');

console.log('🔐 配置云函数权限和依赖...');
console.log('=====================================');

// 云函数权限配置
const functionConfigs = {
  testGoodsQuery: {
    permissions: [
      'database.query.collection',
      'database.collection.get',
      'database.collection.count'
    ],
    environment: 'cloud1-5gx7973w470e3dad',
    timeout: 20,
    memorySize: 256
  },
  goodsManager: {
    permissions: [
      'database.query.collection',
      'database.collection.get',
      'database.collection.add',
      'database.collection.update',
      'database.collection.remove',
      'database.collection.count'
    ],
    environment: 'cloud1-5gx7973w470e3dad',
    timeout: 20,
    memorySize: 256
  }
};

// 检查和更新云函数配置
const configureFunction = (functionName, config) => {
  console.log(`\n🔧 配置 ${functionName}...`);
  
  try {
    const configPath = path.join(__dirname, 'cloudfunctions', functionName, 'config.json');
    const packagePath = path.join(__dirname, 'cloudfunctions', functionName, 'package.json');
    
    // 更新 config.json
    let currentConfig = {};
    if (fs.existsSync(configPath)) {
      currentConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    }
    
    const newConfig = {
      ...currentConfig,
      permissions: {
        openapi: config.permissions
      },
      environment: config.environment,
      timeout: config.timeout,
      memorySize: config.memorySize
    };
    
    fs.writeFileSync(configPath, JSON.stringify(newConfig, null, 2));
    console.log('✅ 权限配置已更新');
    
    // 检查 package.json 依赖
    let packageConfig = {};
    if (fs.existsSync(packagePath)) {
      packageConfig = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    }
    
    // 确保有必要的依赖
    const requiredDependencies = {
      'wx-server-sdk': '~2.6.3'
    };
    
    packageConfig.dependencies = {
      ...requiredDependencies,
      ...(packageConfig.dependencies || {})
    };
    
    fs.writeFileSync(packagePath, JSON.stringify(packageConfig, null, 2));
    console.log('✅ 依赖配置已更新');
    
    // 输出配置信息
    console.log('📋 配置详情:');
    console.log(`   环境ID: ${config.environment}`);
    console.log(`   权限数量: ${config.permissions.length}`);
    console.log(`   超时时间: ${config.timeout}秒`);
    console.log(`   内存大小: ${config.memorySize}MB`);
    
    return true;
    
  } catch (error) {
    console.log(`❌ 配置 ${functionName} 失败:`, error.message);
    return false;
  }
};

// 验证配置
const verifyConfiguration = (functionName) => {
  console.log(`\n🔍 验证 ${functionName} 配置...`);
  
  try {
    const configPath = path.join(__dirname, 'cloudfunctions', functionName, 'config.json');
    const packagePath = path.join(__dirname, 'cloudfunctions', functionName, 'package.json');
    
    if (!fs.existsSync(configPath)) {
      console.log('❌ config.json 不存在');
      return false;
    }
    
    if (!fs.existsSync(packagePath)) {
      console.log('❌ package.json 不存在');
      return false;
    }
    
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    const packageConfig = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    
    // 检查必要字段
    const requiredFields = ['permissions', 'environment', 'timeout', 'memorySize'];
    const missingFields = requiredFields.filter(field => !config[field]);
    
    if (missingFields.length > 0) {
      console.log(`❌ 缺少配置字段: ${missingFields.join(', ')}`);
      return false;
    }
    
    // 检查依赖
    if (!packageConfig.dependencies || !packageConfig.dependencies['wx-server-sdk']) {
      console.log('❌ 缺少 wx-server-sdk 依赖');
      return false;
    }
    
    console.log('✅ 配置验证通过');
    return true;
    
  } catch (error) {
    console.log(`❌ 验证配置失败:`, error.message);
    return false;
  }
};

// 生成权限配置报告
const generatePermissionReport = (results) => {
  const report = {
    timestamp: new Date().toISOString(),
    environment: 'cloud1-5gx7973w470e3dad',
    configurations: Object.keys(functionConfigs).map(name => ({
      functionName: name,
      configured: results[name] || false,
      permissions: functionConfigs[name].permissions,
      environment: functionConfigs[name].environment
    })),
    summary: Object.values(results).every(r => r) ? '所有函数配置成功' : '部分函数配置失败'
  };
  
  const reportPath = path.join(__dirname, 'permission-report.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  
  console.log('\n📊 权限配置报告:', reportPath);
  return report;
};

// 主执行函数
const main = () => {
  const results = {};
  
  console.log('📋 配置计划:');
  Object.keys(functionConfigs).forEach(name => {
    console.log(`   📝 ${name} - 权限配置`);
  });
  
  // 配置所有函数
  console.log('\n🔄 开始配置...');
  Object.keys(functionConfigs).forEach(functionName => {
    const config = functionConfigs[functionName];
    const success = configureFunction(functionName, config);
    
    if (success) {
      const verified = verifyConfiguration(functionName);
      results[functionName] = verified;
    } else {
      results[functionName] = false;
    }
  });
  
  // 生成报告
  const report = generatePermissionReport(results);
  
  // 输出总结
  console.log('\n🎉 权限配置完成总结');
  console.log('=====================================');
  
  const successCount = Object.values(results).filter(r => r).length;
  const totalCount = Object.keys(results).length;
  
  console.log(`✅ 成功配置: ${successCount}/${totalCount} 个函数`);
  console.log(`📝 配置状态: ${report.summary}`);
  
  if (successCount === totalCount) {
    console.log('\n🎯 下一步:');
    console.log('1. 运行功能测试验证权限配置是否生效');
    console.log('2. 监控云函数运行情况');
  } else {
    console.log('\n⚠️  注意事项:');
    console.log('1. 检查配置失败的函数');
    console.log('2. 手动修复配置问题');
  }
};

// 运行配置
main();