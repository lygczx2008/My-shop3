const cloud = require('./node_modules/wx-server-sdk');

// 初始化云开发
cloud.init({
  env: 'cloud1-5gx7973w470e3dad'
});

async function testGoodsQuery() {
  try {
    console.log('开始测试商品查询功能...');
    
    // 测试您的代码逻辑
    const db = cloud.database();
    
    // 检查 products 集合
    try {
      console.log('检查 products 集合...');
      const productsResult = await db.collection('products').limit(1).get();
      console.log('✅ products 集合存在，数据量:', productsResult.data.length);
      
      if (productsResult.data.length > 0) {
        console.log('products 集合示例数据:', productsResult.data[0]);
      }
    } catch (productsError) {
      console.log('❌ products 集合不存在:', productsError.message);
      
      // 检查 goods 集合
      try {
        console.log('检查 goods 集合...');
        const goodsResult = await db.collection('goods').limit(1).get();
        console.log('✅ goods 集合存在，数据量:', goodsResult.data.length);
        
        if (goodsResult.data.length > 0) {
          console.log('goods 集合示例数据:', goodsResult.data[0]);
        }
      } catch (goodsError) {
        console.log('❌ goods 集合也不存在:', goodsError.message);
        console.log('建议创建一个商品集合并添加测试数据');
      }
    }
    
    // 测试完整的云函数逻辑
    console.log('\n测试云函数逻辑...');
    const result = await cloud.callFunction({
      name: 'testGoodsQuery',
      data: { action: 'getGoodsList' }
    }).then(res => {
      console.log('查询成功:', res.result);
      return res;
    });
    
    console.log('云函数调用结果:', JSON.stringify(result.result, null, 2));
    
  } catch (error) {
    console.error('测试过程中发生错误:', error);
  }
}

// 运行测试
testGoodsQuery().then(() => {
  console.log('\n测试完成');
  process.exit(0);
}).catch(error => {
  console.error('测试失败:', error);
  process.exit(1);
});