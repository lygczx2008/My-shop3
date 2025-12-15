// test-steam-interception.js - Steam URL拦截功能测试
const { handleImagePath, isValidImageUrl, getDefaultImage } = require('./utils/imageUtils');
const { imageErrorHandler } = require('./utils/imageErrorHandler');

console.log('🔍 Steam URL拦截功能测试开始...');
console.log('=====================================');

// 测试用例：各种Steam URL变体
const testCases = [
  {
    name: 'Steam社区登录主页（当前问题URL）',
    url: 'https://steamcommunity.com/login/home/',
    shouldBeBlocked: true
  },
  {
    name: 'Steam社区登录页（无尾部斜杠）',
    url: 'https://steamcommunity.com/login/home',
    shouldBeBlocked: true
  },
  {
    name: 'Steam社区首页',
    url: 'https://steamcommunity.com/',
    shouldBeBlocked: true
  },
  {
    name: 'Steam社区用户页面',
    url: 'https://steamcommunity.com/profiles/123456',
    shouldBeBlocked: true
  },
  {
    name: 'Steam商店',
    url: 'https://store.steampowered.com/',
    shouldBeBlocked: true
  },
  {
    name: 'Steam CDN',
    url: 'https://steamcdn-a.akamaihd.net/steam/apps/123/header.jpg',
    shouldBeBlocked: true
  },
  {
    name: 'Steam用户图片CDN',
    url: 'https://steamuserimages-a.akamaihd.net/ugc/123456/789.jpg',
    shouldBeBlocked: true
  },
  {
    name: '正常商品图片1（京东）',
    url: 'https://img13.360buyimg.com/n1/jfs/t1/123456/789/12345/123456/5fc123456789abcd.jpg',
    shouldBeBlocked: false
  },
  {
    name: '正常商品图片2（淘宝）',
    url: 'https://gd.alicdn.com/imgextra/i1/123456789/O1CN01abc123_123456789.jpg',
    shouldBeBlocked: false
  },
  {
    name: '正常商品图片3（Base64）',
    url: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCdABmX/9k=',
    shouldBeBlocked: false
  }
];

let passedTests = 0;
let totalTests = testCases.length;

console.log(`\n🧪 开始测试 ${totalTests} 个用例...\n`);

testCases.forEach((testCase, index) => {
  console.log(`🔍 测试 ${index + 1}: ${testCase.name}`);
  console.log(`   URL: ${testCase.url}`);
  
  // 测试 isValidImageUrl 函数
  const isValid = isValidImageUrl(testCase.url);
  
  // 测试 handleImagePath 函数
  const processedImage = handleImagePath(testCase.url, 'product');
  
  // 测试 imageErrorHandler.isSteamUrl 函数
  const isSteam = imageErrorHandler.isSteamUrl(testCase.url);
  
  // 判断测试结果
  const isBlocked = !isValid || processedImage !== testCase.url || isSteam;
  const testPassed = isBlocked === testCase.shouldBeBlocked;
  
  console.log(`   isValidImageUrl: ${isValid}`);
  console.log(`   handleImagePath 结果: ${processedImage === testCase.url ? '未更改' : '已替换为默认图片'}`);
  console.log(`   isSteamUrl: ${isSteam}`);
  console.log(`   是否被拦截: ${isBlocked}`);
  console.log(`   预期拦截: ${testCase.shouldBeBlocked}`);
  console.log(`   测试结果: ${testPassed ? '✅ 通过' : '❌ 失败'}`);
  
  if (testPassed) {
    passedTests++;
  }
  
  console.log('');
});

console.log('=====================================');
console.log('📊 测试结果统计:');
console.log(`总测试数: ${totalTests}`);
console.log(`通过测试: ${passedTests}`);
console.log(`失败测试: ${totalTests - passedTests}`);
console.log(`通过率: ${((passedTests / totalTests) * 100).toFixed(2)}%`);

if (passedTests === totalTests) {
  console.log('🎉 所有测试通过！Steam URL拦截功能工作正常。');
} else {
  console.log('⚠️ 部分测试失败，需要进一步调试。');
  
  // 找出失败的测试用例
  const failedTests = testCases.filter(testCase => {
    const isValid = isValidImageUrl(testCase.url);
    const processedImage = handleImagePath(testCase.url, 'product');
    const isSteam = imageErrorHandler.isSteamUrl(testCase.url);
    const isBlocked = !isValid || processedImage !== testCase.url || isSteam;
    return isBlocked !== testCase.shouldBeBlocked;
  });
  
  console.log('\n❌ 失败的测试用例:');
  failedTests.forEach(testCase => {
    console.log(`- ${testCase.name}: ${testCase.url}`);
  });
}

// 测试当前错误URL的具体情况
console.log('\n🔍 专项测试当前问题URL:');
const currentProblemUrl = 'https://steamcommunity.com/login/home/';
console.log(`URL: ${currentProblemUrl}`);

console.log('\n1. isValidImageUrl 测试:');
const isValidResult = isValidImageUrl(currentProblemUrl);
console.log(`   结果: ${isValidResult}`);

console.log('\n2. handleImagePath 测试:');
const handleImageResult = handleImagePath(currentProblemUrl, 'product');
console.log(`   结果: ${handleImageResult === currentProblemUrl ? '未更改' : '已替换为默认图片'}`);

console.log('\n3. isSteamUrl 测试:');
const isSteamResult = imageErrorHandler.isSteamUrl(currentProblemUrl);
console.log(`   结果: ${isSteamResult}`);

console.log('\n4. 综合判断:');
const shouldBlock = !isValidResult || handleImageResult !== currentProblemUrl || isSteamResult;
console.log(`   最终拦截结果: ${shouldBlock ? '✅ 成功拦截' : '❌ 未拦截'}`);

console.log('\n📋 建议的修复措施:');
console.log('1. 检查图片加载错误处理是否正确调用');
console.log('2. 验证购物车页面的图片绑定是否正确');
console.log('3. 确认Steam URL拦截是否在所有可能的入口都生效');
console.log('4. 考虑在WXML层面添加额外的错误处理机制');

console.log('\n🔧 Steam URL拦截功能测试完成！');