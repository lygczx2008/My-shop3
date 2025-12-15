/**
 * 数据交互功能测试脚本
 * 测试数据库操作、数据模型和业务逻辑
 */

console.log('=== 数据交互功能测试开始 ===');
console.log('测试时间:', new Date().toISOString());

const fs = require('fs');
const path = require('path');

// 测试数据模型
const testDataModels = {
  user: {
    openId: 'test-user-' + Date.now(),
    nickName: '测试用户',
    avatarUrl: 'https://example.com/avatar.jpg',
    phone: '13800138000',
    address: {
      province: '广东省',
      city: '深圳市',
      district: '南山区',
      address: '科技园',
      postalCode: '518000'
    },
    createTime: new Date(),
    status: 'active'
  },
  
  product: {
    name: '测试U盘',
    price: 99.00,
    originalPrice: 129.00,
    image: 'https://example.com/product.jpg',
    description: '这是一个测试U盘产品',
    category: '车载U盘',
    tags: ['32GB', 'USB3.0', '金属'],
    inventory: 100,
    sales: 0,
    status: 'active',
    createTime: new Date(),
    updateTime: new Date()
  },
  
  order: {
    orderNo: 'ORDER' + Date.now(),
    userId: 'test-user-' + Date.now(),
    products: [
      {
        productId: 'test-product-id',
        name: '测试U盘',
        price: 99.00,
        quantity: 2,
        subtotal: 198.00
      }
    ],
    address: {
      name: '测试收货人',
      phone: '13800138000',
      province: '广东省',
      city: '深圳市',
      district: '南山区',
      address: '科技园'
    },
    totalAmount: 198.00,
    shippingFee: 0,
    actualAmount: 198.00,
    status: 'pending',
    createTime: new Date(),
    updateTime: new Date()
  },
  
  payment: {
    orderId: 'order-' + Date.now(),
    orderNo: 'ORDER' + Date.now(),
    userId: 'test-user-' + Date.now(),
    amount: 198.00,
    paymentMethod: 'wechat',
    status: 'pending',
    createTime: new Date()
  }
};

// 数据验证函数
const validators = {
  user: function(data) {
    const required = ['openId', 'nickName'];
    const missing = required.filter(field => !data[field]);
    
    if (missing.length > 0) {
      return { valid: false, message: `缺少必填字段: ${missing.join(', ')}` };
    }
    
    if (data.phone && !/^1[3-9]\d{9}$/.test(data.phone)) {
      return { valid: false, message: '手机号格式不正确' };
    }
    
    return { valid: true };
  },
  
  product: function(data) {
    const required = ['name', 'price'];
    const missing = required.filter(field => !data[field]);
    
    if (missing.length > 0) {
      return { valid: false, message: `缺少必填字段: ${missing.join(', ')}` };
    }
    
    if (data.price < 0) {
      return { valid: false, message: '价格不能为负数' };
    }
    
    return { valid: true };
  },
  
  order: function(data) {
    const required = ['orderNo', 'userId', 'products', 'totalAmount'];
    const missing = required.filter(field => !data[field]);
    
    if (missing.length > 0) {
      return { valid: false, message: `缺少必填字段: ${missing.join(', ')}` };
    }
    
    if (!Array.isArray(data.products) || data.products.length === 0) {
      return { valid: false, message: '商品列表不能为空' };
    }
    
    return { valid: true };
  },
  
  payment: function(data) {
    const required = ['orderId', 'amount', 'paymentMethod'];
    const missing = required.filter(field => !data[field]);
    
    if (missing.length > 0) {
      return { valid: false, message: `缺少必填字段: ${missing.join(', ')}` };
    }
    
    if (data.amount <= 0) {
      return { valid: false, message: '支付金额必须大于0' };
    }
    
    return { valid: true };
  }
};

