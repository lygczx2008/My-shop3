/**
 * 云端服务可用性验证脚本
 * 用于验证部署后的云端服务完整性和功能
 */

console.log('🔍 开始云端服务可用性验证...\n');

// 验证配置
const VERIFY_CONFIG = {
  envId: 'cloud1-5gx7973w470e3dad',
  testTimeout: 10000,
  retryAttempts: 3
};

// 验证结果
const verifyResults = {
  environment: { status: 'pending', details: {} },
  database: { status: 'pending', collections: {} },
  cloudFunctions: { status: 'pending', functions: {} },
  payment: { status: 'pending', methods: {} },
  performance: { status: 'pending', metrics: {} },
  summary: { total: 0, passed: 0, failed: 0 }
};

/**
 * 1. 验证云开发环境
 */
async function verifyEnvironment() {
  console.log('🌐 验证云开发环境...');
  
  try {
    // 初始化云开发
    wx.cloud.init({
      env: VERIFY_CONFIG.envId,
      traceUser: true
    });
    
    // 获取环境信息
    const wxContext = await wx.cloud.getWXContext();
    
    verifyResults.environment = {
      status: 'success',
      details: {
        envId: VERIFY_CONFIG.envId,
        appId: wxContext.APPID || 'wx12e27e182728a1e6',
        region: 'ap-shanghai',
        timestamp: new Date().toISOString()
      }
    };
    
    console.log('   ✅ 环境连接正常');
    console.log(`   📱 AppID: ${verifyResults.environment.details.appId}`);
    console.log(`   🌍 环境: ${verifyResults.environment.details.envId}`);
    
  } catch (error) {
    verifyResults.environment = {
      status: 'failed',
      error: error.message
    };
    console.error(`   ❌ 环境验证失败: ${error.message}`);
  }
  
  verifyResults.summary.total++;
  if (verifyResults.environment.status === 'success') {
    verifyResults.summary.passed++;
  } else {
    verifyResults.summary.failed++;
  }
}

/**
 * 2. 验证数据库服务
 */
async function verifyDatabase() {
  console.log('\n📊 验证数据库服务...');
  
  const requiredCollections = [
    'products', 'users', 'orders', 'cart',
    'addresses', 'paymentLogs', 'paymentErrors',
    'banners', 'reviews', '_connection_test'
  ];
  
  let successCount = 0;
  
  for (const collectionName of requiredCollections) {
    try {
      console.log(`   🔄 检查集合 ${collectionName}...`);
      
      const db = wx.cloud.database();
      const countResult = await db.collection(collectionName).count();
      
      verifyResults.database.collections[collectionName] = {
        status: 'success',
        count: countResult.total
      };
      
      console.log(`   ✅ ${collectionName}: ${countResult.total} 条记录`);
      successCount++;
      
    } catch (error) {
      verifyResults.database.collections[collectionName] = {
        status: 'failed',
        error: error.message
      };
      
      console.log(`   ❌ ${collectionName}: ${error.message}`);
    }
  }
  
  verifyResults.database.status = successCount === requiredCollections.length ? 'success' : 'partial';
  verifyResults.summary.total++;
  
  if (verifyResults.database.status === 'success') {
    verifyResults.summary.passed++;
    console.log(`   ✅ 数据库验证通过 (${successCount}/${requiredCollections.length})`);
  } else {
    verifyResults.summary.failed++;
    console.log(`   ⚠️ 数据库验证部分通过 (${successCount}/${requiredCollections.length})`);
  }
}

/**
 * 3. 验证云函数服务
 */
