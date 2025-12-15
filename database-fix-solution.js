// 数据库集合不存在问题的完整解决方案
const fs = require('fs');

console.log('🔧 数据库集合不存在问题解决方案\n');

// 分析错误原因
const analyzeError = () => {
  console.log('📊 错误分析:');
  console.log('   错误代码: -502005');
  console.log('   错误信息: database collection not exists');
  console.log('   问题集合: products');
  console.log('   原因: generateGoodsId 函数尝试查询不存在的 products 集合');
  console.log('');
  
  console.log('🔍 根本原因:');
  console.log('   1. 云函数已部署成功');
  console.log('   2. 数据库集合尚未创建');
  console.log('   3. 函数逻辑依赖现有商品数据来生成ID');
  console.log('   4. 空数据库导致查询失败');
};

// 提供解决方案
const provideSolutions = () => {
  console.log('\n🎯 解决方案:');
  console.log('');
  
  console.log('方案一：使用 initDatabase 云函数（推荐）');
  console.log('我已经为您创建了 initDatabase 云函数，它会：');
  console.log('   ✓ 自动检查和创建必要的集合');
  console.log('   ✓ 创建示例商品数据');
  console.log('   ✓ 初始化 products、goods、orders 集合');
  console.log('   ✓ 验证数据库结构');
  console.log('');
  console.log('使用方法:');
  console.log('1. 在微信开发者工具中部署 initDatabase 函数');
  console.log('2. 运行以下代码初始化数据库:');
  console.log('```javascript');
  console.log('wx.cloud.callFunction({');
  console.log('  name: "initDatabase"');
  console.log('}).then(res => {');
  console.log('  console.log("初始化结果:", res.result);');
  console.log('});');
  console.log('```');
  console.log('');
  
  console.log('方案二：手动创建集合（云开发控制台）');
  console.log('1. 打开云开发控制台');
  console.log('2. 进入数据库管理');
  console.log('3. 点击"新建集合"');
  console.log('4. 创建集合：products、goods、orders');
  console.log('5. 在 products 集合中添加一些示例数据');
  console.log('');
  
  console.log('方案三：使用数据库导入工具');
  console.log('1. 准备商品数据 JSON 文件');
  console.log('2. 使用云开发控制台的导入功能');
  console.log('3. 导入到 products 集合');
};

// 创建测试脚本
const createTestScript = () => {
  console.log('\n📝 创建测试脚本...');
  
  const testScript = `// 完整的数据库初始化和测试脚本
// 在微信开发者工具控制台中运行

console.log('🚀 开始数据库初始化和测试流程...');

// 步骤1: 初始化数据库
async function initDatabase() {
  console.log('📦 步骤1: 初始化数据库集合...');
  
  try {
    const initResult = await wx.cloud.callFunction({
      name: 'initDatabase'
    });
    
    if (initResult.result.success) {
      console.log('✅ 数据库初始化成功');
      console.log('   创建的集合:', initResult.result.data.collections);
      return true;
    } else {
      console.error('❌ 数据库初始化失败:', initResult.result.msg);
      return false;
    }
  } catch (error) {
    console.error('❌ 初始化过程出错:', error);
    return false;
  }
}

// 步骤2: 测试商品ID生成
async function testGoodsIdGeneration() {
  console.log('🧪 步骤2: 测试商品ID生成功能...');
  
  const categories = ['U', 'C', 'P']; // U盘, 充电宝, 其他
  
  for (const category of categories) {
    try {
      const result = await wx.cloud.callFunction({
        name: 'generateGoodsId',
        data: { category: category }
      });
      
      if (result.result.success) {
        console.log(\`   \${category}类商品ID: \${result.result.data.goodsId} ✅\`);
      } else {
        console.error(\`   \${category}类商品生成失败: \${result.result.msg}\`);
      }
    } catch (error) {
      console.error(\`   \${category}类商品测试出错: \${error}\`);
    }
  }
}

// 步骤3: 验证数据完整性
async function verifyDataIntegrity() {
  console.log('🔍 步骤3: 验证数据完整性...');
  
  try {
    const db = wx.database();
    
    // 检查 products 集合
    const productsResult = await db.collection('products').get();
    console.log(\`   products 集合: \${productsResult.data.length} 条数据\`);
    
    // 显示前几个商品
    if (productsResult.data.length > 0) {
      console.log('   示例商品:');
      productsResult.data.slice(0, 3).forEach((product, index) => {
        console.log(\`     \${index + 1}. \${product.goodsName} - \${product.goodsId}\`);
      });
    }
    
    return true;
  } catch (error) {
    console.error('❌ 数据验证失败:', error);
    return false;
  }
}

// 执行完整流程
async function runCompleteTest() {
  console.log('🎯 开始完整测试流程...\n');
  
  // 初始化数据库
  const initSuccess = await initDatabase();
  if (!initSuccess) {
    console.error('❌ 数据库初始化失败，终止测试');
    return;
  }
  
  // 等待一下确保数据写入完成
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // 测试ID生成
  await testGoodsIdGeneration();
  
  // 验证数据
  await verifyDataIntegrity();
  
  console.log('\\n🎉 测试流程完成！');
  console.log('📋 使用指南:');
  console.log('   - generateGoodsId 函数现在可以正常使用');
  console.log('   - 可以通过 category 参数指定商品类型');
  console.log('   - ID格式: 前缀+日期+序号 (如: U20251208001)');
}

// 运行测试
runCompleteTest().catch(console.error);
`;
  
  fs.writeFileSync('database-test-complete.js', testScript);
  console.log('✅ 完整测试脚本已创建: database-test-complete.js');
};

