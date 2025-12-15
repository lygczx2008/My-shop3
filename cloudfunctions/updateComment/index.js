// 更新评论云函数
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

/**
 * 更新评论评分
 * @param {string} commentId - 评论ID
 * @param {number} score - 新评分（1-5）
 */
exports.main = async (event, context) => {
  const { commentId, score } = event;
  
  console.log('更新评论参数:', { commentId, score });
  
  // 参数验证
  if (!commentId) {
    return {
      code: 'PARAM_ERROR',
      message: '评论ID不能为空'
    };
  }
  
  if (!score || score < 1 || score > 5) {
    return {
      code: 'PARAM_ERROR',
      message: '评分必须在1-5之间'
    };
  }
  
  try {
    // 更新评论数据
    const result = await db.collection('comments').doc(commentId).update({
      data: {
        score: score,
        rating: score, // 兼容旧字段
        updateTime: db.serverDate()
      }
    });
    
    console.log('更新结果:', result);
    
    if (result.stats.updated === 0) {
      return {
        code: 'NOT_FOUND',
        message: '评论不存在'
      };
    }
    
    return {
      code: 'SUCCESS',
      message: '更新成功',
      data: {
        commentId: commentId,
        score: score,
        updateTime: new Date().toISOString()
      }
    };
    
  } catch (error) {
    console.error('更新评论失败:', error);
    
    return {
      code: 'DATABASE_ERROR',
      message: '数据库更新失败',
      error: error.message
    };
  }
};