async function verifyCloudFunctions() {
  console.log('\n⚡ 验证云函数服务...');
  
  const functions = [
    'initDatabase',
    'testConnection',
    'goodsManager',
    'orderManager', 
    'wechatPayment',
    'alipayPayment',
    'createOrder',
    'paymentCallbackEnhanced'
  ];
  
  let successCount = 0;
  
  for (const functionName of functions) {
    try {
      console.log(`   🔄 测试函数 ${functionName}...`);
      
      const startTime = Date.now();
      
      const result = await wx.cloud.callFunction({
        name: functionName,
        data: {
          action: 'healthCheck',
          timestamp: Date.now()
        }
      });
      
      const responseTime = Date.now() - startTime;
      
      verifyResults.cloudFunctions.functions[functionName] = {
        status: 'success',
        responseTime: responseTime,
        response: result.result
      };
      
      console.log(`   ✅ ${functionName}: ${responseTime}ms`);
      successCount++;
      
    } catch (error) {
      verifyResults.cloudFunctions.functions[functionName] = {
        status: 'failed',
        error: error.message
      };
      
      console.log(`   ❌ ${functionName}: ${error.message}`);
    }
    
    // 添加延迟避免并发问题
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  
  verifyResults.cloudFunctions.status = successCount === functions.length ? 'success' : 'partial';
  verifyResults.summary.total++;
  
  if (verifyResults.cloudFunctions.status === 'success') {
    verifyResults.summary.passed++;
    console.log(`   ✅ 云函数验证通过 (${successCount}/${functions.length})`);
  } else {
    verifyResults.summary.failed++;
    console.log(`   ⚠️ 云函数验证部分通过 (${successCount}/${functions.length})`);
  }
}

/**
 * 4. 验证支付服务
 */
async function verifyPaymentServices() {
  console.log('\n💰 验证支付服务...');
  
  let successCount = 0;
  
  // 测试微信支付配置
  try {
    console.log('   🔄 测试微信支付配置...');
    
    const wechatResult = await wx.cloud.callFunction({
      name: 'wechatPayment',
      data: {
        action: 'checkConfig'
      }
    });
    
    verifyResults.payment.methods.wechat = {
      status: 'success',
      configCheck: wechatResult.result
    };
    
    console.log('   ✅ 微信支付配置检查完成');
    successCount++;
    
  } catch (error) {
    verifyResults.payment.methods.wechat = {
      status: 'failed',
      error: error.message
    };
    console.log(`   ⚠️ 微信支付配置检查失败: ${error.message}`);
  }
  
  // 测试支付宝配置
  try {
    console.log('   🔄 测试支付宝配置...');
    
    const alipayResult = await wx.cloud.callFunction({
      name: 'alipayPayment',
      data: {
        action: 'checkConfig'
      }
    });
    
    verifyResults.payment.methods.alipay = {
      status: 'success',
      configCheck: alipayResult.result
    };
    
    console.log('   ✅ 支付宝配置检查完成');
    successCount++;
    
  } catch (error) {
    verifyResults.payment.methods.alipay = {
      status: 'failed',
      error: error.message
    };
    console.log(`   ⚠️ 支付宝配置检查失败: ${error.message}`);
  }
  
  verifyResults.payment.status = successCount > 0 ? 'success' : 'failed';
  verifyResults.summary.total++;
  
  if (verifyResults.payment.status === 'success') {
    verifyResults.summary.passed++;
  } else {
    verifyResults.summary.failed++;
  }
}

/**
 * 5. 性能测试
 */
async function verifyPerformance() {
  console.log('\n🚀 验证服务性能...');
  
  const performanceTests = [];
  
  // 数据库查询性能
  try {
    console.log('   🔄 测试数据库查询性能...');
    
    const startTime = Date.now();
    await wx.cloud.database().collection('products').limit(10).get();
    const dbTime = Date.now() - startTime;
    
    performanceTests.push({
      name: '数据库查询',
      time: dbTime,
      status: dbTime < 1000 ? 'good' : 'slow'
    });
    
    console.log(`   ✅ 数据库查询: ${dbTime}ms`);
    
  } catch (error) {
    performanceTests.push({
      name: '数据库查询',
      error: error.message,
      status: 'failed'
    });
  }
  
  // 云函数调用性能
  try {
    console.log('   🔄 测试云函数调用性能...');
    
    const startTime = Date.now();
    await wx.cloud.callFunction({
      name: 'testConnection',
      data: { action: 'ping' }
    });
    const funcTime = Date.now() - startTime;
    
    performanceTests.push({
      name: '云函数调用',
      time: funcTime,
      status: funcTime < 2000 ? 'good' : 'slow'
    });
    
    console.log(`   ✅ 云函数调用: ${funcTime}ms`);
    
  } catch (error) {
    performanceTests.push({
      name: '云函数调用',
      error: error.message,
      status: 'failed'
    });
  }
  
  verifyResults.performance = {
    status: performanceTests.every(t => t.status !== 'failed') ? 'success' : 'partial',
    metrics: performanceTests
  };
  
  verifyResults.summary.total++;
  if (verifyResults.performance.status === 'success') {
    verifyResults.summary.passed++;
  } else {
    verifyResults.summary.failed++;
  }
}

/**
 * 6. 生成验证报告
 */
function generateVerifyReport() {
  console.log('\n' + '='.repeat(70));
  console.log('📋 云端服务验证报告');
  console.log('='.repeat(70));
  
  // 总体状态
  const successRate = (verifyResults.summary.passed / verifyResults.summary.total * 100).toFixed(1);
  console.log('\n📊 验证总体状态:');
  console.log(`   总项目: ${verifyResults.summary.total}`);
  console.log(`   通过: ${verifyResults.summary.passed}`);
  console.log(`   失败: ${verifyResults.summary.failed}`);
  console.log(`   成功率: ${successRate}%`);
  
  // 各模块状态
  console.log('\n🔍 各模块验证结果:');
  console.log(`   🌐 云开发环境: ${verifyResults.environment.status}`);
  console.log(`   📊 数据库服务: ${verifyResults.database.status}`);
  console.log(`   ⚡ 云函数服务: ${verifyResults.cloudFunctions.status}`);
  console.log(`   💰 支付服务: ${verifyResults.payment.status}`);
  console.log(`   🚀 性能测试: ${verifyResults.performance.status}`);
  
  // 详细问题
  console.log('\n⚠️ 发现的问题:');
  
  if (verifyResults.environment.status === 'failed') {
    console.log(`   - 环境配置: ${verifyResults.environment.error}`);
  }
  
  Object.entries(verifyResults.database.collections)
    .filter(([_, c]) => c.status === 'failed')
    .forEach(([name, collection]) => {
      console.log(`   - 数据库集合 ${name}: ${collection.error}`);
    });
  
  Object.entries(verifyResults.cloudFunctions.functions)
    .filter(([_, f]) => f.status === 'failed')
    .forEach(([name, func]) => {
      console.log(`   - 云函数 ${name}: ${func.error}`);
    });
  
  // 性能指标
  if (verifyResults.performance.metrics && verifyResults.performance.metrics.length > 0) {
    console.log('\n📈 性能指标:');
    verifyResults.performance.metrics.forEach(metric => {
      const icon = metric.status === 'good' ? '✅' : metric.status === 'slow' ? '⚠️' : '❌';
      console.log(`   ${icon} ${metric.name}: ${metric.time}ms`);
    });
  }
  
  // 建议操作
  console.log('\n💡 建议操作:');
  
  if (successRate < 80) {
    console.log('   🚨 整体成功率偏低，建议检查部署配置');
  }
  
  if (verifyResults.database.status !== 'success') {
    console.log('   📊 初始化缺失的数据库集合');
    console.log('       运行: require("./createAllCollections.js")');
  }
  
  if (verifyResults.cloudFunctions.status !== 'success') {
    console.log('   ⚡ 重新部署失败的云函数');
  }
  
  if (verifyResults.payment.status !== 'success') {
    console.log('   💰 配置支付服务参数');
    console.log('       运行: require("./setupPaymentConfig.js")');
  }
  
  if (verifyResults.performance.status === 'partial') {
    console.log('   🚀 优化服务性能');
    console.log('       - 检查数据库索引');
    console.log('       - 优化云函数代码');
    console.log('       - 调整资源配置');
  }
  
  // 最终建议
  if (successRate >= 90) {
    console.log('\n🎉 验证结果良好！');
    console.log('   💡 建议: 可以开始正常使用应用功能');
  } else if (successRate >= 70) {
    console.log('\n⚠️ 验证结果一般，存在一些问题');
    console.log('   💡 建议: 按上述建议修复后重新验证');
  } else {
    console.log('\n🚨 验证结果较差，存在较多问题');
    console.log('   💡 建议: 优先修复关键问题，必要时重新部署');
  }
  
  console.log('\n' + '='.repeat(70));
}

/**
 * 7. 主执行函数
 */
async function executeVerification() {
  try {
    await verifyEnvironment();
    await verifyDatabase();
    await verifyCloudFunctions();
    await verifyPaymentServices();
    await verifyPerformance();
    generateVerifyReport();
    
  } catch (error) {
    console.error('🚨 验证过程中发生错误:', error);
  }
}

// 导出函数
module.exports = {
  executeVerification,
  verifyEnvironment,
  verifyDatabase,
  verifyCloudFunctions,
  verifyPaymentServices,
  verifyPerformance,
  verifyResults
};

// 立即执行验证
executeVerification();

console.log('\n💡 验证说明:');
console.log('1. 在微信开发者工具控制台中运行此脚本');
console.log('2. 查看验证结果和建议操作');
console.log('3. 根据建议修复问题');
console.log('4. 重新运行验证直到所有检查通过');
console.log('5. 验证通过后即可正常使用应用');