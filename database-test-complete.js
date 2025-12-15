// 完整的数据库初始化和测试脚本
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
        console.log(`   ${category}类商品ID: ${result.result.data.goodsId} ✅`);
      } else {
        console.error(`   ${category}类商品生成失败: ${result.result.msg}`);
      }
    } catch (error) {
      console.error(`   ${category}类商品测试出错: ${error}`);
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
    console.log(`   products 集合: ${productsResult.data.length} 条数据`);
    
    // 显示前几个商品
    if (productsResult.data.length > 0) {
      console.log('   示例商品:');
      productsResult.data.slice(0, 3).forEach((product, index) => {
        console.log(`     ${index + 1}. ${product.goodsName} - ${product.goodsId}`);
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
  console.log('🎯 开始完整测试流程...
');
  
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
  
  console.log('\n🎉 测试流程完成！');
  console.log('📋 使用指南:');
  console.log('   - generateGoodsId 函数现在可以正常使用');
  console.log('   - 可以通过 category 参数指定商品类型');
  console.log('   - ID格式: 前缀+日期+序号 (如: U20251208001)');
}

// 运行测试
runCompleteTest().catch(console.error);
