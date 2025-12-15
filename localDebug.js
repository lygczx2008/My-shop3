/**
 * 云开发环境本地调试脚本
 * 用于验证云服务连接、函数调用及数据交互功能
 */

console.log('🔧 开始云开发环境本地调试...\n');

// 初始化云开发
wx.cloud.init({
  env: 'cloud1-5gx7973w470e3dad',
  traceUser: true
});

// 测试结果汇总
const testResults = {
  database: { status: 'pending', message: '' },
  cloudFunctions: {},
  collections: {},
  environment: {}
};

/**
 * 1. 测试云开发基础连接
 */
async function testCloudConnection() {
  console.log('📡 测试云开发基础连接...');
  
  try {
    // 测试云开发环境
    const envInfo = await wx.cloud.getWXContext();
    console.log('✅ 云开发环境连接成功');
    console.log(`   环境ID: cloud1-5gx7973w470e3dad`);
    console.log(`   小程序AppID: ${envInfo.APPID || 'wx12e27e182728a1e6'}`);
    
    testResults.environment = {
      status: 'success',
      message: '云开发环境连接正常',
      appId: envInfo.APPID || 'wx12e27e182728a1e6'
    };
    
  } catch (error) {
    console.error('❌ 云开发连接失败:', error.message);
    testResults.environment = {
      status: 'failed',
      message: error.message
    };
  }
}

/**
 * 2. 测试数据库连接
 */
async function testDatabaseConnection() {
  console.log('\n📊 测试数据库连接...');
  
  try {
    const db = wx.cloud.database();
    
    // 测试基础连接
    await db.collection('_connection_test').limit(1).get();
    console.log('✅ 数据库连接成功');
    
    testResults.database = {
      status: 'success',
      message: '数据库连接正常'
    };
    
    // 测试各集合
    const collections = [
      'products', 'users', 'orders', 'cart', 
      'addresses', 'paymentLogs', 'paymentErrors',
      'banners', 'reviews'
    ];
    
    console.log('\n📋 检查数据库集合...');
    for (const collectionName of collections) {
      try {
        const countResult = await db.collection(collectionName).count();
        console.log(`   ✅ ${collectionName}: ${countResult.total} 条记录`);
        
        testResults.collections[collectionName] = {
          status: 'success',
          count: countResult.total
        };
      } catch (error) {
        console.log(`   ❌ ${collectionName}: ${error.message}`);
        
        testResults.collections[collectionName] = {
          status: 'failed',
          message: error.message
        };
      }
    }
    
  } catch (error) {
    console.error('❌ 数据库连接失败:', error.message);
    testResults.database = {
      status: 'failed',
      message: error.message
    };
  }
}

/**
 * 3. 测试云函数调用
 */
async function testCloudFunctions() {
  console.log('\n⚡ 测试云函数调用...');
  
  const functions = [
    'testConnection',
    'initDatabase',
    'goodsManager',
    'orderManager',
    'wechatPayment',
    'alipayPayment',
    'createOrder'
  ];
  
  for (const funcName of functions) {
    try {
      console.log(`   🔄 测试 ${funcName}...`);
      
      const result = await wx.cloud.callFunction({
        name: funcName,
        data: {
          action: 'test',
          timestamp: Date.now()
        }
      });
      
      console.log(`   ✅ ${funcName}: 调用成功`);
      
      testResults.cloudFunctions[funcName] = {
        status: 'success',
        response: result.result
      };
      
    } catch (error) {
      console.log(`   ❌ ${funcName}: ${error.message}`);
      
      testResults.cloudFunctions[funcName] = {
        status: 'failed',
        message: error.message
      };
    }
  }
}

/**
 * 4. 测试支付配置
 */
async function testPaymentConfig() {
  console.log('\n💰 测试支付配置...');
  
  try {
    // 测试微信支付配置
    const wechatResult = await wx.cloud.callFunction({
      name: 'wechatPayment',
      data: {
        action: 'checkConfig'
      }
    });
    
    console.log('✅ 微信支付配置检查完成');
    testResults.cloudFunctions.wechatPayment.config = wechatResult.result;
    
  } catch (error) {
    console.log('⚠️ 微信支付配置检查失败:', error.message);
  }
  
  try {
    // 测试支付宝配置
    const alipayResult = await wx.cloud.callFunction({
      name: 'alipayPayment', 
      data: {
        action: 'checkConfig'
      }
    });
    
    console.log('✅ 支付宝配置检查完成');
    testResults.cloudFunctions.alipayPayment.config = alipayResult.result;
    
  } catch (error) {
    console.log('⚠️ 支付宝配置检查失败:', error.message);
  }
}