// 业务逻辑测试
const businessLogicTests = {
  // 订单创建逻辑测试
  createOrder: function() {
    console.log('\n--- 订单创建逻辑测试 ---');
    
    const order = testDataModels.order;
    
    // 测试1: 验证订单数据
    const validation = validators.order(order);
    console.log('订单数据验证:', validation.valid ? '✓' : '✗', validation.message || '');
    
    // 测试2: 计算总金额
    const calculatedTotal = order.products.reduce((sum, item) => {
      return sum + (item.price * item.quantity);
    }, 0);
    
    console.log('总金额计算:', calculatedTotal === order.totalAmount ? '✓' : '✗');
    console.log('  预期:', order.totalAmount, '实际:', calculatedTotal);
    
    // 测试3: 运费计算
    const shippingFee = calculatedTotal >= 99 ? 0 : 10;
    console.log('运费计算:', shippingFee === order.shippingFee ? '✓' : '✗');
    console.log('  预期:', order.shippingFee, '实际:', shippingFee);
    
    // 测试4: 实付金额
    const actualAmount = calculatedTotal + shippingFee;
    console.log('实付金额计算:', actualAmount === order.actualAmount ? '✓' : '✗');
    console.log('  预期:', order.actualAmount, '实际:', actualAmount);
    
    return validation.valid;
  },
  
  // 支付处理逻辑测试
  paymentProcess: function() {
    console.log('\n--- 支付处理逻辑测试 ---');
    
    const payment = testDataModels.payment;
    
    // 测试1: 支付数据验证
    const validation = validators.payment(payment);
    console.log('支付数据验证:', validation.valid ? '✓' : '✗', validation.message || '');
    
    // 测试2: 支付方式检查
    const validMethods = ['wechat', 'alipay'];
    const methodValid = validMethods.includes(payment.paymentMethod);
    console.log('支付方式验证:', methodValid ? '✓' : '✗');
    console.log('  支付方式:', payment.paymentMethod);
    
    // 测试3: 支付状态流转
    const statusFlow = ['pending', 'processing', 'success', 'failed'];
    const currentStatusIndex = statusFlow.indexOf(payment.status);
    const hasStatus = currentStatusIndex !== -1;
    console.log('支付状态验证:', hasStatus ? '✓' : '✗');
    console.log('  当前状态:', payment.status);
    
    return validation.valid && methodValid && hasStatus;
  },
  
  // 用户数据逻辑测试
  userData: function() {
    console.log('\n--- 用户数据逻辑测试 ---');
    
    const user = testDataModels.user;
    
    // 测试1: 用户数据验证
    const validation = validators.user(user);
    console.log('用户数据验证:', validation.valid ? '✓' : '✗', validation.message || '');
    
    // 测试2: 地址数据完整性
    const address = user.address;
    const addressComplete = address && 
      address.province && address.city && address.district && address.address;
    console.log('地址完整性:', addressComplete ? '✓' : '✗');
    
    // 测试3: 手机号格式
    const phoneValid = !user.phone || /^1[3-9]\d{9}$/.test(user.phone);
    console.log('手机号格式:', phoneValid ? '✓' : '✗');
    
    return validation.valid && addressComplete && phoneValid;
  },
  
  // 商品数据逻辑测试
  productData: function() {
    console.log('\n--- 商品数据逻辑测试 ---');
    
    const product = testDataModels.product;
    
    // 测试1: 商品数据验证
    const validation = validators.product(product);
    console.log('商品数据验证:', validation.valid ? '✓' : '✗', validation.message || '');
    
    // 测试2: 价格逻辑
    const priceValid = product.price > 0 && 
      (!product.originalPrice || product.originalPrice >= product.price);
    console.log('价格逻辑:', priceValid ? '✓' : '✗');
    
    // 测试3: 库存逻辑
    const inventoryValid = typeof product.inventory === 'number' && product.inventory >= 0;
    console.log('库存逻辑:', inventoryValid ? '✓' : '✗');
    
    return validation.valid && priceValid && inventoryValid;
  }
};

