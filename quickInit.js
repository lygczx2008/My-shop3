/**
 * 快速数据库初始化脚本
 * 在微信开发者工具控制台中运行此脚本来创建必要的数据库集合
 */

// 在控制台中复制粘贴并运行以下代码：
console.log('🚀 开始快速数据库初始化...');

// 1. 确保云开发已初始化
wx.cloud.init({
  env: 'cloud1-5gx7973w470e3dad'
});

// 2. 创建必要的集合
const collections = [
  '_connection_test',
  'users', 
  'products',
  'orders',
  'cart',
  'addresses',
  'paymentLogs',
  'paymentErrors',
  'banners',
  'reviews'
];

async function createCollections() {
  for (const collectionName of collections) {
    try {
      console.log(`📊 创建集合: ${collectionName}`);
      await wx.cloud.database().collection(collectionName).add({
        data: {
          _init: true,
          collectionName: collectionName,
          createTime: new Date(),
          env: 'cloud1-5gx7973w470e3dad'
        }
      });
      console.log(`✅ ${collectionName} 创建成功`);
    } catch (error) {
      if (error.errCode === -502005) {
        console.log(`⚠️ ${collectionName} 已存在或创建失败`);
      } else {
        console.error(`❌ ${collectionName} 创建失败:`, error.message);
      }
    }
  }
  
  console.log('🎉 数据库初始化完成！');
  
  // 测试连接
  try {
    await wx.cloud.database().collection('_connection_test').limit(1).get();
    console.log('✅ 数据库连接测试成功');
  } catch (error) {
    console.error('❌ 数据库连接测试失败:', error);
  }
}

// 执行初始化
createCollections();

// 使用说明：
// 1. 在微信开发者工具控制台中粘贴此文件的全部内容
// 2. 按回车执行
// 3. 等待所有集合创建完成
// 4. 重新测试应用功能