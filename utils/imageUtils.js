// imageUtils.js - 图片处理工具函数

/**
 * 验证图片URL是否有效
 * @param {string} url 图片URL
 * @return {boolean} 是否为有效的图片URL
 */
function isValidImageUrl(url) {
  if (!url || typeof url !== 'string') return false;
  
  // 1. 首先检查是否为Steam URL，优先排除所有Steam相关URL
  // 增强匹配：处理各种可能的Steam URL变体
  const steamPatterns = [
    /steamcommunity\.com/i,
    /steampowered\.com/i,
    /steamcdn\.akamaihd\.net/i,
    /steamuserimages\.akamaihd\.net/i,
    // 增强拦截模式：更严格的Steam URL检测
    /steam.*community/i,
    /steam.*cdn/i,
    /steam.*images/i,
    /login\/home/i,  // 专门拦截登录主页错误
    /steamcommunity/i,    // 任何包含steamcommunity的URL
    // 新增：更严格的Steam域名检测
    /.*steam.*\.com/i,    // 任何包含steam和.com的URL
    /.*steam.*/i,         // 任何包含steam的URL（更严格）
    /community.*login/i,   // 任何包含community和login的URL
    /\/login\/home\/?$/i  // 精确匹配/login/home路径
  ];
  
  if (steamPatterns.some(pattern => pattern.test(url))) {
    console.log('检测到Steam相关URL，直接标记为无效:', url);
    return false;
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
    /steamcommunity\.com\/home/i,
    /steamcommunity\.com/i,  // 任何steamcommunity域名
    /steampowered\.com/i,
    /steamcdn/i,
    // 增强：排除连接超时和失败页面
    /timeout/i,
    /connection/i,
    /failed/i,
    // 增强：排除任何非图片的页面路径
    /\/login\/home$/i  // 专门匹配steamcommunity.com/login/home
  ];
  
  // 检查是否匹配无效URL模式
  if (invalidPatterns.some(pattern => pattern.test(url))) {
    console.log('检测到无效URL模式，标记为无效:', url);
    return false;
  }
  
  // 检查是否为有效的图片URL
  // 1. 数据URL (base64)
  if (validMimeTypes.test(url)) {
    return true;
  }
  
  // 2. 带有效扩展名的URL
  if (validExtensions.test(url)) {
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
    return true;
  }
  
  // 7. 增强：对于没有扩展名的URL，更加严格判断
  // 如果URL没有扩展名，且不是CDN动态URL，则认为是无效的
  console.log('URL没有有效扩展名且不是CDN动态URL，标记为无效:', url);
  return false;
}

/**
 * 处理图片路径，确保使用有效的图片
 * @param {string} imagePath 原始图片路径
 * @param {string} defaultType 默认图片类型 (avatar, product, banner, category)
 * @return {string} 处理后的图片路径
 */
function handleImagePath(imagePath, defaultType = 'product') {
  // 防御性编程：处理各种边界情况
  if (!imagePath || typeof imagePath !== 'string') {
    return getDefaultImage(defaultType);
  }
  
  // 最终防线：直接检查是否为Steam URL，确保100%拦截
  // 这是最后的安全保障，确保任何Steam相关URL都无法通过
  const steamPatterns = [
    /steamcommunity\.com/i,
    /steampowered\.com/i,
    /steamcdn\.akamaihd\.net/i,
    /steamuserimages\.akamaihd\.net/i,
    // 增强最终防线：更严格的Steam相关拦截
    /steamcommunity/i,
    /steam.*login/i,
    /login\/home/i,
    /community/i,
    // 新增：更严格的最终防线
    /.*steam.*/i,         // 任何包含steam的URL
    /.*community.*/i,     // 任何包含community的URL
    /.*login.*/i          // 任何包含login的URL
  ];
  
  // 额外检查：直接字符串匹配，防止任何遗漏
  const steamKeywords = [
    'steamcommunity.com/login/home',
    'steamcommunity.com/login',
    'steamcommunity.com',
    'steampowered.com',
    'steamcdn',
    'steamuserimages',
    // 新增：更全面的关键词检测
    'steamcommunity',
    'login/home',
    'steam',
    'community',
    'login'
  ];
  
  if (steamPatterns.some(pattern => pattern.test(imagePath)) || 
      steamKeywords.some(keyword => imagePath.includes(keyword))) {
    console.log('🔴 最终防线：检测到Steam URL，强制替换为默认图片:', imagePath);
    return getDefaultImage(defaultType);
  }
  
  // 验证图片URL是否有效（isValidImageUrl已包含增强的Steam URL过滤）
  if (!isValidImageUrl(imagePath)) {
    console.log('检测到无效的图片URL，替换为默认图片:', imagePath);
    return getDefaultImage(defaultType);
  }
  
  return imagePath;
}

/**
 * 获取默认图片URL
 * @param {string} type 图片类型
 * @return {string} 默认图片URL
 */
function getDefaultImage(type) {
  // 深灰色替代图像，清晰传达"无图片可用"状态
  const darkGrayPlaceholder = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KICA8cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjNzc3Nzc3Ii8+CiAgPHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxNCIgZmlsbD0iIzMzMzMzMyIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZGlyPSJ1cmwoI2xpbmVhcikiPlx0IHBhZGRpbmdcbjwvdGV4dD4KPC9zdmc+';
  
  const defaultImages = {
    avatar: darkGrayPlaceholder,
    product: darkGrayPlaceholder,
    banner: darkGrayPlaceholder,
    category: darkGrayPlaceholder
  };
  
  return defaultImages[type] || defaultImages.product;
}

/**
 * 处理图片数组中的所有图片路径
 * @param {Array} items 包含图片的项数组
 * @param {string} imageKey 图片字段名
 * @param {string} defaultType 默认图片类型
 * @return {Array} 处理后的数组
 */
