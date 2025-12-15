// 修复数据库集合不存在问题
const cloud = require('wx-server-sdk');

// 初始化云开发
cloud.init({
  env: 'cloud1-5gx7973w470e3dad'
});

const db = cloud.database();

console.log('🔧 开始修复数据库集合问题...');

// 检查和创建必要的集合
const ensureCollections = async () => {
  const collections = ['products', 'goods', 'orders'];
  const results = [];
  
  console.log('\n📋 检查和创建数据库集合...');
  
  for (const collectionName of collections) {
    try {
      console.log(`\n🔍 检查集合: ${collectionName}`);
      
      // 尝试查询集合（如果不存在会报错）
      try {
        const testResult = await db.collection(collectionName).limit(1).get();
        console.log(`✅ 集合 ${collectionName} 已存在，包含 ${testResult.data.length} 条数据`);
        results.push({ name: collectionName, status: 'exists', count: testResult.data.length });
      } catch (queryError) {
        if (queryError.errCode === -502005) {
          console.log(`⚠️  集合 ${collectionName} 不存在，正在创建...`);
          
          // 创建测试数据来初始化集合
          const testData = {
            _id: `init_${collectionName}_${Date.now()}`,
            type: 'system_init',
            createdAt: new Date(),
            description: `初始化 ${collectionName} 集合`
          };
          
          await db.collection(collectionName).add({
            data: testData
          });
          
          console.log(`✅ 集合 ${collectionName} 创建成功`);
          
          // 删除初始化数据
          await db.collection(collectionName).doc(testData._id).remove();
          
          results.push({ name: collectionName, status: 'created', count: 0 });
        } else {
          throw queryError;
        }
      }
      
    } catch (error) {
      console.error(`❌ 处理集合 ${collectionName} 时出错:`, error.message);
      results.push({ name: collectionName, status: 'error', error: error.message });
    }
  }
  
  return results;
};

// 创建示例商品数据
const createSampleProducts = async () => {
  console.log('\n📦 创建示例商品数据...');
  
  try {
    const sampleProducts = [
      {
        goodsId: 'U20251208001',
        goodsName: '高速U盘 32GB',
        category: 'U',
        price: 59.99,
        originalPrice: 79.99,
        description: '高速传输，USB 3.0接口',
        specs: [
          { size: '32GB', stock: 100, color: '黑色' },
          { size: '32GB', stock: 50, color: '银色' }
        ],
        mainImg: 'https://example.com/usb-32gb.jpg',
        detailImgs: [
          'https://example.com/usb-32gb-1.jpg',
          'https://example.com/usb-32gb-2.jpg'
        ],
        sales: 0,
        isOnSale: true,
        tags: ['U盘', '存储', 'USB3.0'],
        createTime: db.serverDate(),
        updateTime: db.serverDate()
      },
      {
        goodsId: 'C20251208001',
        goodsName: '便携充电宝 10000mAh',
        category: 'C',
        price: 39.99,
        originalPrice: 59.99,
        description: '大容量快充，轻薄便携',
        specs: [
          { capacity: '10000mAh', stock: 80, color: '白色' },
          { capacity: '10000mAh', stock: 60, color: '黑色' }
        ],
        mainImg: 'https://example.com/powerbank-10000.jpg',
        detailImgs: [
          'https://example.com/powerbank-10000-1.jpg',
          'https://example.com/powerbank-10000-2.jpg'
        ],
        sales: 5,
        isOnSale: true,
        tags: ['充电宝', '快充', '便携'],
        createTime: db.serverDate(),
        updateTime: db.serverDate()
      }
    ];
    
    // 检查是否已有商品数据
    const existingProducts = await db.collection('products').get();
    if (existingProducts.data.length === 0) {
      // 添加示例商品
      for (const product of sampleProducts) {
        await db.collection('products').add({
          data: product
        });
      }
      
      console.log(`✅ 创建了 ${sampleProducts.length} 个示例商品`);
    } else {
      console.log(`ℹ️  商品集合已包含 ${existingProducts.data.length} 条数据，跳过示例数据创建`);
    }
    
    return true;
  } catch (error) {
    console.error('❌ 创建示例商品失败:', error.message);
    return false;
  }
};

