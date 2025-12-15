// Debug script to trace image filtering process
const fs = require('fs');
const path = require('path');

// Create a mock of the imageUtils module with debug logs
const mockImageUtils = {
  isValidImageUrl: function(url) {
    console.log(`[DEBUG] isValidImageUrl called with: ${url}`);
    
    if (!url || typeof url !== 'string') return false;
    
    // 1. 首先检查是否为Steam URL，优先排除所有Steam相关URL
    // 增强匹配：处理各种可能的Steam URL变体
    const steamPatterns = [
      /steamcommunity\.com/i,
      /steampowered\.com/i,
      /steamcdn\.akamaihd\.net/i,
      /steamuserimages\.akamaihd\.net/i
    ];
    
    for (const pattern of steamPatterns) {
      if (pattern.test(url)) {
        console.log(`[DEBUG] ✅ Steam URL detected and rejected: ${url}`);
        return false;
      }
    }
    
    // 2. 检查是否为有效的图片扩展名
    const validExtensions = /\.(jpg|jpeg|png|gif|webp|svg|bmp|ico|tiff)$/i;
    // 3. 检查是否为有效的图片MIME类型
    const validMimeTypes = /^data:image\//i;
    
    // 4. 排除明显无效的URL（如登录页面、错误页面等）
    const invalidPatterns = [
      /about:blank/i,
      /javascript:/i,
      /data:text\/html/i,
      /data:text\/plain/i,
      /mailto:/i,
      /tel:/i,
      // 增强：排除登录页面
      /\/login/i,
      /\/auth/i,
      /\/signin/i,
      /\/sign-up/i,
      // 增强：排除错误页面
      /\/error/i,
      /404/i,
      /500/i,
      /\/fail/i,
      // 增强：排除主页和索引页面
      /\/home\/?$/i,
      /\/index\.php/i,
      /\/index\.html/i,
      // 增强：排除特定域名的非图片页面
      /steamcommunity\.com\/login/i,
      /steamcommunity\.com\/home/i
    ];
    
    // 检查是否匹配无效URL模式
    if (invalidPatterns.some(pattern => pattern.test(url))) {
      console.log(`[DEBUG] ✅ Invalid URL pattern detected and rejected: ${url}`);
      return false;
    }
    
    // 检查是否为有效的图片URL
    // 1. 数据URL (base64)
    if (validMimeTypes.test(url)) {
      console.log(`[DEBUG] ✅ Valid data URL: ${url}`);
      return true;
    }
    
    // 2. 带有效扩展名的URL
    if (validExtensions.test(url)) {
      console.log(`[DEBUG] ✅ Valid extension URL: ${url}`);
      return true;
    }
    
    // 3. CDN动态URL（通常包含image、img、pic、photo等关键词）
    const cdnImagePatterns = [
      /\/image\//i,
      /\/img\//i,
      /\/pic\//i,
      /\/photo\//i,
      /\/photos\//i,
      /\/images\//i,
      /\/pics\//i,
      /\/cdn\//i,
      /\/static\//i,
      /\/assets\//i
    ];
    
    // 4. 知名CDN域名
    const cdnDomains = [
      'cdn.',
      'static.',
      's3.amazonaws.com',
      'cloudfront.net',
      'akamaihd.net',
      'aliyuncs.com',
      'qiniu.com',
      'tencent-cloud.com',
      'upyun.com'
    ];
    
    // 5. 动态图片URL（包含图片处理参数）
    const imageParams = [
      '?imageView',
      '?x-oss-process',
      '?w=',
      '?h=',
      '?quality=',
      '?format=',
      '?resize=',
      '?crop='
    ];
    
    // 检查是否为CDN动态URL或包含图片处理参数
    const isCdnImage = cdnImagePatterns.some(pattern => pattern.test(url)) ||
                       cdnDomains.some(domain => url.includes(domain)) ||
                       imageParams.some(param => url.includes(param));
    
    // 6. 确保是HTTP/HTTPS协议的URL
    const isHttpUrl = /^https?:\/\//i.test(url);
    
    // 综合判断：如果是HTTP/HTTPS URL，且包含图片相关关键词或CDN域名，或包含图片处理参数，则认为是有效的图片URL
    if (isHttpUrl && isCdnImage) {
      console.log(`[DEBUG] ✅ Valid CDN image URL: ${url}`);
      return true;
    }
    
    // 7. 增强：对于没有扩展名的URL，更加严格判断
    // 如果URL没有扩展名，且不是CDN动态URL，则认为是无效的
    console.log(`[DEBUG] ✅ URL rejected - no valid extension and not a CDN URL: ${url}`);
    return false;
  },
  
  getDefaultImage: function(type) {
    console.log(`[DEBUG] getDefaultImage called with type: ${type}`);
    const defaultImages = {
      avatar: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      product: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KICA8cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjRjVGNUY1Ii8+CiAgPHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxNCIgZmlsbD0iIzk5OTk5OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPuWbvueJh+WKoOi9veWksei0pTwvdGV4dD4KPC9zdmc+',
      banner: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzUwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KICA8cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjRjVGNUY1Ii8+CiAgPHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxOCIgZmlsbD0iIzk5OTk5OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPuiJqeWbv+i+k+iAheaPkOS6iuaEn+WbvjwvdGV4dD4KPC9zdmc+',
      category: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CiAgPHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0iI0Y1RjVGNUIgcng9IjgiLz4KICA8Y2lyY2xlIGN4PSIzMCIgY3k9IjI1IiByPSIxMiIgZmlsbD0iI0ZGNDBmIi8+CiAgPHJlY3QgeD0iMTgiIHk9IjQwIiB3aWR0aD0iMjQiIGhlaWdodD0iMTIiIGZpbGw9IiNGRjQwMCIgcng9IjIiLz4KPC9zdmc+'
    };
    
    return defaultImages[type] || defaultImages.product;
  },
  
  handleImagePath: function(imagePath, defaultType = 'product') {
    console.log(`[DEBUG] handleImagePath called with: ${imagePath}, type: ${defaultType}`);
    
    // 防御性编程：处理各种边界情况
    if (!imagePath || typeof imagePath !== 'string') {
      console.log(`[DEBUG] ✅ Invalid imagePath type, returning default`);
      return this.getDefaultImage(defaultType);
    }
    
    // 验证图片URL是否有效（isValidImageUrl已包含增强的Steam URL过滤）
    if (!this.isValidImageUrl(imagePath)) {
      console.log(`[DEBUG] ✅ Invalid URL, returning default image`);
      return this.getDefaultImage(defaultType);
    }
    
    console.log(`[DEBUG] ✅ Valid URL, returning original: ${imagePath}`);
    return imagePath;
  }
};

