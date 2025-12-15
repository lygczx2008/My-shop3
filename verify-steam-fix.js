// verify-steam-fix.js - 验证Steam URL修复效果
const { preprocessImageUrl, getStats } = require('./utils/imagePreprocessor');
const { isValidImageUrl, handleImagePath } = require('./utils/imageUtils');
const { imageErrorHandler } = require('./utils/imageErrorHandler');

console.log('🔍 Steam URL修复效果验证');
console.log('=====================================');

// 当前问题的URL
const problemUrl = 'https://steamcommunity.com/login/home/';

console.log('\n🎯 验证当前问题URL:');
console.log(`URL: ${problemUrl}`);

// 1. 预处理器测试
console.log('\n1️⃣ 图片预处理器测试:');
const preprocessorResult = preprocessImageUrl(problemUrl, 'product');
console.log(`   结果: ${preprocessorResult === problemUrl ? '❌ 未拦截' : '✅ 已拦截'}`);

// 2. 图片工具函数测试
console.log('\n2️⃣ 图片工具函数测试:');
const isValidResult = isValidImageUrl(problemUrl);
const handleImageResult = handleImagePath(problemUrl, 'product');
console.log(`   isValidImageUrl: ${isValidResult ? '❌ 有效' : '✅ 无效'}`);
console.log(`   handleImagePath: ${handleImageResult === problemUrl ? '❌ 未拦截' : '✅ 已拦截'}`);

// 3. 错误处理器测试
console.log('\n3️⃣ 错误处理器测试:');
const isSteamResult = imageErrorHandler.isSteamUrl(problemUrl);
console.log(`   isSteamUrl: ${isSteamResult ? '✅ 检测到Steam URL' : '❌ 未检测到'}`);

// 4. 综合评估
console.log('\n📊 综合评估:');
const layers = [
  { name: '预处理器', blocked: preprocessorResult !== problemUrl },
  { name: 'isValidImageUrl', blocked: !isValidResult },
  { name: 'handleImagePath', blocked: handleImageResult !== problemUrl },
  { name: 'isSteamUrl', blocked: isSteamResult }
];

const blockedLayers = layers.filter(layer => layer.blocked);
const totalLayers = layers.length;

console.log(`拦截层次: ${blockedLayers.length}/${totalLayers}`);
layers.forEach(layer => {
  console.log(`   ${layer.name}: ${layer.blocked ? '✅' : '❌'}`);
});

// 5. 结论
console.log('\n🎯 验证结论:');
if (blockedLayers.length === totalLayers) {
  console.log('✅ Steam URL修复生效！所有防护层次都在正常工作。');
  console.log('✅ 用户遇到的图片加载错误应该已经解决。');
} else {
  console.log('⚠️ 部分防护层次可能存在问题。');
  console.log('❌ 建议进一步检查相关代码。');
}

// 6. 统计信息
console.log('\n📈 防护机制统计:');
const stats = getStats();
console.log(`Steam关键词数量: ${stats.steamKeywordsCount}`);
console.log(`无效关键词数量: ${stats.invalidKeywordsCount}`);

// 7. 建议
console.log('\n💡 建议:');
console.log('1. 重新启动微信开发者工具，确保修改生效');
console.log('2. 清除小程序缓存，重新编译');
console.log('3. 在真机上测试购物车页面功能');
console.log('4. 监控控制台，确认没有Steam相关错误');

console.log('\n🔧 Steam URL修复验证完成！');
console.log('=====================================');
console.log('如果验证通过，Steam社区图片加载问题应该已经彻底解决。');