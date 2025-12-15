// 评价数据调试工具
const ReviewDebug = {
  // 验证评价数据结构
  validateReviewData: function(reviewData) {
    const requiredFields = ['id', 'productId', 'rating', 'reviewed', 'reviewTime'];
    const missingFields = requiredFields.filter(field => !reviewData.hasOwnProperty(field));
    
    if (missingFields.length > 0) {
      console.error('评价数据缺少必要字段:', missingFields);
      return false;
    }
    
    if (typeof reviewData.rating !== 'number' || reviewData.rating < 0 || reviewData.rating > 5) {
      console.error('评价评分无效:', reviewData.rating);
      return false;
    }
    
    if (reviewData.reviewed !== true && reviewData.reviewed !== false) {
      console.error('评价状态无效:', reviewData.reviewed);
      return false;
    }
    
    return true;
  },
  
  // 检查本地存储数据
  checkStorageData: function() {
    const userReviews = wx.getStorageSync('userReviews') || [];
    const productReviews = wx.getStorageSync('productReviews') || {};
    
    console.log('=== 评价数据调试信息 ===');
    console.log('用户评价数量:', userReviews.length);
    console.log('用户评价数据:', userReviews);
    console.log('商品评价状态:', productReviews);
    
    // 验证每个评价数据
    let validCount = 0;
    userReviews.forEach((review, index) => {
      const isValid = this.validateReviewData(review);
      if (!isValid) {
        console.error(`第${index + 1}个评价数据无效:`, review);
      } else {
        validCount++;
      }
    });
    
    // 检查五星显示逻辑
    userReviews.forEach((review, index) => {
      if (review.reviewed && review.rating > 0) {
        const expectedLitStars = Math.min(5, Math.max(0, review.rating));
        console.log(`评价${index + 1}: 评分=${review.rating}, 应点亮${expectedLitStars}颗星`);
      }
    });
    
    return {
      userReviews,
      productReviews,
      validCount,
      totalCount: userReviews.length
    };
  },
  
  // 强制刷新页面数据
  forceRefresh: function(page) {
    console.log('强制刷新评价数据...');
    if (page && page.onShow) {
      page.onShow();
    } else {
      console.error('无效的页面对象或页面缺少onShow方法');
    }
  },
  
  // 模拟五星显示测试
  testStarDisplay: function(rating) {
    const stars = [1, 2, 3, 4, 5];
    const result = stars.map(star => ({
      star: star,
      lit: star <= rating,
      display: star <= rating ? '★' : '☆'
    }));
    
    console.log(`评分${rating}的五星显示测试:`, result);
    return result;
  },
  
  // 清理无效数据
  cleanInvalidData: function() {
    const userReviews = wx.getStorageSync('userReviews') || [];
    const validReviews = userReviews.filter(review => this.validateReviewData(review));
    
    if (validReviews.length !== userReviews.length) {
      console.log(`清理了${userReviews.length - validReviews.length}条无效评价数据`);
      wx.setStorageSync('userReviews', validReviews);
      return true;
    }
    
    return false;
  },
  
  // 重置所有评价数据（开发测试用）
  resetTestData: function() {
    if (confirm('确定要重置所有评价数据吗？此操作仅用于开发测试！')) {
      wx.removeStorageSync('userReviews');
      wx.removeStorageSync('productReviews');
      console.log('所有评价数据已重置');
      return true;
    }
    return false;
  },
  
  // 生成测试数据
  generateTestData: function() {
    const testData = [
      {
        id: Date.now().toString() + '_1',
        productId: 'test001',
        productName: '测试商品1',
        productSpec: '规格1',
        productPrice: 99.99,
        productImage: '/images/placehold.png',
        reviewed: true,
        rating: 5,
        reviewText: '这是五星好评测试',
        reviewImages: [],
        reviewTime: new Date().toISOString().replace('T', ' ').substring(0, 19),
        status: 'normal',
        createTime: new Date().toISOString(),
        updateTime: new Date().toISOString()
      },
      {
        id: Date.now().toString() + '_2',
        productId: 'test002',
        productName: '测试商品2',
        productSpec: '规格2',
        productPrice: 199.99,
        productImage: '/images/placehold.png',
        reviewed: true,
        rating: 3,
        reviewText: '这是三星中评测试',
        reviewImages: [],
        reviewTime: new Date().toISOString().replace('T', ' ').substring(0, 19),
        status: 'normal',
        createTime: new Date().toISOString(),
        updateTime: new Date().toISOString()
      },
      {
        id: Date.now().toString() + '_3',
        productId: 'test003',
        productName: '测试商品3',
        productSpec: '规格3',
        productPrice: 299.99,
        productImage: '/images/placehold.png',
        reviewed: false,
        rating: 0,
        reviewText: '',
        reviewImages: [],
        reviewTime: '',
        status: 'normal',
        createTime: new Date().toISOString(),
        updateTime: new Date().toISOString()
      }
    ];
    
    const existingReviews = wx.getStorageSync('userReviews') || [];
    const allReviews = [...existingReviews, ...testData];
    wx.setStorageSync('userReviews', allReviews);
    
    // 更新商品评价状态
    const productReviews = wx.getStorageSync('productReviews') || {};
    productReviews['test001'] = true;
    productReviews['test002'] = true;
    productReviews['test003'] = false;
    wx.setStorageSync('productReviews', productReviews);
    
    console.log('测试数据生成完成:', testData);
    return testData;
  }
};

// 将调试工具暴露到全局，便于在控制台调用
if (typeof wx !== 'undefined') {
  wx.ReviewDebug = ReviewDebug;
}

module.exports = ReviewDebug;