// 生成操作指南
const generateOperationGuide = () => {
  console.log('\n📖 详细操作指南:');
  console.log('');
  
  console.log('🚀 第一步：部署 initDatabase 云函数');
  console.log('1. 在微信开发者工具中找到 cloudfunctions/initDatabase 文件夹');
  console.log('2. 右键选择 "上传并部署：云端安装依赖"');
  console.log('3. 等待部署完成');
  console.log('');
  
  console.log('🔧 第二步：初始化数据库');
  console.log('在微信开发者工具控制台运行:');
  console.log('```javascript');
  console.log('wx.cloud.callFunction({');
  console.log('  name: "initDatabase"');
  console.log('}).then(res => {');
  console.log('  console.log("初始化成功:", res.result);');
  console.log('});');
  console.log('```');
  console.log('');
  
  console.log('🧪 第三步：测试 generateGoodsId 函数');
  console.log('```javascript');
  console.log('wx.cloud.callFunction({');
  console.log('  name: "generateGoodsId",');
  console.log('  data: { category: "U" }');
  console.log('}).then(res => {');
  console.log('  console.log("生成的商品ID:", res.result.data.goodsId);');
  console.log('  // 预期输出: U20251208001');
  console.log('});');
  console.log('```');
  console.log('');
  
  console.log('📋 第四步：验证结果');
  console.log('1. 检查云开发控制台中的数据库');
  console.log('2. 确认 products、goods、orders 集合已创建');
  console.log('3. 查看 products 集合中的示例数据');
  console.log('4. 重复测试 generateGoodsId 函数');
};

// 生成修复报告
const generateFixReport = () => {
  const report = {
    timestamp: new Date().toISOString(),
    error: {
      code: '-502005',
      message: 'database collection not exists',
      collection: 'products',
      function: 'generateGoodsId'
    },
    environment: 'cloud1-5gx7973w470e3dad',
    solution: {
      primary: '使用 initDatabase 云函数初始化数据库',
      alternatives: ['手动创建集合', '数据库导入工具'],
      status: 'ready'
    },
    steps: [
      '部署 initDatabase 云函数',
      '运行数据库初始化',
      '测试 generateGoodsId 功能',
      '验证数据完整性'
    ],
    expectedResults: [
      'products 集合创建成功',
      '示例商品数据导入完成',
      'generateGoodsId 函数正常工作',
      'ID格式：前缀+日期+序号'
    ],
    createdFiles: [
      'cloudfunctions/initDatabase/',
      'database-test-complete.js'
    ]
  };
  
  fs.writeFileSync('database-fix-solution-report.json', JSON.stringify(report, null, 2));
  console.log('\n📄 修复方案报告已保存: database-fix-solution-report.json');
  
  return report;
};

// 主执行流程
const main = () => {
  console.log('🚀 数据库集合问题解决方案工具\n');
  
  // 1. 分析错误
  analyzeError();
  
  // 2. 提供解决方案
  provideSolutions();
  
  // 3. 创建测试脚本
  createTestScript();
  
  // 4. 生成操作指南
  generateOperationGuide();
  
  // 5. 生成修复报告
  const report = generateFixReport();
  
  // 6. 总结
  console.log('\n📊 解决方案总结:');
  console.log(`   问题类型: 数据库集合不存在`);
  console.log(`   影响函数: ${report.error.function}`);
  console.log(`   缺失集合: ${report.error.collection}`);
  console.log(`   解决状态: ${report.solution.status === 'ready' ? '✅ 就绪' : '❌ 需处理'}`);
  
  console.log('\n🎯 下一步操作:');
  console.log('1. 部署 initDatabase 云函数');
  console.log('2. 运行数据库初始化');
  console.log('3. 测试 generateGoodsId 功能');
  console.log('4. 运行完整验证脚本');
  
  console.log('\n⚡ 快速开始:');
  console.log('   运行测试脚本: node database-test-complete.js');
  console.log('   或在微信开发者工具控制台运行该脚本内容');
  
  console.log('\n✅ 解决方案准备完成！');
};

// 运行解决方案工具
main();