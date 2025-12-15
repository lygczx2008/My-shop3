// 支付功能测试页面
const PaymentTests = require('../../tests/payment.test');

Page({
  data: {
    testRunning: false,
    testResults: null,
    currentTest: '',
    testProgress: 0,
    testSummary: {
      total: 0,
      passed: 0,
      failed: 0,
      passRate: 0
    },
    testCategories: [
      { name: '微信支付API', icon: '💚', expanded: false },
      { name: '支付宝支付API', icon: '💙', expanded: false },
      { name: '支付安全验证', icon: '🔒', expanded: false },
      { name: '支付状态同步', icon: '🔄', expanded: false },
      { name: '支付异常处理', icon: '⚠️', expanded: false }
    ]
  },

  onLoad: function (options) {
    console.log('支付功能测试页面加载');
  },

  /**
   * 运行所有测试
   */
  runAllTests: async function() {
    if (this.data.testRunning) {
      return;
    }

    this.setData({
      testRunning: true,
      currentTest: '正在初始化测试环境...',
      testProgress: 0
    });

    try {
      // 运行完整测试套件
      const report = await PaymentTests.TestRunner.runAllTests();
      
      this.setData({
        testResults: report,
        testSummary: {
          total: report.total,
          passed: report.passed,
          failed: report.failed,
          passRate: report.passRate
        },
        testRunning: false,
        currentTest: '测试完成'
      });

    } catch (error) {
      console.error('测试运行失败:', error);
      
      this.setData({
        testRunning: false,
        currentTest: '测试运行失败',
        testResults: {
          error: error.message
        }
      });

      wx.showModal({
        title: '测试失败',
        content: `测试运行过程中发生错误: ${error.message}`,
        showCancel: false
      });
    }
  },

  /**
   * 运行指定测试套件
   */
  runTestSuite: async function(e) {
    const { suite } = e.currentTarget.dataset;
    
    if (this.data.testRunning) {
      return;
    }

    this.setData({
      testRunning: true,
      currentTest: `运行 ${suite} 测试...`,
      testProgress: 0
    });

    try {
      let results = [];
      
      switch (suite) {
        case 'wechat':
          results = await this.runWechatTests();
          break;
        case 'alipay':
          results = await this.runAlipayTests();
          break;
        case 'security':
          results = await this.runSecurityTests();
          break;
        case 'sync':
          results = await this.runSyncTests();
          break;
        case 'recovery':
          results = await this.runRecoveryTests();
          break;
        default:
          throw new Error(`未知的测试套件: ${suite}`);
      }

      this.setData({
        testResults: results,
        testRunning: false,
        currentTest: `${suite} 测试完成`
      });

    } catch (error) {
      console.error(`${suite} 测试失败:`, error);
      
      this.setData({
        testRunning: false,
        currentTest: `${suite} 测试失败`
      });

      wx.showToast({
        title: `${suite} 测试失败`,
        icon: 'none',
        duration: 2000
      });
    }
  },

  /**
   * 运行微信支付测试
   */
  runWechatTests: async function() {
    const tests = PaymentTests.WechatPaymentTests;
    const results = [];

    for (const testName in tests) {
      this.setData({
        currentTest: `运行 ${testName}...`,
        testProgress: Object.keys(results).length / Object.keys(tests).length * 100
      });

      await tests[testName].call(tests);
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    return {
      suite: '微信支付API',
      results: PaymentTests.TestUtils.testResults
    };
  },

  /**
   * 运行支付宝支付测试
   */
  runAlipayTests: async function() {
    const tests = PaymentTests.AlipayPaymentTests;
    const results = [];

    for (const testName in tests) {
      this.setData({
        currentTest: `运行 ${testName}...`,
        testProgress: Object.keys(results).length / Object.keys(tests).length * 100
      });

      await tests[testName].call(tests);
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    return {
      suite: '支付宝支付API',
      results: PaymentTests.TestUtils.testResults
    };
  },

  /**
   * 运行安全验证测试
   */
  runSecurityTests: async function() {
    const tests = PaymentTests.PaymentSecurityTests;
    const results = [];

    for (const testName in tests) {
      this.setData({
        currentTest: `运行 ${testName}...`,
        testProgress: Object.keys(results).length / Object.keys(tests).length * 100
      });

      await tests[testName].call(tests);
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    return {
      suite: '支付安全验证',
      results: PaymentTests.TestUtils.testResults
    };
  },

  /**
   * 运行状态同步测试
   */
  runSyncTests: async function() {
    const tests = PaymentTests.PaymentSyncTests;
    const results = [];

    for (const testName in tests) {
      this.setData({
        currentTest: `运行 ${testName}...`,
        testProgress: Object.keys(results).length / Object.keys(tests).length * 100
      });

      await tests[testName].call(tests);
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    return {
      suite: '支付状态同步',
      results: PaymentTests.TestUtils.testResults
    };
  },

  /**
   * 运行异常处理测试
   */
  runRecoveryTests: async function() {
    const tests = PaymentTests.PaymentRecoveryTests;
    const results = [];

    for (const testName in tests) {
      this.setData({
        currentTest: `运行 ${testName}...`,
        testProgress: Object.keys(results).length / Object.keys(tests).length * 100
      });

      await tests[testName].call(tests);
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    return {
      suite: '支付异常处理',
      results: PaymentTests.TestUtils.testResults
    };
  },

  /**
   * 清除测试结果
   */
  clearResults: function() {
    this.setData({
      testResults: null,
      testSummary: {
        total: 0,
        passed: 0,
        failed: 0,
        passRate: 0
      },
      currentTest: '',
      testProgress: 0
    });

    // 清除测试工具中的结果
    PaymentTests.TestUtils.testResults = [];
  },

  /**
   * 导出测试报告
   */
  exportReport: function() {
    if (!this.data.testResults) {
      wx.showToast({
        title: '没有测试结果可导出',
        icon: 'none'
      });
      return;
    }

    try {
      const report = this.generateTestReport();
      
      wx.setClipboardData({
        data: report,
        success: () => {
          wx.showToast({
            title: '测试报告已复制到剪贴板',
            icon: 'success'
          });
        },
        fail: () => {
          wx.showToast({
            title: '复制失败，请重试',
            icon: 'none'
          });
        }
      });

    } catch (error) {
      console.error('导出报告失败:', error);
      wx.showToast({
        title: '导出失败',
        icon: 'none'
      });
    }
  },

  /**
   * 生成测试报告
   */
  generateTestReport: function() {
    const { testResults, testSummary } = this.data;
    
    let report = '支付功能测试报告\n';
    report += '================\n\n';
    report += `测试时间: ${new Date().toLocaleString()}\n\n`;
    report += '测试总结:\n';
    report += `- 总测试数: ${testSummary.total}\n`;
    report += `- 通过测试: ${testSummary.passed}\n`;
    report += `- 失败测试: ${testSummary.failed}\n`;
    report += `- 通过率: ${testSummary.passRate}%\n\n`;

    if (testResults && testResults.details) {
      report += '详细结果:\n';
      report += '------------\n';
      
      testResults.details.forEach(result => {
        const status = result.passed ? '✅ 通过' : '❌ 失败';
        report += `${status} ${result.testName}\n`;
        if (!result.passed) {
          report += `   错误: ${result.message}\n`;
        }
        report += '\n';
      });
    }

    return report;
  },

  /**
   * 切换测试分类展开状态
   */
  toggleCategory: function(e) {
    const { index } = e.currentTarget.dataset;
    const categories = [...this.data.testCategories];
    
    categories[index].expanded = !categories[index].expanded;
    
    this.setData({
      testCategories: categories
    });
  },

  /**
   * 查看测试详情
   */
  viewTestDetail: function(e) {
    const { result } = e.currentTarget.dataset;
    
    let detail = `测试: ${result.testName}\n`;
    detail += `状态: ${result.passed ? '通过' : '失败'}\n`;
    detail += `消息: ${result.message}\n`;
    
    if (result.details) {
      detail += `详情: ${JSON.stringify(result.details, null, 2)}`;
    }

    wx.showModal({
      title: '测试详情',
      content: detail,
      showCancel: false,
      confirmText: '知道了'
    });
  }
});