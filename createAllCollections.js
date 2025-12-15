/**
 * 创建所有必需的数据库集合
 * 在微信开发者工具控制台中运行此脚本
 */

console.log('🚀 开始创建所有必需的数据库集合...');

// 确保云开发已初始化
wx.cloud.init({
  env: 'cloud1-5gx7973w470e3dad'
});

// 所有必需的集合
const collections = [
  {
    name: 'products',
    description: '商品信息',
    sampleData: {
      productId: 'sample_001',
      name: '示例商品',
      price: 99.00,
      stock: 100,
      category: '电子产品',
      createTime: new Date(),
      isOnSale: true
    }
  },
  {
    name: 'users',
    description: '用户信息',
    sampleData: {
      openid: 'sample_openid',
      nickname: '示例用户',
      createTime: new Date()
    }
  },
  {
    name: 'orders',
    description: '订单信息',
    sampleData: {
      orderId: 'order_001',
      userId: 'sample_user',
      status: 'pending',
      totalAmount: 99.00,
      createTime: new Date()
    }
  },
  {
    name: 'cart',
    description: '购物车',
    sampleData: {
      userId: 'sample_user',
      productId: 'sample_001',
      quantity: 1,
      createTime: new Date()
    }
  },
  {
    name: 'addresses',
    description: '收货地址',
    sampleData: {
      userId: 'sample_user',
      name: '张三',
      phone: '13800138000',
      address: '示例地址',
      isDefault: true,
      createTime: new Date()
    }
  },
  {
    name: 'paymentLogs',
    description: '支付日志',
    sampleData: {
      orderId: 'order_001',
      userId: 'sample_user',
      paymentMethod: 'wechat',
      amount: 99.00,
      status: 'success',
      createTime: new Date()
    }
  },
  {
    name: 'paymentErrors',
    description: '支付错误记录',
    sampleData: {
      orderId: 'order_001',
      errorType: 'payment_failed',
      errorMessage: '示例错误',
      createTime: new Date()
    }
  },
  {
    name: 'banners',
    description: '轮播图',
    sampleData: {
      title: '示例轮播图',
      imageUrl: 'https://example.com/banner.jpg',
      link: '/pages/index/index',
      position: 1,
      status: 'active',
      createTime: new Date()
    }
  },
  {
    name: 'reviews',
    description: '商品评价',
    sampleData: {
      productId: 'sample_001',
      userId: 'sample_user',
      rating: 5,
      content: '示例评价',
      createTime: new Date()
    }
  },
  {
    name: '_connection_test',
    description: '连接测试',
    sampleData: {
      test: true,
      timestamp: Date.now(),
      env: 'cloud1-5gx7973w470e3dad'
    }
  }
];

async function createAllCollections() {
  console.log(`📊 准备创建 ${collections.length} 个集合...\n`);
  
  let successCount = 0;
  let errorCount = 0;
  
  for (const collection of collections) {
    try {
      console.log(`📝 创建集合: ${collection.name}`);
      
      // 检查集合是否已存在
      const countResult = await wx.cloud.database().collection(collection.name).count();
      
      if (countResult.total > 0) {
        console.log(`✅ ${collection.name} - 已存在 (${countResult.total} 条记录)`);
        successCount++;
        continue;
      }
      
      // 创建示例数据来初始化集合
      await wx.cloud.database().collection(collection.name).add({
        data: {
          ...collection.sampleData,
          _init: true,
          _collectionName: collection.name,
          _description: collection.description,
          _createTime: new Date()
        }
      });
      
      console.log(`✅ ${collection.name} - 创建成功`);
      successCount++;
      
    } catch (error) {
      console.error(`❌ ${collection.name} - 创建失败:`, error.message);
      errorCount++;
    }
  }
  
  console.log('\n' + '='.repeat(50));
  console.log('📊 集合创建结果汇总:');
  console.log(`✅ 成功: ${successCount} 个`);
  console.log(`❌ 失败: ${errorCount} 个`);
  console.log(`📈 总计: ${collections.length} 个`);
  
  if (successCount === collections.length) {
    console.log('🎉 所有集合创建完成！现在可以正常使用应用了。');
  } else {
    console.log('⚠️ 部分集合创建失败，请检查错误信息。');
  }
  
  // 测试连接
  console.log('\n🔍 测试数据库连接...');
  try {
    await wx.cloud.database().collection('_connection_test').limit(1).get();
    console.log('✅ 数据库连接测试成功！');
  } catch (error) {
    console.error('❌ 数据库连接测试失败:', error.message);
  }
  
  console.log('\n💡 提示:');
  console.log('1. 如果仍有集合不存在错误，请检查云开发控制台');
  console.log('2. 可以手动在控制台创建缺失的集合');
  console.log('3. 重新启动小程序测试功能');
}

// 立即执行
createAllCollections();

// 导出供外部调用
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { createAllCollections };
}

console.log('\n⚡ 使用方法:');
console.log('1. 复制此脚本到微信开发者工具控制台');
console.log('2. 按回车执行');
console.log('3. 等待所有集合创建完成');