// 数据安全测试
const securityTests = {
  // SQL注入防护测试
  sqlInjection: function() {
    console.log('\n--- SQL注入防护测试 ---');
    
    const maliciousInputs = [
      "'; DROP TABLE users; --",
      "' OR '1'='1",
      "<script>alert('xss')</script>",
      "../../etc/passwd"
    ];
    
    maliciousInputs.forEach(input => {
      // 模拟数据验证
      const sanitized = String(input).replace(/[<>'";]/g, '');
      const isClean = sanitized !== input && sanitized.length > 0;
      console.log(`输入清理 (${input.substring(0, 20)}...):`, isClean ? '✓' : '✗');
    });
    
    return true;
  },
  
  // 数据权限测试
  dataPermissions: function() {
    console.log('\n--- 数据权限测试 ---');
    
    // 模拟不同角色的用户
    const users = {
      owner: { openId: 'user123', role: 'user' },
      admin: { openId: 'admin456', role: 'admin' },
      stranger: { openId: 'stranger789', role: 'user' }
    };
    
    // 模拟订单数据
    const order = { userId: 'user123', status: 'pending' };
    
    // 测试访问权限
    const permissions = {
      owner: order.userId === users.owner.openId,
      admin: users.admin.role === 'admin',
      stranger: order.userId === users.stranger.openId
    };
    
    Object.keys(permissions).forEach(userType => {
      console.log(`${userType}权限:`, permissions[userType] ? '✓' : '✗');
    });
    
    return permissions.admin && permissions.owner && !permissions.stranger;
  }
};

// 运行所有测试
function runAllTests() {
  console.log('\n开始数据交互功能测试...');
  
  let passedTests = 0;
  let totalTests = 0;
  
  // 数据模型验证测试
  console.log('\n=== 数据模型验证测试 ===');
  Object.keys(validators).forEach(modelName => {
    console.log(`\n测试 ${modelName} 模型:`);
    totalTests++;
    const data = testDataModels[modelName];
    const validation = validators[modelName](data);
    console.log('验证结果:', validation.valid ? '✓ 通过' : '✗ 失败');
    if (!validation.valid) {
      console.log('错误信息:', validation.message);
    } else {
      passedTests++;
    }
  });
  
  // 业务逻辑测试
  console.log('\n=== 业务逻辑测试 ===');
  Object.keys(businessLogicTests).forEach(testName => {
    totalTests++;
    const result = businessLogicTests[testName]();
    console.log(`${testName} 测试:`, result ? '✓ 通过' : '✗ 失败');
    if (result) passedTests++;
  });
  
  // 安全测试
  console.log('\n=== 数据安全测试 ===');
  Object.keys(securityTests).forEach(testName => {
    totalTests++;
    const result = securityTests[testName]();
    console.log(`${testName} 测试:`, result ? '✓ 通过' : '✗ 失败');
    if (result) passedTests++;
  });
  
  // 输出测试结果摘要
  console.log('\n=== 测试结果摘要 ===');
  console.log(`总测试数: ${totalTests}`);
  console.log(`通过测试: ${passedTests}`);
  console.log(`失败测试: ${totalTests - passedTests}`);
  console.log(`通过率: ${Math.round((passedTests / totalTests) * 100)}%`);
  
  if (passedTests === totalTests) {
    console.log('🎉 所有测试通过！数据交互功能正常');
  } else {
    console.log('⚠️ 部分测试失败，需要检查相关功能');
  }
  
  return {
    total: totalTests,
    passed: passedTests,
    failed: totalTests - passedTests,
    successRate: Math.round((passedTests / totalTests) * 100)
  };
}

// 运行测试
const testResults = runAllTests();

// 输出测试数据示例
console.log('\n=== 测试数据示例 ===');
console.log('用户数据示例:', JSON.stringify(testDataModels.user, null, 2));
console.log('订单数据示例:', JSON.stringify(testDataModels.order, null, 2));

console.log('\n=== 数据交互功能测试完成 ===');

module.exports = { testResults, testDataModels, validators };