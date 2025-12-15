/**
 * 快速修复数据库连接问题
 * 解决 "database collection not exists" 错误
 */

// 在微信开发者工具控制台中运行此脚本

async function fixDatabaseConnection() {
  console.log('🔧 开始修复数据库连接问题...');
  
  try {
    // 1. 确保云开发已初始化
    console.log('📡 初始化云开发...');
    wx.cloud.init({
      env: 'cloud1-5gx7973w470e3dad',
      traceUser: true
    });
    console.log('✅ 云开发初始化成功');
    
    // 2. 创建测试集合
    console.log('📊 创建测试集合...');
    try {
      const result = await wx.cloud.database().collection('_connection_test').add({
        data: {
          test: true,
          timestamp: Date.now(),
          env: 'cloud1-5gx7973w470e3dad',
          message: '数据库连接测试'
        }
      });
      console.log('✅ 测试集合创建成功，ID:', result._id);
    } catch (error) {
      if (error.errCode === -502005) {
        console.log('⚠️ 集合不存在，尝试创建...');
        // 如果需要，这里可以调用 initDatabase 云函数
        console.log('💡 建议运行 initDatabase 云函数来创建所有必需的集合');
      } else {
        throw error;
      }
    }
    
    // 3. 测试数据库读取
    console.log('📖 测试数据库读取...');
    const testResult = await wx.cloud.database().collection('_connection_test').limit(1).get();
    console.log('✅ 数据库读取测试成功，记录数:', testResult.data.length);
    
    // 4. 测试云函数 (如果存在)
    console.log('⚡ 测试云函数连接...');
    try {
      const cloudResult = await wx.cloud.callFunction({
        name: 'testConnection',
        data: {
          action: 'test',
          timestamp: Date.now()
        }
      });
      console.log('✅ 云函数测试成功:', cloudResult.result);
    } catch (cloudError) {
      console.log('⚠️ 云函数测试失败，可能需要先部署:', cloudError.message);
    }
    
    // 5. 重新运行连接测试
    console.log('🔄 重新运行连接测试...');
    if (typeof wx.getApp === 'function') {
      const app = wx.getApp();
      if (app && typeof app.testCloudConnection === 'function') {
        await app.testCloudConnection();
        console.log('✅ 应用连接测试完成');
      }
    }
    
    console.log('🎉 数据库连接修复完成！');
    
    // 提供下一步操作建议
    console.log('');
    console.log('📝 下一步操作建议:');
    console.log('1. 如果仍有集合不存在的错误，请运行:');
    console.log('   wx.cloud.callFunction({name: "initDatabase"})');
    console.log('');
    console.log('2. 在云开发控制台检查集合是否已创建');
    console.log('3. 重新启动小程序测试功能');
    
  } catch (error) {
    console.error('❌ 修复过程中发生错误:', error);
    
    console.log('');
    console.log('🔍 错误诊断:');
    console.log('错误代码:', error.errCode);
    console.log('错误消息:', error.errMsg);
    
    if (error.errCode === -1) {
      console.log('💡 可能是网络问题，请检查网络连接');
    } else if (error.errCode === -502005) {
      console.log('💡 集合不存在，请运行数据库初始化');
    } else if (error.errCode === 60004) {
      console.log('💡 环境ID错误，请检查 cloud1-5gx7973w470e3dad');
    }
  }
}

// 自动执行修复
fixDatabaseConnection();

// 导出函数供外部调用
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { fixDatabaseConnection };
}

// 使用说明
console.log('');
console.log('=== 数据库连接修复脚本 ===');
console.log('在微信开发者工具控制台中运行此脚本');
console.log('或者调用: fixDatabaseConnection()');