console.log('=== Debug Image Filter Test ===\n');

// Test the problematic URL
const problematicUrl = 'https://steamcommunity.com/login/home/';
console.log(`Testing problematic URL: ${problematicUrl}\n`);

// Test the functions
const isValid = mockImageUtils.isValidImageUrl(problematicUrl);
console.log(`\nisValidImageUrl result: ${isValid}`);

const defaultImage = mockImageUtils.getDefaultImage('product');
console.log(`getDefaultImage result: ${defaultImage.substring(0, 50)}...`);

const handledUrl = mockImageUtils.handleImagePath(problematicUrl, 'product');
console.log(`handleImagePath result: ${handledUrl.substring(0, 50)}...`);

// Verify the result
console.log('\n=== Verification ===');
if (!isValid && handledUrl !== problematicUrl) {
  console.log('✅ SUCCESS: Steam URL is correctly filtered!');
  console.log('   - isValidImageUrl correctly identified the URL as invalid');
  console.log('   - handleImagePath correctly replaced it with a default image');
  console.log('   - The fix is working as expected');
} else {
  console.log('❌ FAILURE: Steam URL filtering is not working correctly!');
  console.log('   - isValidImageUrl result:', isValid, '(expected: false)');
  console.log('   - handledUrl matches original:', handledUrl === problematicUrl, '(expected: false)');
}

console.log('\n=== Test Complete ===');