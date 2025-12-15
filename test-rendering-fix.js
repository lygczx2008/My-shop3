// 渲染错误测试和验证脚本
// 在微信开发者工具控制台中运行

console.log('🧪 开始渲染错误测试...');

// 测试1: 检查页面数据完整性
function testPageDataIntegrity() {
  console.log('📋 测试页面数据完整性...');
  
  const pages = getCurrentPages();
  const currentPage = pages[pages.length - 1];
  
  if (!currentPage) {
    console.log('❌ 无法获取当前页面');
    return false;
  }
  
  const data = currentPage.data;
  const requiredFields = [
    'product', 'reviews', 'isImageLoading', 'currentSwiperIndex'
  ];
  
  let missingFields = [];
  requiredFields.forEach(field => {
    if (data[field] === undefined) {
      missingFields.push(field);
    }
  });
  
  if (missingFields.length > 0) {
    console.log('❌ 缺少必要字段:', missingFields);
    return false;
  }
  
  console.log('✅ 页面数据完整性正常');
  return true;
}

// 测试2: 模拟图片加载场景
function testImageLoadingScenarios() {
  console.log('🖼️  测试图片加载场景...');
  
  const pages = getCurrentPages();
  const currentPage = pages[pages.length - 1];
  
  if (!currentPage || !currentPage.onImageLoadError) {
    console.log('❌ 无法获取图片处理函数');
    return false;
  }
  
  // 测试边界情况
  const testCases = [
    { type: 'product', index: 0 },
    { type: 'product', index: 999 }, // 超出范围
    { type: 'avatar', index: 0 },
    { type: 'avatar', index: -1 }, // 负索引
    { type: 'unknown', index: 0 } // 未知类型
  ];
  
  let passedTests = 0;
  
  testCases.forEach((testCase, index) => {
    console.log(`   测试${index + 1}: ${JSON.stringify(testCase)}`);
    
    const mockEvent = {
      currentTarget: {
        dataset: testCase
      }
    };
    
    try {
      currentPage.onImageLoadError(mockEvent);
      console.log(`     ✅ ${testCase.type} 处理正常`);
      passedTests++;
    } catch (error) {
      console.log(`     ❌ ${testCase.type} 处理异常: ${error.message}`);
    }
  });
  
  console.log(`   测试结果: ${passedTests}/${testCases.length}`);
  return passedTests === testCases.length;
}

// 测试3: 检查渲染状态
function testRenderingState() {
  console.log('🎨 测试渲染状态...');
  
  const pages = getCurrentPages();
  const currentPage = pages[pages.length - 1];
  
  if (!currentPage) {
    console.log('❌ 无法获取当前页面');
    return false;
  }
  
  // 检查是否有渲染异常标记
  const data = currentPage.data;
  
  if (data.isImageLoading === undefined) {
    console.log('⚠️  图片加载状态未定义');
    return false;
  }
  
  console.log('✅ 渲染状态正常');
  return true;
}

// 测试4: 性能测试
function testPerformance() {
  console.log('⚡ 测试页面性能...');
  
  const startTime = Date.now();
  
  // 模拟多次数据更新
  const pages = getCurrentPages();
  const currentPage = pages[pages.length - 1];
  
  if (currentPage) {
    for (let i = 0; i < 10; i++) {
      currentPage.setData({
        'currentSwiperIndex': i % 5
      });
    }
  }
  
  const endTime = Date.now();
  const duration = endTime - startTime;
  
  console.log(`   性能测试: ${duration}ms (10次更新)`);
  
  if (duration > 1000) {
    console.log('⚠️  性能可能需要优化');
    return false;
  }
  
  console.log('✅ 性能测试通过');
  return true;
}

// 运行完整测试
async function runRenderingTest() {
  console.log('🚀 开始完整渲染测试...
');
  
  const tests = [
    { name: '数据完整性', fn: testPageDataIntegrity },
    { name: '图片加载', fn: testImageLoadingScenarios },
    { name: '渲染状态', fn: testRenderingState },
    { name: '性能测试', fn: testPerformance }
  ];
  
  let passedTests = 0;
  
  for (const test of tests) {
    console.log(`🔍 执行 ${test.name} 测试...`);
    const result = test.fn();
    
    if (result) {
      passedTests++;
      console.log(`   ✅ ${test.name} 测试通过`);
    } else {
      console.log(`   ❌ ${test.name} 测试失败`);
    }
    
    console.log('');
    // 等待渲染完成
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  
  console.log('📊 测试结果汇总:');
  console.log(`   通过: ${passedTests}/${tests.length}`);
  console.log(`   成功率: ${((passedTests / tests.length) * 100).toFixed(1)}%`);
  
  if (passedTests === tests.length) {
    console.log('\n🎉 所有测试通过！渲染问题已修复。');
  } else {
    console.log('\n⚠️  部分测试未通过，可能仍有渲染问题。');
  }
}

// 执行测试
runRenderingTest().catch(console.error);
