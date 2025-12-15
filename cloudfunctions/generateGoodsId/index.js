// generateGoodsId.js - Cloud function to generate unique goods ID
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

exports.main = async (event, context) => {
  try {
    // Get current date in YYYYMMDD format
    const now = new Date();
    const dateStr = now.getFullYear() + 
                   String(now.getMonth() + 1).padStart(2, '0') + 
                   String(now.getDate()).padStart(2, '0');
    
    // Goods ID prefix for USB drives
    const prefix = 'U' + dateStr;
    
    let count = 0;
    
    try {
      // Query goods count for today
      const countResult = await db.collection('goods')
        .where({
          goodsId: db.RegExp({
            regexp: `^${prefix}`,
            options: 'i'
          })
        })
        .count();
      count = countResult.total;
    } catch (dbError) {
      // 特殊处理：集合不存在错误
      if (dbError.errCode === -502005 || dbError.errMsg.includes('collection not exists')) {
        console.log('集合不存在，初始化计数为0');
        count = 0; // 集合不存在时，计数为0
      } else {
        throw dbError; // 其他错误继续抛出
      }
    }
    
    // Generate sequence number (3 digits)
    const sequence = String(count + 1).padStart(3, '0');
    const goodsId = prefix + sequence;
    
    return {
      success: true,
      goodsId: goodsId
    };
  } catch (error) {
    console.error('Generate goods ID error:', error);
    return {
      success: false,
      error: error.message
    };
  }
};