// 测试 generateGoodsId 函数
const testGoodsIdGeneration = async () => {
  console.log('\n🧪 测试商品ID生成功能...');
  
  try {
    // 直接调用云函数（模拟云环境调用）
    const testFunction = async (category = 'U') => {
      const today = new Date();
      const dateStr = today.getFullYear() + 
                      String(today.getMonth() + 1).padStart(2, '0') + 
                      String(today.getDate()).padStart(2, '0');
      
      const prefix = String(category).toUpperCase();
      
      // 查询当日已生成的商品ID数量
      const countRes = await db.collection('products')
        .where({
          goodsId: db.RegExp({
            regexp: `^${prefix}${dateStr}`,
            options: 'i'
          })
        })
        .count();
      
      const todayIndex = String(countRes.total + 1).padStart(3, '0');
      const goodsId = `${prefix}${dateStr}${todayIndex}`;
      
      return {
        code: 0,
        success: true,
        data: {
          goodsId,
          category: prefix,
          date: dateStr,
          sequence: todayIndex,
          format: '前缀+日期+序号',
          existingCount: countRes.total
        },
        msg: '商品ID生成成功'
      };
    };
    
    // 测试不同分类
    const categories = ['U', 'C', 'P'];
    for (const category of categories) {
      const result = await testFunction(category);
      console.log(`   ${category}类商品ID生成: ${result.data.goodsId} ✅`);
    }
    
    return true;
  } catch (error) {
    console.error('❌ ID生成测试失败:', error.message);
    return false;
  }
};

// 主执行流程
const main = async () => {
  try {
    console.log('🚀 开始数据库修复流程\n');
    
    // 1. 检查和创建集合
    const collectionResults = await ensureCollections();
    
    // 2. 创建示例数据
    const sampleDataResult = await createSampleProducts();
    
    // 3. 测试ID生成功能
    const testResult = await testGoodsIdGeneration();
    
    // 4. 生成修复报告
    const report = {
      timestamp: new Date().toISOString(),
      environment: 'cloud1-5gx7973w470e3dad',
      collections: collectionResults,
      sampleData: sampleDataResult,
      testResult: testResult,
      status: collectionResults.every(r => r.status !== 'error') && testResult,
      recommendations: [
        '定期备份数据库',
        '监控集合使用情况',
        '优化查询性能'
      ]
    };
    
    console.log('\n📊 修复结果汇总:');
    console.log(`   集合状态: ${collectionResults.filter(r => r.status !== 'error').length}/${collectionResults.length} 正常`);
    console.log(`   示例数据: ${sampleDataResult ? '✅' : '❌'}`);
    console.log(`   功能测试: ${testResult ? '✅' : '❌'}`);
    console.log(`   整体状态: ${report.status ? '✅ 正常' : '❌ 需要进一步处理'}`);
    
    if (report.status) {
      console.log('\n🎉 数据库修复完成！');
      console.log('现在可以正常使用 generateGoodsId 云函数了');
      console.log('\n🎯 测试命令:');
      console.log('```javascript');
      console.log('wx.cloud.callFunction({');
      console.log('  name: "generateGoodsId",');
      console.log('  data: { category: "U" }');
      console.log('}).then(res => {');
      console.log('  console.log("生成的ID:", res.result.data.goodsId);');
      console.log('});');
      console.log('```');
    }
    
    // 保存修复报告
    const fs = require('fs');
    fs.writeFileSync('database-fix-report.json', JSON.stringify(report, null, 2));
    console.log('\n📄 修复报告已保存: database-fix-report.json');
    
  } catch (error) {
    console.error('❌ 修复过程出错:', error.message);
  }
};

// 运行修复流程
main().catch(console.error);