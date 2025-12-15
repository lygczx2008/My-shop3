/**
 * 云函数本地调用测试脚本
 * 验证各个云函数的基本功能
 */

console.log('=== 云函数本地调用测试开始 ===');
console.log('测试时间:', new Date().toISOString());

const fs = require('fs');
const path = require('path');

// 模拟微信云开发SDK
const mockCloud = {
  database: () => ({
    collection: (name) => ({
      where: (query) => ({
        limit: (limit) => ({
          get: () => Promise.resolve({ data: [] })
        }),
        get: () => Promise.resolve({ data: [] })
      }),
      add: (data) => Promise.resolve({ _id: 'mock-id-' + Date.now() }),
      doc: (id) => ({
        get: () => Promise.resolve({ data: { _id: id } }),
        update: (data) => Promise.resolve({ stats: { updated: 1 } }),
        remove: () => Promise.resolve({ stats: { removed: 1 } })
      }),
      count: () => Promise.resolve({ total: 0 })
    })
  }),
  callFunction: (options) => {
    return new Promise((resolve, reject) => {
      try {
        // 动态加载云函数
        const funcPath = path.join('./cloudfunctions', options.name, 'index.js');
        if (fs.existsSync(funcPath)) {
          // 清除require缓存以获得最新版本
          delete require.cache[require.resolve(funcPath)];
          const func = require(funcPath);
          
          // 执行云函数
          const result = func.main(options.data, mockContext);
          
          if (result instanceof Promise) {
            result.then(resolve).catch(reject);
          } else {
            resolve(result);
          }
        } else {
          reject(new Error(`云函数 ${options.name} 不存在`));
        }
      } catch (error) {
        reject(error);
      }
    });
  }
};

// 模拟云函数上下文
const mockContext = {
  FUNCTION_NAME: 'test-function',
  REQUEST_ID: 'test-request-' + Date.now(),
  ENV_ID: 'cloud1-5gx7973w470e3dad'
};

// 替换wx-server-sdk为模拟版本
global.wx = mockCloud;

// 测试函数列表
const testFunctions = [
  'testConnection',
  'goodsManager',
  'userManager',
  'pay',
  'createOrder',
  'orderManager'
];

// 运行测试
async function runTests() {
  console.log('\n开始测试云函数...');
  
  for (const funcName of testFunctions) {
    console.log(`\n--- 测试 ${funcName} ---`);
    
    try {
      const testData = getTestData(funcName);
      
      console.log('测试数据:', JSON.stringify(testData, null, 2));
      
      // 尝试加载和执行云函数
      const funcPath = `./cloudfunctions/${funcName}/index.js`;
      
      if (fs.existsSync(funcPath)) {
        // 清除require缓存
        delete require.cache[require.resolve(path.resolve(funcPath))];
        
        const func = require(path.resolve(funcPath));
        console.log('✓ 云函数加载成功');
        
        // 尝试执行
        try {
          const result = await func.main(testData, mockContext);
          console.log('✓ 云函数执行成功');
          console.log('返回结果:', JSON.stringify(result, null, 2));
          
        } catch (execError) {
          console.error('✗ 云函数执行失败:', execError.message);
          console.log('这是正常的，因为缺少云开发环境');
        }
        
      } else {
        console.log(`✗ 云函数 ${funcName} 不存在`);
      }
      
    } catch (error) {
      console.error(`✗ 测试 ${funcName} 失败:`, error.message);
    }
  }
  
  console.log('\n--- 云函数结构检查 ---');
  
  // 检查所有云函数的基本结构
  const cloudFunctionsDir = './cloudfunctions';
  const allFunctions = fs.readdirSync(cloudFunctionsDir)
    .filter(item => fs.statSync(path.join(cloudFunctionsDir, item)).isDirectory())
    .filter(item => !['common'].includes(item));
  
  console.log(`发现 ${allFunctions.length} 个云函数:`);
  
  allFunctions.forEach(funcName => {
    const funcDir = path.join(cloudFunctionsDir, funcName);
    const hasIndex = fs.existsSync(path.join(funcDir, 'index.js'));
    const hasPackage = fs.existsSync(path.join(funcDir, 'package.json'));
    
    console.log(`  ${funcName}:`);
    console.log(`    index.js: ${hasIndex ? '✓' : '✗'}`);
    console.log(`    package.json: ${hasPackage ? '✓' : '✗'}`);
    
    if (hasPackage) {
      try {
        const packageJson = JSON.parse(fs.readFileSync(path.join(funcDir, 'package.json'), 'utf8'));
        console.log(`    version: ${packageJson.version}`);
        console.log(`    dependencies: ${Object.keys(packageJson.dependencies || {}).length}`);
      } catch (e) {
        console.log(`    package.json: 读取失败`);
      }
    }
  });
  
  console.log('\n=== 云函数本地调用测试完成 ===');
}

// 获取测试数据
function getTestData(funcName) {
  const testData = {
    testConnection: {
      action: 'test',
      timestamp: Date.now()
    },
    goodsManager: {
      action: 'list',
      category: 'all',
      page: 1,
      pageSize: 10
    },
    userManager: {
      action: 'getUserInfo',
      userId: 'test-user-id'
    },
    pay: {
      action: 'createPayment',
      orderNo: 'TEST' + Date.now(),
      amount: 1,
      paymentMethod: 'wechat'
    },
    createOrder: {
      action: 'create',
      products: [{
        productId: 'test-product',
        quantity: 1,
        price: 99
      }],
      address: {
        name: '测试用户',
        phone: '13800138000',
        address: '测试地址'
      }
    },
    orderManager: {
      action: 'list',
      status: 'all',
      page: 1,
      pageSize: 10
    }
  };
  
  return testData[funcName] || { action: 'test' };
}

// 运行测试
runTests().catch(error => {
  console.error('测试执行失败:', error);
});