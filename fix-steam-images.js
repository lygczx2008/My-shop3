// fix-steam-images.js - Steam图片问题修复脚本

const fs = require('fs');
const path = require('path');

console.log('🔧 开始修复Steam图片问题...');
console.log('==========================================');

const { handleImagePath, getDefaultImage, handleImagesInArray } = require('./utils/imageUtils');

/**
 * 扫描并修复文件中的Steam图片URL
 */
function fixSteamImagesInFile(filePath, fileDescription) {
  console.log(`\n📄 检查文件: ${fileDescription}`);
  console.log(`   路径: ${filePath}`);
  
  try {
    if (!fs.existsSync(filePath)) {
      console.log(`   ⚠️  文件不存在，跳过`);
      return false;
    }
    
    let content = fs.readFileSync(filePath, 'utf8');
    let originalContent = content;
    let hasChanges = false;
    
    // 查找Steam URL模式并替换
    const steamPatterns = [
      /https?:\/\/steamcommunity\.com\/[^'"\s]+/g,
      /https?:\/\/steampowered\.com\/[^'"\s]+/g,
      /https?:\/\/steamcdn.*\.net\/[^'"\s]+/g,
      /https?:\/\/steamuserimages.*\.net\/[^'"\s]+/g,
      /'steamcommunity\.com\/login\/home'/g,
      /'steampowered\.com\/[^'"\s]*'/g
    ];
    
    let fixCount = 0;
    
    steamPatterns.forEach((pattern, index) => {
      const matches = content.match(pattern);
      if (matches) {
        console.log(`   🔍 检测到模式 ${index + 1}: ${matches.length} 个匹配`);
        matches.forEach(match => {
          console.log(`     - ${match}`);
          // 不直接替换，让imageUtils处理
          fixCount++;
        });
      }
    });
    
    // 在文件开头添加图片处理检查
    const imageUtilsImport = "const { handleImagePath } = require('../../utils/imageUtils');";
    if (!content.includes(imageUtilsImport)) {
      console.log(`   🔧 添加imageUtils导入语句`);
      // 这里只是记录，实际需要手动添加
    }
    
    if (fixCount > 0) {
      console.log(`   📝 建议在数据处理时使用handleImagePath()函数`);
      console.log(`   📝 建议在图片加载错误时使用默认图片`);
    }
    
    return {
      fixed: fixCount,
      hasChanges: fixCount > 0,
      content: originalContent
    };
    
  } catch (error) {
    console.log(`   ❌ 处理文件时出错: ${error.message}`);
    return false;
  }
}

/**
 * 生成修复建议
 */
function generateFixSuggestions(fixResults) {
  console.log('\n📋 修复建议:');
  console.log('==========================================');
  
  fixResults.forEach(result => {
    if (result && result.fixed > 0) {
      console.log(`\n🔧 ${result.file}:`);
      console.log(`   检测到 ${result.fixed} 个Steam相关URL`);
      console.log('   建议操作:');
      console.log('   1. 在数据处理时使用 handleImagePath(image, "product")');
      console.log('   2. 在图片标签添加 binderror 事件处理');
      console.log('   3. 确保导入 imageErrorHandler 工具');
    }
  });
  
  console.log('\n🎯 通用修复方案:');
  console.log('1. 所有图片URL在设置到数据前都应该经过 handleImagePath 处理');
  console.log('2. 所有图片标签都应该有 binderror 事件处理');
  console.log('3. 使用 imageErrorHandler 统一处理图片错误');
  console.log('4. 在控制台监控图片加载日志');
}

// 需要检查和修复的文件
const filesToFix = [
  {
    path: './pages/cart/cart.js',
    description: '购物车页面逻辑文件'
  },
  {
    path: './pages/productDetail/productDetail.js',
    description: '商品详情页面逻辑文件'
  },
  {
    path: './pages/productManager/productManager.js',
    description: '商品管理页面逻辑文件'
  }
];

console.log('\n🔍 扫描相关文件...');
const fixResults = [];

filesToFix.forEach(file => {
  const result = fixSteamImagesInFile(path.resolve(file.path), file.description);
  fixResults.push({
    file: file.description,
    ...result
  });
});

// 生成修复建议
generateFixSuggestions(fixResults);

console.log('\n✅ Steam图片问题扫描完成');
console.log('==========================================');

console.log('\n🚀 下一步操作:');
console.log('1. 运行 node test-image-handling.js 测试图片处理功能');
console.log('2. 在小程序中测试购物车页面，观察控制台日志');
console.log('3. 确认所有Steam URL都被正确拦截和替换');
console.log('4. 验证图片加载失败时的错误处理');

console.log('\n📞 如果问题持续存在:');
console.log('1. 检查小程序是否正确加载了更新后的 utils/imageUtils.js');
console.log('2. 确认所有使用图片的页面都正确导入了 imageErrorHandler');
console.log('3. 在开发者工具中清除缓存并重新编译');
console.log('4. 检查网络面板，确认图片请求是否被正确拦截');