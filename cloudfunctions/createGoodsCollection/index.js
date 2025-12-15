// createGoodsCollection.js - Cloud function to create goods collection if it doesn't exist
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

exports.main = async (event, context) => {
  try {
    console.log('Attempting to create goods collection...');
    
    // 创建商品集合（如果不存在）
    await db.createCollection('goods');
    
    console.log('Goods collection created successfully');
    
    return {
      success: true,
      message: '商品集合创建成功'
    };
  } catch (error) {
    console.error('Create goods collection error:', error);
    
    // 如果集合已存在，也返回成功
    if (error.errCode === -502001 || error.errMsg.includes('collection already exists')) {
      console.log('Goods collection already exists');
      return {
        success: true,
        message: '商品集合已存在'
      };
    }
    
    return {
      success: false,
      error: error.message
    };
  }
};