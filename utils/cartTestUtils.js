// cartTestUtils.js - 购物车功能测试工具

/**
 * 测试购物车数量计算逻辑
 * @param {Array} cartItems - 购物车商品列表
 * @returns {Number} - 计算得到的购物车商品总数
 */
export function calculateCartCount(cartItems) {
  if (!Array.isArray(cartItems)) {
    console.error('calculateCartCount: cartItems 必须是数组');
    return 0;
  }
  
  const totalCount = cartItems.reduce((total, item) => {
    // 验证商品对象的有效性
    if (item && typeof item === 'object' && typeof item.quantity === 'number') {
      return total + item.quantity;
    }
    return total;
  }, 0);
  
  console.log('calculateCartCount: 计算得到的购物车数量为', totalCount);
  return totalCount;
}

/**
 * 测试本地存储购物车数据与实际显示数据的一致性
 */
export function testLocalCartConsistency() {
  // 从本地存储获取购物车数据
  const localCart = wx.getStorageSync('localCart') || [];
  
  console.log('testLocalCartConsistency: 本地存储购物车数据数量', localCart.length);
  
  // 计算本地存储的商品总数量
  const localTotal = localCart.reduce((total, item) => {
    if (item && typeof item === 'object' && typeof item.quantity === 'number') {
      return total + item.quantity;
    }
    return total;
  }, 0);
  
  console.log('testLocalCartConsistency: 本地存储购物车总数量', localTotal);
  
  return localTotal;
}

/**
 * 验证购物车数据完整性
 */
export function validateCartData(cartItems) {
  if (!Array.isArray(cartItems)) {
    return {
      isValid: false,
      message: '购物车数据不是数组'
    };
  }
  
  let validCount = 0;
  let invalidCount = 0;
  
  cartItems.forEach((item, index) => {
    if (item && typeof item === 'object') {
      if (typeof item._id === 'string' && 
          typeof item.quantity === 'number' && 
          item.quantity > 0) {
        validCount++;
      } else {
        console.error(`validateCartData: 无效商品数据索引 ${index}`, item);
        invalidCount++;
      }
    } else {
      console.error(`validateCartData: 无效商品对象索引 ${index}`, item);
      invalidCount++;
    }
  });
  
  console.log(`validateCartData: 有效商品 ${validCount}, 无效商品 ${invalidCount}`);
  
  return {
    isValid: invalidCount === 0,
    validCount: validCount,
    invalidCount: invalidCount
  };
}

/**
 * 生成模拟购物车数据用于测试
 */
export function generateMockCartData(count = 5) {
  const mockData = [];
  
  for (let i = 0; i < count; i++) {
    mockData.push({
      _id: `mock_${Date.now()}_${i}`,
      productId: `product_${i}`,
      name: `模拟商品 ${i + 1}`,
      image: '/images/placehold.png',
      price: (Math.random() * 100 + 29.99).toFixed(2),
      quantity: Math.floor(Math.random() * 3) + 1, // 1-3个
      selected: true,
      isActive: true,
      createTime: new Date().toISOString()
    });
  }
  
  return mockData;
}