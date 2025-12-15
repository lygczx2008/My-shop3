// debugCart.js - 购物车调试工具

// 输出本地存储的购物车数据
function debugLocalCart() {
  console.log('=== 调试购物车数据开始 ===');
  
  // 获取本地存储的购物车数据
  const localCart = wx.getStorageSync('localCart') || [];
  
  console.log('本地存储购物车数据：', localCart);
  console.log('本地存储购物车商品数量：', localCart.length);
  
  // 计算本地存储的商品总数量
  const localTotal = localCart.reduce((total, item) => {
    const quantity = item && typeof item === 'object' && typeof item.quantity === 'number' ? item.quantity : 0;
    console.log(`商品 ${item ? item.name : '未知'} 数量：${quantity}`);
    return total + quantity;
  }, 0);
  
  console.log('本地存储商品总数量：', localTotal);
  
  // 检查数据结构是否正确
  localCart.forEach((item, index) => {
    if (!item || typeof item !== 'object') {
      console.error(`索引 ${index} 数据格式错误：`, item);
    } else if (typeof item.quantity !== 'number') {
      console.error(`索引 ${index} 商品数量格式错误：`, item);
    } else if (item.quantity <= 0) {
      console.error(`索引 ${index} 商品数量无效：`, item);
    }
  });
  
  console.log('=== 调试购物车数据结束 ===');
  
  return {
    itemCount: localCart.length,
    totalQuantity: localTotal,
    items: localCart
  };
}

// 清理无效的购物车数据
function cleanInvalidCartData() {
  console.log('=== 清理无效购物车数据开始 ===');
  
  const localCart = wx.getStorageSync('localCart') || [];
  
  // 过滤出有效的购物车数据
  const validCart = localCart.filter(item => {
    return item && 
           typeof item === 'object' && 
           typeof item.id === 'string' && 
           typeof item.productId === 'string' && 
           typeof item.name === 'string' && 
           typeof item.quantity === 'number' && 
           item.quantity > 0;
  });
  
  console.log(`清理前商品数量：${localCart.length}`);
  console.log(`清理后商品数量：${validCart.length}`);
  
  // 保存清理后的数据
  wx.setStorageSync('localCart', validCart);
  
  // 计算清理后的总数量
  const totalQuantity = validCart.reduce((total, item) => total + item.quantity, 0);
  console.log(`清理后总数量：${totalQuantity}`);
  
  console.log('=== 清理无效购物车数据结束 ===');
  
  return {
    itemCount: validCart.length,
    totalQuantity: totalQuantity,
    items: validCart
  };
}

// 导出调试函数
module.exports = {
  debugLocalCart,
  cleanInvalidCartData
};
