// imageErrorHandler.js - 图片加载错误统一处理工具

const { handleImagePath, getDefaultImage } = require('./imageUtils');

/**
 * 图片加载错误处理器类
 */
class ImageErrorHandler {
  constructor() {
    this.errorCounts = {};
    this.maxRetryCount = 3;
  }

  /**
   * 处理图片加载错误
   * @param {Object} event 错误事件对象
   * @param {Function} callback 回调函数
   * @param {string} defaultType 默认图片类型
   * @param {string} context 上下文信息（用于日志）
   */
  handleImageError(event, callback, defaultType = 'product', context = '') {
    try {
      const { index, url } = event.currentTarget.dataset;
      const failedUrl = url || event.detail.src;
      
      // 记录错误
      this.logError(failedUrl, context, index);
      
      // 强制使用默认图片
      const defaultImage = getDefaultImage(defaultType);
      
      // 调用回调更新数据
      if (typeof callback === 'function') {
        callback(index, defaultImage, failedUrl);
      }
      
      return defaultImage;
      
    } catch (error) {
      console.error('图片错误处理器出错:', error);
      return getDefaultImage(defaultType);
    }
  }

  /**
   * 处理图片加载成功
   * @param {Object} event 加载成功事件对象
   * @param {Function} callback 回调函数
   * @param {string} defaultType 默认图片类型
   * @param {string} context 上下文信息
   */
  handleImageLoad(event, callback, defaultType = 'product', context = '') {
    try {
      const { index, url } = event.currentTarget.dataset;
      const loadedUrl = url || event.detail.src;
      
      // 验证加载成功的URL
      const processedUrl = handleImagePath(loadedUrl, defaultType);
      
      // 检查是否还是Steam URL（双重保险）
      if (this.isSteamUrl(processedUrl)) {
        console.log(`🔴 ${context}: 加载成功后仍检测到Steam URL，强制替换:`, processedUrl);
        const defaultImage = getDefaultImage(defaultType);
        
        if (typeof callback === 'function') {
          callback(index, defaultImage, processedUrl);
        }
        
        return defaultImage;
      }
      
      // 正常加载成功，使用处理后的URL
      if (typeof callback === 'function') {
        callback(index, processedUrl, loadedUrl);
      }
      
      return processedUrl;
      
    } catch (error) {
      console.error('图片加载成功处理出错:', error);
      return getDefaultImage(defaultType);
    }
  }

  /**
   * 检查是否为Steam相关URL
   * @param {string} url 图片URL
   * @return {boolean}
   */
  isSteamUrl(url) {
    if (!url || typeof url !== 'string') return false;
    
    const steamPatterns = [
      /steamcommunity\.com/i,
      /steampowered\.com/i,
      /steamcdn\.akamaihd\.net/i,
      /steamuserimages\.akamaihd\.net/i,
      // 新增：更严格的Steam URL检测
      /.*steam.*/i,         // 任何包含steam的URL
      /.*community.*/i,     // 任何包含community的URL
      /.*login.*/i,         // 任何包含login的URL
      /community.*login/i,   // 任何包含community和login的URL
      /login\/home\/?$/i     // 精确匹配/login/home路径
    ];
    
    // 额外字符串匹配
    const steamKeywords = [
      'steamcommunity.com/login/home',
      'steamcommunity.com/login',
      'steamcommunity.com',
      'steampowered.com',
      'steamcdn',
      'steamuserimages',
      'steamcommunity',
      'login/home',
      'steam',
      'community',
      'login'
    ];
    
    return steamPatterns.some(pattern => pattern.test(url)) || 
           steamKeywords.some(keyword => url.includes(keyword));
  }

  /**
   * 记录错误信息
   * @param {string} url 失败的URL
   * @param {string} context 上下文
   * @param {number} index 索引
   */
  logError(url, context, index) {
    const errorKey = `${context}_${index}`;
    this.errorCounts[errorKey] = (this.errorCounts[errorKey] || 0) + 1;
    
    console.log(`🔴 ${context}: 图片加载失败 [${this.errorCounts[errorKey]}]`);
    console.log(`   失败URL: ${url}`);
    console.log(`   数据索引: ${index}`);
    
    // 如果是Steam URL，特别标记
    if (this.isSteamUrl(url)) {
      console.log(`   ⚠️ 检测到Steam URL，已正确拦截`);
    }
  }

  /**
   * 预处理图片数组，确保所有图片URL有效
   * @param {Array} items 项目数组
   * @param {string} imageKey 图片字段名
   * @param {string} defaultType 默认图片类型
   * @return {Array} 处理后的数组
   */
  preprocessImages(items, imageKey = 'image', defaultType = 'product') {
    if (!Array.isArray(items)) return items;
    
    return items.map((item, index) => {
      if (!item || typeof item !== 'object') return item;
      
      const newItem = { ...item };
      let imageUrl = item[imageKey];
      
      // 处理单个图片
      if (imageUrl) {
        const processedUrl = handleImagePath(imageUrl, defaultType);
        newItem[imageKey] = processedUrl;
        
        // 记录Steam URL的替换
        if (this.isSteamUrl(imageUrl) && !this.isSteamUrl(processedUrl)) {
          console.log(`✅ 预处理替换Steam URL [${index}]: ${imageUrl} -> ${processedUrl}`);
        }
      }
      
      // 处理图片数组
      if (Array.isArray(item.images)) {
        newItem.images = item.images.map(img => handleImagePath(img, defaultType));
      }
      
      return newItem;
    });
  }

  /**
   * 获取错误统计
   * @return {Object} 错误统计信息
   */
  getErrorStats() {
    const totalErrors = Object.values(this.errorCounts).reduce((sum, count) => sum + count, 0);
    const uniqueUrls = Object.keys(this.errorCounts).length;
    
    return {
      totalErrors,
      uniqueUrls,
      errorCounts: { ...this.errorCounts }
    };
  }

  /**
   * 重置错误计数
   */
  resetErrorCounts() {
    this.errorCounts = {};
    console.log('📊 图片错误统计已重置');
  }
}

// 创建全局实例
const imageErrorHandler = new ImageErrorHandler();

// 导出工具函数
module.exports = {
  ImageErrorHandler,
  imageErrorHandler,
  
  // 便捷函数
  handleImageError: (event, callback, defaultType, context) => 
    imageErrorHandler.handleImageError(event, callback, defaultType, context),
    
  handleImageLoad: (event, callback, defaultType, context) => 
    imageErrorHandler.handleImageLoad(event, callback, defaultType, context),
    
  preprocessImages: (items, imageKey, defaultType) => 
    imageErrorHandler.preprocessImages(items, imageKey, defaultType),
    
  isSteamUrl: (url) => imageErrorHandler.isSteamUrl(url),
    
  getErrorStats: () => imageErrorHandler.getErrorStats(),
    
  resetErrorCounts: () => imageErrorHandler.resetErrorCounts()
};