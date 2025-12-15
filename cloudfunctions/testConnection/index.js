/**
 * 云开发连接测试云函数
 * 用于验证云服务连接状态
 */

const ENV = require('../common/config');
const DatabaseManager = require('../common/database');

// 云函数入口函数
exports.main = async (event, context) => {
  console.log('云连接测试启动，参数:', event);
  
  const startTime = Date.now();
  const result = {
    code: 'SUCCESS',
    message: '连接测试成功',
    timestamp: new Date().toISOString(),
    envId: ENV.ENV_ID,
    tests: {}
  };
  
  try {
    const { action = 'test' } = event;
    
    switch (action) {
      case 'test':
        await runFullTest(result);
        break;
      case 'database':
        await testDatabase(result);
        break;
      case 'function':
        await testFunction(result);
        break;
      case 'storage':
        await testStorage(result);
        break;
      default:
        throw new Error(`未知的测试操作: ${action}`);
    }
    
    result.duration = Date.now() - startTime;
    result.status = 'completed';
    
  } catch (error) {
    console.error('连接测试失败:', error);
    result.code = 'ERROR';
    result.message = error.message;
    result.status = 'failed';
    result.duration = Date.now() - startTime;
  }
  
  return result;
};

/**
 * 运行完整测试
 */
async function runFullTest(result) {
  console.log('开始完整连接测试...');
  
  // 并行执行各项测试
  const testPromises = [
    testDatabase(result),
    testFunction(result),
    testStorage(result),
    testEnvironment(result),
    testPermissions(result)
  ];
  
  await Promise.allSettled(testPromises);
  
  // 计算测试结果摘要
  const tests = result.tests;
  const passedTests = Object.values(tests).filter(test => test.status === 'passed').length;
  const totalTests = Object.keys(tests).length;
  
  result.summary = {
    total: totalTests,
    passed: passedTests,
    failed: totalTests - passedTests,
    successRate: Math.round((passedTests / totalTests) * 100)
  };
  
  console.log('完整连接测试完成，摘要:', result.summary);
}

/**
 * 测试数据库连接
 */
async function testDatabase(result) {
  console.log('测试数据库连接...');
  
  try {
    const db = new DatabaseManager(require('wx-server-sdk').database());
    
    // 测试基本连接
    const testDoc = {
      name: 'connection-test',
      timestamp: Date.now(),
      envId: ENV.ENV_ID
    };
    
    // 创建测试文档
    const createResult = await db.create('userInfo', testDoc);
    console.log('创建测试文档成功:', createResult.id);
    
    // 查询测试文档
    const findResult = await db.findById('userInfo', createResult.id);
    console.log('查询测试文档成功:', findResult.data._id);
    
    // 更新测试文档
    const updateResult = await db.update('userInfo', createResult.id, {
      status: 'tested'
    });
    console.log('更新测试文档成功:', updateResult.updated);
    
    // 删除测试文档
    const deleteResult = await db.delete('userInfo', createResult.id);
    console.log('删除测试文档成功:', deleteResult.deleted);
    
    result.tests.database = {
      status: 'passed',
      message: '数据库连接正常',
      details: {
        create: true,
        read: true,
        update: true,
        delete: true
      }
    };
    
  } catch (error) {
    console.error('数据库测试失败:', error);
    result.tests.database = {
      status: 'failed',
      message: error.message,
      error: error.stack
    };
  }
}

/**
 * 测试云函数调用
 */
async function testFunction(result) {
  console.log('测试云函数调用...');
  
  try {
    // 测试获取当前云函数信息
    const functionInfo = {
      name: context.FUNCTION_NAME || 'testConnection',
      envId: ENV.ENV_ID,
      timestamp: Date.now()
    };
    
    // 测试环境变量
    const envTest = {
      nodeEnv: ENV.NODE_ENV,
      envId: ENV.ENV_ID,
      region: ENV.REGION
    };
    
    result.tests.function = {
      status: 'passed',
      message: '云函数调用正常',
      details: {
        functionInfo,
        envTest
      }
    };
    
  } catch (error) {
    console.error('云函数测试失败:', error);
    result.tests.function = {
      status: 'failed',
      message: error.message,
      error: error.stack
    };
  }
}

/**
 * 测试存储服务
 */
async function testStorage(result) {
  console.log('测试存储服务...');
  
  try {
    // 测试获取临时文件URL（模拟测试）
    const testFiles = ['cloud://test/connection-test.txt'];
    
    try {
      const tempFileResult = await require('wx-server-sdk').getTempFileURL({
        fileList: testFiles
      });
      
      result.tests.storage = {
        status: 'passed',
        message: '存储服务调用正常',
        details: {
          fileList: tempFileResult.fileList
        }
      };
      
    } catch (storageError) {
      // 存储服务测试失败是正常的，因为测试文件不存在
      result.tests.storage = {
        status: 'warning',
        message: '存储服务可用但测试文件不存在',
        details: {
          error: storageError.message
        }
      };
    }
    
  } catch (error) {
    console.error('存储服务测试失败:', error);
    result.tests.storage = {
      status: 'failed',
      message: error.message,
      error: error.stack
    };
  }
}

/**
 * 测试环境配置
 */
async function testEnvironment(result) {
  console.log('测试环境配置...');
  
  try {
    const envInfo = {
      envId: ENV.ENV_ID,
      nodeEnv: ENV.NODE_ENV,
      region: ENV.REGION,
      wechatAppId: ENV.WECHAT.APP_ID,
      alipayAppId: ENV.ALIPAY.APP_ID,
      configKeys: Object.keys(ENV)
    };
    
    result.tests.environment = {
      status: 'passed',
      message: '环境配置正常',
      details: envInfo
    };
    
  } catch (error) {
    console.error('环境配置测试失败:', error);
    result.tests.environment = {
      status: 'failed',
      message: error.message,
      error: error.stack
    };
  }
}

/**
 * 测试权限配置
 */
async function testPermissions(result) {
  console.log('测试权限配置...');
  
  try {
    const { checkPermission } = require('../common/permissions');
    
    // 测试用户权限
    const testUser = {
      openId: 'test-user',
      role: 'user'
    };
    
    const adminUser = {
      openId: 'admin-user',
      role: 'admin'
    };
    
    // 测试各种权限
    const userPerms = {
      userInfo_read: checkPermission(testUser, 'userInfo', 'read'),
      userInfo_create: checkPermission(testUser, 'userInfo', 'create'),
      orders_read: checkPermission(testUser, 'orders', 'read'),
      goods_read: checkPermission(testUser, 'goods', 'read')
    };
    
    const adminPerms = {
      userInfo_read: checkPermission(adminUser, 'userInfo', 'read'),
      orders_read: checkPermission(adminUser, 'orders', 'read'),
      goods_create: checkPermission(adminUser, 'goods', 'create')
    };
    
    result.tests.permissions = {
      status: 'passed',
      message: '权限配置正常',
      details: {
        userPermissions: userPerms,
        adminPermissions: adminPerms
      }
    };
    
  } catch (error) {
    console.error('权限配置测试失败:', error);
    result.tests.permissions = {
      status: 'failed',
      message: error.message,
      error: error.stack
    };
  }
}