function handleImagesInArray(items, imageKey = 'image', defaultType = 'product') {
  if (!Array.isArray(items)) return items;
  
  return items.map(item => {
    if (typeof item === 'object' && item !== null) {
      const newItem = { ...item };
      
      // 处理单个图片
      if (newItem[imageKey]) {
        newItem[imageKey] = handleImagePath(newItem[imageKey], defaultType);
      }
      
      // 处理图片数组
      if (Array.isArray(newItem.images)) {
        newItem.images = newItem.images.map(img => 
          handleImagePath(img, defaultType)
        );
      }
      
      return newItem;
    }
    return item;
  });
}

/**
 * 轮播图尺寸验证 - 确保符合2:1比例要求
 * @param {string} imagePath 图片路径
 * @param {Function} callback 验证完成回调
 */
function validateBannerAspectRatio(imagePath, callback) {
  if (!imagePath || typeof imagePath !== 'string') {
    callback(false, '无效的图片路径');
    return;
  }

  // 获取图片信息
  wx.getImageInfo({
    src: imagePath,
    success: (res) => {
      const { width, height } = res;
      const aspectRatio = width / height;
      const targetRatio = 2; // 2:1比例
      
      // 允许5%的误差范围
      const tolerance = 0.05;
      const isValidRatio = Math.abs(aspectRatio - targetRatio) <= tolerance;
      
      if (isValidRatio) {
        callback(true, `图片比例正确: ${width}:${height} (${aspectRatio.toFixed(2)}:1)`);
      } else {
        callback(false, `图片比例不符合要求: ${width}:${height} (${aspectRatio.toFixed(2)}:1)，期望比例: 2:1`);
      }
    },
    fail: (err) => {
      console.error('获取图片信息失败:', err);
      callback(false, '无法获取图片信息，请检查图片是否有效');
    }
  });
}

/**
 * 轮播图预处理 - 自动调整图片至2:1比例
 * @param {string} imagePath 原始图片路径
 * @param {Function} callback 处理完成回调
 */
function preprocessBannerImage(imagePath, callback) {
  wx.getImageInfo({
    src: imagePath,
    success: (res) => {
      const { width, height } = res;
      const aspectRatio = width / height;
      const targetRatio = 2; // 2:1比例
      
      if (Math.abs(aspectRatio - targetRatio) <= 0.05) {
        // 比例正确，直接返回
        callback(true, imagePath, '图片比例已符合要求');
        return;
      }
      
      // 计算裁剪参数
      let newWidth, newHeight, cropX, cropY;
      
      if (aspectRatio > targetRatio) {
        // 图片太宽，需要裁剪宽度
        newHeight = height;
        newWidth = height * targetRatio;
        cropX = (width - newWidth) / 2;
        cropY = 0;
      } else {
        // 图片太高，需要裁剪高度
        newWidth = width;
        newHeight = width / targetRatio;
        cropX = 0;
        cropY = (height - newHeight) / 2;
      }
      
      // 使用canvas进行裁剪处理
      const canvasId = 'bannerCanvas';
      const ctx = wx.createCanvasContext(canvasId);
      
      // 绘制裁剪后的图片
      ctx.drawImage(imagePath, cropX, cropY, newWidth, newHeight, 0, 0, newWidth, newHeight);
      ctx.draw(false, () => {
        // 导出处理后的图片
        wx.canvasToTempFilePath({
          canvasId: canvasId,
          x: 0,
          y: 0,
          width: newWidth,
          height: newHeight,
          destWidth: newWidth,
          destHeight: newHeight,
          success: (tempFileRes) => {
            callback(true, tempFileRes.tempFilePath, `图片已自动调整至2:1比例 (${newWidth}:${newHeight})`);
          },
          fail: (err) => {
            console.error('图片处理失败:', err);
            callback(false, imagePath, '图片处理失败，将使用原始图片');
          }
        });
      });
    },
    fail: (err) => {
      console.error('获取图片信息失败:', err);
      callback(false, imagePath, '无法处理图片，将使用原始图片');
    }
  });
}

/**
 * 批量验证轮播图数组
 * @param {Array} banners 轮播图数组
 * @param {Function} callback 完成回调
 */
function validateBannerArray(banners, callback) {
  if (!Array.isArray(banners)) {
    callback(false, '轮播图数据不是数组');
    return;
  }

  let completed = 0;
  let validCount = 0;
  const results = [];
  
  banners.forEach((banner, index) => {
    if (!banner.image) {
      results.push({
        index,
        valid: false,
        message: '缺少图片路径'
      });
      completed++;
      
      if (completed === banners.length) {
        const finalResults = {
          total: banners.length,
          valid: validCount,
          invalid: banners.length - validCount,
          results
        };
        callback(finalResults);
      }
      return;
    }

    validateBannerAspectRatio(banner.image, (isValid, message) => {
      results.push({
        index,
        valid: isValid,
        message,
        imagePath: banner.image
      });
      
      if (isValid) validCount++;
      completed++;
      
      if (completed === banners.length) {
        const finalResults = {
          total: banners.length,
          valid: validCount,
          invalid: banners.length - validCount,
          results
        };
        callback(finalResults);
      }
    });
  });
}

/**
 * 图片加载错误处理函数
 * @param {Object} e 错误事件对象
 * @param {string} defaultType 默认图片类型
 */
function onImageError(e, defaultType = 'product') {
  console.log('图片加载失败:', e.detail, '使用默认图片');
  return getDefaultImage(defaultType);
}

module.exports = {
  isValidImageUrl,
  handleImagePath,
  getDefaultImage,
  handleImagesInArray,
  onImageError,
  validateBannerAspectRatio,
  preprocessBannerImage,
  validateBannerArray
};