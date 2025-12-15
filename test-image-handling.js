// test-image-handling.js - 图片处理功能测试工具

const { handleImagePath, getDefaultImage, isValidImageUrl } = require('./utils/imageUtils');
const { imageErrorHandler } = require('./utils/imageErrorHandler');

console.log('🧪 开始图片处理功能测试...');
console.log('==========================================');

// 测试用例
const testCases = [
  {
    name: 'Steam社区登录页面URL',
    url: 'https://steamcommunity.com/login/home/',
    expected: 'should-replace-with-default'
  },
  {
    name: 'Steam社区图片URL',
    url: 'https://steamcommunity.com/economy/image/',
    expected: 'should-replace-with-default'
  },
  {
    name: 'Steam CDN URL',
    url: 'https://steamcdn-a.akamaihd.net/steam/apps/123/header.jpg',
    expected: 'should-replace-with-default'
  },
  {
    name: '有效图片URL',
    url: 'https://example.com/products/product.jpg',
    expected: 'should-pass-through'
  },
  {
    name: 'Base64图片URL',
    url: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    expected: 'should-pass-through'
  },
  {
    name: 'CDN动态图片URL',
    url: 'https://cdn.example.com/image/w/200/h/200/product.jpg',
    expected: 'should-pass-through'
  },
  {
    name: '无效的登录页面URL',
    url: 'https://steamcommunity.com/login',
    expected: 'should-replace-with-default'
  }
];

let passedTests = 0;
let failedTests = 0;

console.log('\n📋 测试结果:');
console.log('------------------------------------------');

testCases.forEach((testCase, index) => {
  console.log(`\n${index + 1}. ${testCase.name}`);
  console.log(`   输入: ${testCase.url}`);
  
  try {
    // 测试基础图片验证
    const isValid = isValidImageUrl(testCase.url);
    console.log(`   验证结果: ${isValid ? '✅ 有效' : '❌ 无效'}`);
    
    // 测试图片路径处理
    const processedUrl = handleImagePath(testCase.url, 'product');
    console.log(`   处理后: ${processedUrl}`);
    
    // 判断测试是否通过
    const isDefaultImage = processedUrl.includes('data:image') || processedUrl.includes('base64');
    const isReplaced = isDefaultImage && !testCase.url.includes('data:image');
    
    let testResult = '❌ 失败';
    
    if (testCase.expected === 'should-replace-with-default' && isReplaced) {
      testResult = '✅ 通过';
      passedTests++;
    } else if (testCase.expected === 'should-pass-through' && !isReplaced && isValid) {
      testResult = '✅ 通过';
      passedTests++;
    } else if (testCase.expected === 'should-replace-with-default' && !isReplaced) {
      testResult = '❌ 失败 (应该被替换但没有被替换)';
      failedTests++;
    } else if (testCase.expected === 'should-pass-through' && (isReplaced || !isValid)) {
      testResult = '❌ 失败 (不应该被替换但被替换或无效)';
      failedTests++;
    } else {
      failedTests++;
    }
    
    console.log(`   测试结果: ${testResult}`);
    console.log(`   期望: ${testCase.expected}`);
    
  } catch (error) {
    console.log(`   错误: ${error.message}`);
    failedTests++;
  }
});

console.log('\n==========================================');
console.log('📊 测试统计:');
console.log(`总测试数: ${testCases.length}`);
console.log(`通过测试: ${passedTests}`);
console.log(`失败测试: ${failedTests}`);
console.log(`通过率: ${((passedTests / testCases.length) * 100).toFixed(1)}%`);

console.log('\n🔧 错误处理器统计:');
const errorStats = imageErrorHandler.getErrorStats();
console.log(`当前错误数: ${errorStats.totalErrors}`);
console.log(`唯一URL数: ${errorStats.uniqueUrls}`);

console.log('\n✅ 图片处理功能测试完成');

// 重置错误计数
imageErrorHandler.resetErrorCounts();

console.log('\n💡 使用说明:');
console.log('1. 如果看到Steam URL没有被替换，请检查imageUtils.js中的拦截模式');
console.log('2. 如果有效图片被错误替换，请检查isValidImageUrl函数');
console.log('3. 在小程序中测试时，观察控制台输出的图片处理日志');
console.log('4. 购物车页面的图片错误应该被imageErrorHandler自动处理');