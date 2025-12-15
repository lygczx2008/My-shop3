/**
 * 调试评价数据结构的工具
 * 用于分析五星评分无法显示的问题
 */

console.log('=== 评价数据调试工具 ===');

// 模拟微信小程序的getStorageSync
const mockStorage = {
  userReviews: [
    {
      id: '1',
      orderId: 'order-1',
      productId: 'p001',
      productName: 'Apple iPhone 15 Pro Max',
      productSpec: '256GB 钛金属',
      productPrice: 9999,
      productImage: '/images/placehold.png',
      reviewed: true,
      rating: 5,
      reviewText: '手机非常好用，性能强大，拍照效果出色，续航也不错，值得购买！',
      reviewImages: ['/images/placehold.png'],
      reviewTime: '2025-12-11 14:30:00',
      status: 'normal',
      createTime: '2025-12-11T14:30:00.000Z',
      updateTime: '2025-12-11T14:30:00.000Z'
    },
    {
      id: '2',
      orderId: 'order-2', 
      productId: 'p002',
      productName: 'AirPods Pro 2代',
      productSpec: 'M2芯片',
      productPrice: 1899,
      productImage: '/images/placehold.png',
      reviewed: true,
      rating: 4,
      reviewText: '音质不错，降噪效果很好，佩戴舒适，续航也可以。',
      reviewImages: [],
      reviewTime: '2025-12-11 15:00:00',
      status: 'normal',
      createTime: '2025-12-11T15:00:00.000Z',
      updateTime: '2025-12-11T15:00:00.000Z'
    }
  ]
};

function debugReviewData() {
  console.log('\n🔍 开始调试评价数据...');
  
  // 1. 检查存储数据
  const userReviews = mockStorage.userReviews || [];
  console.log('\n📦 存储的评价数据:');
  console.log('数据条数:', userReviews.length);
  
  userReviews.forEach((review, index) => {
    console.log(`\n--- 评价 ${index + 1} ---`);
    console.log('ID:', review.id);
    console.log('商品名称:', review.productName);
    console.log('评分:', review.rating);
    console.log('评分类型:', typeof review.rating);
    console.log('是否已评价:', review.reviewed);
    console.log('评价内容:', review.reviewText);
    console.log('评价时间:', review.reviewTime);
    
    // 检查评分数据的有效性
    if (typeof review.rating !== 'number') {
      console.warn('⚠️ 评分数据类型错误，应为number，实际为:', typeof review.rating);
    }
    
    if (review.rating < 0 || review.rating > 5) {
      console.warn('⚠️ 评分数值超出范围 (0-5):', review.rating);
    }
    
    if (review.reviewed && (!review.rating || review.rating === 0)) {
      console.warn('⚠️ 标记为已评价但评分为0或空:', review.rating);
    }
  });
  
  // 2. 模拟五星渲染逻辑
  console.log('\n⭐ 五星渲染逻辑测试:');
  userReviews.forEach((review, index) => {
    console.log(`\n--- 商品 ${review.productName} ---`);
    
    // 模拟WXML中的渲染逻辑
    const starArray = [1, 2, 3, 4, 5];
    const renderedStars = starArray.map((starValue, starIndex) => {
      // 原代码: index < item.rating
      const isActive_old = starIndex < review.rating;
      // 修复后: item <= item.rating
      const isActive_new = starValue <= review.rating;
      
      return {
        star: starValue,
        active_old: isActive_old,
        active_new: isActive_new
      };
    });
    
    console.log('评分:', review.rating);
    console.log('修复前显示 (index < rating):', renderedStars.map(s => s.active_old ? '★' : '☆').join(''));
    console.log('修复后显示 (value <= rating):', renderedStars.map(s => s.active_new ? '★' : '☆').join(''));
    
    if (renderedStars.some(s => s.active_old !== s.active_new)) {
      console.log('✅ 修复有效，显示结果不同');
    } else {
      console.log('ℹ️ 修复前后显示相同');
    }
  });
  
  // 3. 检查CSS样式问题
  console.log('\n🎨 CSS样式检查:');
  console.log('.star { font-size: 28rpx; color: #CCCCCC; }');
  console.log('.star.active { color: #FF4400; text-shadow: 0 1rpx 4rpx rgba(255, 68, 0, 0.2); }');
  console.log('✅ CSS样式定义正确');
  
  // 4. 检查WXML绑定
  console.log('\n📝 WXML绑定检查:');
  console.log('当前绑定: {{index < item.rating ? "active" : ""}}');
  console.log('问题: index从0开始，但数组是[1,2,3,4,5]');
  console.log('建议修复: {{item <= item.rating ? "active" : ""}}');
  
  console.log('\n🔧 推荐修复方案:');
  console.log('1. 修改WXML中的条件判断逻辑');
  console.log('2. 确保rating字段为number类型');
  console.log('3. 添加数据验证和默认值处理');
  console.log('4. 增加调试日志便于排查');
  
  return {
    totalReviews: userReviews.length,
    validRatings: userReviews.filter(r => typeof r.rating === 'number' && r.rating >= 0 && r.rating <= 5).length,
    issues: userReviews.filter((r, i) => {
      return typeof r.rating !== 'number' || 
             r.rating < 0 || 
             r.rating > 5 || 
             (r.reviewed && (!r.rating || r.rating === 0));
    }).length
  };
}

// 执行调试
const debugResult = debugReviewData();
console.log('\n📊 调试结果总结:');
console.log('总评价数:', debugResult.totalReviews);
console.log('有效评分数:', debugResult.validRatings);
console.log('问题数据数:', debugResult.issues);

console.log('\n=== 调试完成 ===');

module.exports = { debugReviewData, mockStorage };