// test-image-preprocessor.js - 图片预处理器测试
const { 
  preprocessCartItems, 
  preprocessRecommendProducts, 
  preprocessImageUrl,
  getStats 
} = require('./utils/imagePreprocessor');

console.log('🔍 图片预处理器测试开始...');
console.log('=====================================');

// 测试购物车数据预处理
console.log('\n🛒 测试购物车数据预处理:');
const mockCartItems = [
  {
    _id: 'cart_1',
    productId: 'product_1',
    name: 'Steam商品1',
    image: 'https://steamcommunity.com/login/home/',
    price: '99.00',
    quantity: 1,
    selected: true
  },
  {
    _id: 'cart_2',
    productId: 'product_2',
    name: '正常商品',
    image: 'https://img13.360buyimg.com/n1/test.jpg',
    price: '199.00',
    quantity: 2,
    selected: false
  },
  {
    _id: 'cart_3',
    productId: 'product_3',
    name: '另一个Steam商品',
    image: 'https://steamcdn-a.akamaihd.net/steam/apps/123/header.jpg',
    price: '299.00',
    quantity: 1,
    selected: true
  }
];

console.log('预处理前的购物车数据:');
mockCartItems.forEach((item, index) => {
  console.log(`  ${index + 1}. ${item.name}: ${item.image}`);
});

const processedCartItems = preprocessCartItems(mockCartItems);

console.log('\n预处理后的购物车数据:');
processedCartItems.forEach((item, index) => {
  console.log(`  ${index + 1}. ${item.name}: ${item.image}`);
});

// 测试推荐商品数据预处理
console.log('\n🌟 测试推荐商品数据预处理:');
const mockRecommendProducts = [
  {
    _id: 'rec_1',
    name: '推荐Steam商品1',
    image: 'https://steamcommunity.com/profiles/123456',
    price: '89.00'
  },
  {
    _id: 'rec_2',
    name: '推荐正常商品',
    image: 'https://gd.alicdn.com/imgextra/test.jpg',
    price: '189.00'
  }
];

console.log('预处理前的推荐商品数据:');
mockRecommendProducts.forEach((item, index) => {
  console.log(`  ${index + 1}. ${item.name}: ${item.image}`);
});

const processedRecommendProducts = preprocessRecommendProducts(mockRecommendProducts);

console.log('\n预处理后的推荐商品数据:');
processedRecommendProducts.forEach((item, index) => {
  console.log(`  ${index + 1}. ${item.name}: ${item.image}`);
});

// 测试单个URL预处理
console.log('\n🔍 测试单个URL预处理:');
const testUrls = [
  'https://steamcommunity.com/login/home/',
  'https://steamcommunity.com/login/home',
  'https://steamcommunity.com/',
  'https://store.steampowered.com/',
  'https://steamcdn-a.akamaihd.net/steam/apps/123/header.jpg',
  'https://img13.360buyimg.com/n1/test.jpg',
  'https://gd.alicdn.com/imgextra/test.jpg',
  'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCdABmX/9k=',
  '',
  null,
  undefined,
  'invalid-url',
  'about:blank',
  'javascript:void(0)'
];

testUrls.forEach((url, index) => {
  console.log(`  ${index + 1}. ${url || '(空值)'} -> ${preprocessImageUrl(url, 'product')}`);
});

// 显示统计信息
console.log('\n📊 预处理器统计信息:');
const stats = getStats();
console.log(`Steam关键词数量: ${stats.steamKeywordsCount}`);
console.log(`无效关键词数量: ${stats.invalidKeywordsCount}`);
console.log('Steam关键词:', stats.steamKeywords);
console.log('无效关键词:', stats.invalidKeywords);

// 验证处理结果
console.log('\n✅ 验证处理结果:');
let steamUrlCount = 0;
let normalUrlCount = 0;

processedCartItems.forEach(item => {
  if (item.image.includes('data:') || item.image.includes('svg')) {
    console.log(`  🔴 购物车商品 "${item.name}" 的Steam URL已被替换为默认图片`);
    steamUrlCount++;
  } else {
    console.log(`  ✅ 购物车商品 "${item.name}" 的图片URL正常`);
    normalUrlCount++;
  }
});

processedRecommendProducts.forEach(item => {
  if (item.image.includes('data:') || item.image.includes('svg')) {
    console.log(`  🔴 推荐商品 "${item.name}" 的Steam URL已被替换为默认图片`);
    steamUrlCount++;
  } else {
    console.log(`  ✅ 推荐商品 "${item.name}" 的图片URL正常`);
    normalUrlCount++;
  }
});

console.log('\n📈 处理统计:');
console.log(`Steam URL替换数量: ${steamUrlCount}`);
console.log(`正常URL数量: ${normalUrlCount}`);
console.log(`总处理数量: ${steamUrlCount + normalUrlCount}`);

console.log('\n🎯 结论:');
if (steamUrlCount > 0) {
  console.log('✅ 图片预处理器成功拦截并替换了Steam URL');
} else {
  console.log('⚠️ 未检测到Steam URL，或者预处理可能存在问题');
}

console.log('\n🔧 图片预处理器测试完成！');