/**
 * 5. 生成测试报告
 */
function generateTestReport() {
  console.log('\n' + '='.repeat(60));
  console.log('📋 本地调试测试报告');
  console.log('='.repeat(60));
  
  // 环境测试结果
  console.log('\n📡 云开发环境:');
  if (testResults.environment.status === 'success') {
    console.log('   ✅ 连接正常');
    console.log(`   📱 AppID: ${testResults.environment.appId}`);
  } else {
    console.log(`   ❌ ${testResults.environment.message}`);
  }
  
  // 数据库测试结果
  console.log('\n📊 数据库连接:');
  if (testResults.database.status === 'success') {
    console.log('   ✅ 连接正常');
    
    const successCollections = Object.values(testResults.collections).filter(c => c.status === 'success').length;
    const totalCollections = Object.keys(testResults.collections).length;
    console.log(`   📈 集合状态: ${successCollections}/${totalCollections} 正常`);
    
    // 显示失败的集合
    const failedCollections = Object.entries(testResults.collections)
      .filter(([_, c]) => c.status === 'failed');
    
    if (failedCollections.length > 0) {
      console.log('   ⚠️ 需要创建的集合:');
      failedCollections.forEach(([name, _]) => {
        console.log(`      - ${name}`);
      });
    }
  } else {
    console.log(`   ❌ ${testResults.database.message}`);
  }
  
  // 云函数测试结果
  console.log('\n⚡ 云函数测试:');
  const successFunctions = Object.values(testResults.cloudFunctions).filter(f => f.status === 'success').length;
  const totalFunctions = Object.keys(testResults.cloudFunctions).length;
  console.log(`   📈 状态: ${successFunctions}/${totalFunctions} 正常`);
  
  Object.entries(testResults.cloudFunctions).forEach(([name, result]) => {
    if (result.status === 'success') {
      console.log(`   ✅ ${name}`);
    } else {
      console.log(`   ❌ ${name}: ${result.message}`);
    }
  });
  
  // 总体建议
  console.log('\n💡 建议操作:');
  if (testResults.environment.status === 'failed') {
    console.log('   1. 检查云开发环境ID配置');
  }
  
  if (testResults.database.status === 'failed') {
    console.log('   2. 检查数据库权限配置');
    console.log('   3. 运行数据库初始化脚本');
  }
  
  const failedFunctions = Object.entries(testResults.cloudFunctions)
    .filter(([_, f]) => f.status === 'failed');
  
  if (failedFunctions.length > 0) {
    console.log('   4. 部署以下云函数:');
    failedFunctions.forEach(([name, _]) => {
      console.log(`      - ${name}`);
    });
  }
  
  console.log('\n🎯 下一步操作:');
  console.log('   1. 根据上述建议修复问题');
  console.log('   2. 重新运行此调试脚本验证');
  console.log('   3. 确认所有测试通过后进行部署');
  
  console.log('\n' + '='.repeat(60));
}

/**
 * 6. 主执行函数
 */
async function runLocalDebug() {
  try {
    await testCloudConnection();
    await testDatabaseConnection(); 
    await testCloudFunctions();
    await testPaymentConfig();
    generateTestReport();
    
  } catch (error) {
    console.error('🚨 调试过程中发生错误:', error);
  }
}

// 立即执行
runLocalDebug();

// 导出函数供外部调用
module.exports = {
  runLocalDebug,
  testCloudConnection,
  testDatabaseConnection,
  testCloudFunctions,
  testPaymentConfig,
  testResults
};

console.log('\n💡 使用提示:');
console.log('1. 在微信开发者工具控制台中运行此脚本');
console.log('2. 查看测试结果并根据建议进行修复');
console.log('3. 所有测试通过后可以进行部署');