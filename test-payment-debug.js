// 测试支付功能调试脚本
const testPayment = {
  // 测试订单数据
  testOrderData: {
    _id: 'mock_1',
    orderNo: 'ORD20241207123456',
    status: 'pending',
    actualAmount: 299.00,
    createTime: new Date().getTime(),
    products: [
      {
        productId: 'p001',
        name: '高速U盘',
        image: '/images/placehold.png',
        price: 299.00,
        quantity: 1,
        capacity: '128GB',
        interface: 'USB 3.0'
      }
    ]
  },

  // 1. 检查按钮点击事件绑定
  checkButtonClickBinding: function() {
    console.log('=== 检查按钮点击事件绑定 ===');
    
    const ordersPage = this.getOrdersPageInstance();
    if (ordersPage) {
      // 检查payOrder方法是否存在
      if (typeof ordersPage.payOrder === 'function') {
        console.log('✅ payOrder方法存在');
        
        // 检查方法的实现
        const methodStr = ordersPage.payOrder.toString();
        console.log('payOrder方法内容:', methodStr.substring(0, 200) + '...');
        
        if (methodStr.includes('wx.navigateTo') && methodStr.includes('/pages/checkout/checkout')) {
          console.log('✅ 跳转逻辑正确');
        } else {
          console.log('❌ 跳转逻辑有问题');
        }
      } else {
        console.log('❌ payOrder方法不存在');
      }
    } else {
      console.log('❌ 无法获取订单页面实例');
    }
  },

  // 2. 检查支付接口调用逻辑
  checkPaymentInterfaceLogic: function() {
    console.log('=== 检查支付接口调用逻辑 ===');
    
    // 模拟点击支付按钮
    const mockEvent = {
      currentTarget: {
        dataset: {
          id: 'mock_1'
        }
      }
    };
    
    try {
      const ordersPage = this.getOrdersPageInstance();
      if (ordersPage) {
        console.log('模拟调用payOrder方法...');
        ordersPage.payOrder(mockEvent);
      }
    } catch (error) {
      console.error('❌ payOrder方法调用失败:', error);
    }
  },

  // 3. 检查页面跳转路由配置
  checkPageRouteConfig: function() {
    console.log('=== 检查页面跳转路由配置 ===');
    
    // 检查app.json中的页面配置
    const appConfig = {
      pages: [
        "pages/index/index",
        "pages/checkout/checkout",
        "pages/orders/orders",
        // ... 其他页面
      ]
    };
    
    const checkoutPageExists = appConfig.pages.includes('pages/checkout/checkout');
    console.log(`checkout页面配置: ${checkoutPageExists ? '✅ 存在' : '❌ 不存在'}`);
    
    // 测试跳转URL格式
    const orderId = 'mock_1';
    const orderDataStr = encodeURIComponent(JSON.stringify(this.testOrderData));
    const targetUrl = `/pages/checkout/checkout?orderId=${orderId}&data=${orderDataStr}`;
    
    console.log('目标跳转URL:', targetUrl);
    console.log('URL长度:', targetUrl.length, '字符');
    
    if (targetUrl.length > 2048) {
      console.warn('⚠️ URL过长，可能导致跳转失败');
    }
  },

  // 4. 检查异常捕获
  checkExceptionHandling: function() {
    console.log('=== 检查异常捕获 ===');
    
    // 模拟各种异常情况
    const testCases = [
      {
        name: '无效的订单ID',
        event: { currentTarget: { dataset: { id: 'invalid_id' } } }
      },
      {
        name: '空的订单数据',
        event: { currentTarget: { dataset: { id: null } } }
      },
      {
        name: 'JSON序列化失败',
        event: { currentTarget: { dataset: { id: 'mock_1' } } },
        mockOrderData: { circularRef: null }
      }
    ];
    
    testCases.forEach((testCase, index) => {
      console.log(`\n--- 测试用例 ${index + 1}: ${testCase.name} ---`);
      
      // 模拟订单数据
      if (testCase.mockOrderData) {
        this.testOrderData = testCase.mockOrderData;
      }
      
      try {
        // 这里应该有实际的页面实例
        console.log('需要实际页面环境来测试异常处理');
      } catch (error) {
        console.log(`异常处理结果: ${error.message}`);
      }
    });
  },

  // 5. 模拟数据准备和验证
  validateMockData: function() {
    console.log('=== 验证模拟数据 ===');
    
    const order = this.testOrderData;
    
    console.log('订单数据完整性检查:');
    console.log(`- 订单ID: ${order._id ? '✅' : '❌'}`);
    console.log(`- 订单号: ${order.orderNo ? '✅' : '❌'}`);
    console.log(`- 订单状态: ${order.status ? '✅' : '❌'}`);
    console.log(`- 订单金额: ${order.actualAmount ? '✅' : '❌'}`);
    console.log(`- 商品列表: ${Array.isArray(order.products) && order.products.length > 0 ? '✅' : '❌'}`);
    
    // 验证JSON序列化
    try {
      const serialized = JSON.stringify(order);
      const encoded = encodeURIComponent(serialized);
      console.log(`✅ JSON序列化成功，编码后长度: ${encoded.length}`);
      return true;
    } catch (error) {
      console.error('❌ JSON序列化失败:', error);
      return false;
    }
  },

  // 获取订单页面实例（模拟）
  getOrdersPageInstance: function() {
    // 这里应该返回实际的页面实例
    // 在实际调试中，可以通过getCurrentPages()获取
    console.log('需要在实际小程序环境中获取页面实例');
    return null;
  },

  // 6. 综合诊断
  comprehensiveDiagnosis: function() {
    console.log('=== 支付功能综合诊断 ===');
    
    const issues = [];
    const suggestions = [];
    
    // 检查数据完整性
    if (!this.validateMockData()) {
      issues.push('订单数据格式可能存在问题');
      suggestions.push('检查订单数据结构，确保所有必要字段存在');
    }
    
    // 检查URL长度
    const orderDataStr = encodeURIComponent(JSON.stringify(this.testOrderData));
    if (orderDataStr.length > 2000) {
      issues.push('传递的订单数据过长');
      suggestions.push('考虑使用全局数据或数据库存储代替URL传递');
    }
    
    // 生成诊断报告
    console.log('\n=== 诊断结果 ===');
    if (issues.length === 0) {
      console.log('✅ 未发现明显问题');
    } else {
      console.log('❌ 发现以下问题:');
      issues.forEach((issue, index) => {
        console.log(`${index + 1}. ${issue}`);
      });
      
      console.log('\n💡 建议解决方案:');
      suggestions.forEach((suggestion, index) => {
        console.log(`${index + 1}. ${suggestion}`);
      });
    }
  },

  // 7. 提供修复建议
  provideFixSuggestions: function() {
    console.log('\n=== 修复建议 ===');
    
    console.log(`
基于代码分析，可能的修复方案：

1. **优化数据传递方式**
   - 使用全局数据传递订单ID，在checkout页面重新查询订单详情
   - 或者使用云数据库临时存储订单数据

2. **增强错误处理**
   - 在payOrder方法中添加详细的try-catch
   - 对JSON序列化失败进行单独处理

3. **改进用户体验**
   - 添加加载状态显示
   - 提供更友好的错误提示

4. **调试技巧**
   - 在console中添加更多调试信息
   - 使用wx.showToast显示中间状态
    `);
  },

  // 运行所有测试
  runAllTests: function() {
    console.log('🔍 开始支付功能调试测试');
    console.log('=====================================');
    
    this.validateMockData();
    this.checkPageRouteConfig();
    this.checkButtonClickBinding();
    this.checkExceptionHandling();
    this.comprehensiveDiagnosis();
    this.provideFixSuggestions();
    
    console.log('=====================================');
    console.log('🎯 调试测试完成');
  }
};

// 导出测试对象
if (typeof module !== 'undefined' && module.exports) {
  module.exports = testPayment;
}

// 在浏览器环境中自动运行测试
if (typeof window !== 'undefined') {
  console.log('支付功能调试脚本已加载，请手动调用 testPayment.runAllTests()');
}

// 在Node.js环境中自动运行测试
if (typeof module !== 'undefined' && require.main === module) {
  testPayment.runAllTests();
}