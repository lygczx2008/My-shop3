// imagePreprocessor.js - 图片URL预处理器，在数据加载阶段彻底清理无效URL

const { handleImagePath, getDefaultImage } = require('./imageUtils');

/**
 * 图片预处理器类
 */
class ImagePreprocessor {
  constructor() {
    // Steam相关关键词列表
    this.steamKeywords = [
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
    
    // 无效URL关键词
    this.invalidKeywords = [
      'about:blank',
      'javascript:',
      'data:text/html',
      'data:text/plain',
      'mailto:',
      'tel:',
      '/login',
      '/auth',
      '/signin',
      '/sign-up',
      '/error',
      '/fail',
      '/home',
      '/index.php',
      '/index.html',
      'timeout',
      'connection',
      'failed'
    ];
  }

  /**
   * 预处理单个图片URL
   * @param {string} url 原始URL
   * @param {string} defaultType 默认图片类型
   * @return {string} 处理后的URL
   */
  preprocessImageUrl(url, defaultType = 'product') {
    if (!url || typeof url !== 'string') {
      return getDefaultImage(defaultType);
    }

    // 检查Steam关键词
    if (this.steamKeywords.some(keyword => url.toLowerCase().includes(keyword.toLowerCase()))) {
      console.log('🔴 预处理器拦截Steam URL:', url);
      return getDefaultImage(defaultType);
    }

    // 检查无效关键词
    if (this.invalidKeywords.some(keyword => url.toLowerCase().includes(keyword.toLowerCase()))) {
      console.log('🔴 预处理器拦截无效URL:', url);
      return getDefaultImage(defaultType);
    }

    // 使用现有的图片处理工具
    return handleImagePath(url, defaultType);
  }

  /**
   * 预处理商品对象数组
   * @param {Array} items 商品数组
   * @param {string} imageKey 图片字段名
   * @param {string} defaultType 默认图片类型
   * @return {Array} 处理后的商品数组
   */
  preprocessItems(items, imageKey = 'image', defaultType = 'product') {
    if (!Array.isArray(items)) {
      console.warn('预处理器：传入的不是数组', items);
      return [];
    }

    return items.map((item, index) => {
      if (!item || typeof item !== 'object') {
        console.warn(`预处理器：索引 ${index} 的项不是有效对象`, item);
        return item;
      }

      const newItem = { ...item };

      // 处理主图片
      if (newItem[imageKey]) {
        const originalImage = newItem[imageKey];
        const processedImage = this.preprocessImageUrl(originalImage, defaultType);
        
        // 记录处理结果
        if (processedImage !== originalImage) {
          console.log(`✅ 预处理器替换图片 [${index}]: ${originalImage} -> 默认图片`);
        }
        
        newItem[imageKey] = processedImage;
      }

      // 处理图片数组
      if (Array.isArray(newItem.images)) {
        newItem.images = newItem.images.map((img, imgIndex) => {
          if (typeof img === 'string') {
            return this.preprocessImageUrl(img, defaultType);
          }
          return img;
        });
      }

      // 处理缩略图
      if (newItem.thumbnail) {
        newItem.thumbnail = this.preprocessImageUrl(newItem.thumbnail, defaultType);
      }

      return newItem;
    });
  }

  /**
   * 深度预处理对象中的所有图片URL
   * @param {Object} obj 要处理的对象
   * @param {string} defaultType 默认图片类型
   * @return {Object} 处理后的对象
   */
  deepPreprocessObject(obj, defaultType = 'product') {
    if (!obj || typeof obj !== 'object') {
      return obj;
    }

    const processed = { ...obj };

    // 检查并处理所有可能的图片字段
    const imageFields = [
      'image', 'images', 'img', 'imgs', 'picture', 'pictures', 
      'photo', 'photos', 'thumbnail', 'thumbnails', 'avatar', 'avatars',
      'logo', 'logos', 'banner', 'banners', 'icon', 'icons'
    ];

    imageFields.forEach(field => {
      if (processed[field]) {
        if (Array.isArray(processed[field])) {
          processed[field] = processed[field].map(item => 
            typeof item === 'string' ? this.preprocessImageUrl(item, defaultType) : item
          );
        } else if (typeof processed[field] === 'string') {
          processed[field] = this.preprocessImageUrl(processed[field], defaultType);
        }
      }
    });

    return processed;
  }

  /**
   * 预处理购物车数据
   * @param {Array} cartItems 购物车商品数组
   * @return {Array} 处理后的购物车数组
   */
  preprocessCartItems(cartItems) {
    console.log('🛒 开始预处理购物车数据...');
    
    const processedItems = this.preprocessItems(cartItems, 'image', 'product');
    
    console.log(`✅ 购物车数据预处理完成，处理了 ${cartItems.length} 个商品`);
    
    return processedItems;
  }

  /**
   * 预处理推荐商品数据
   * @param {Array} recommendProducts 推荐商品数组
   * @return {Array} 处理后的推荐商品数组
   */
  preprocessRecommendProducts(recommendProducts) {
    console.log('🌟 开始预处理推荐商品数据...');
    
    const processedItems = this.preprocessItems(recommendProducts, 'image', 'product');
    
    console.log(`✅ 推荐商品数据预处理完成，处理了 ${recommendProducts.length} 个商品`);
    
    return processedItems;
  }

  /**
   * 预处理单个商品对象
   * @param {Object} product 商品对象
   * @return {Object} 处理后的商品对象
   */
  preprocessProduct(product) {
    console.log('📦 开始预处理单个商品数据...');
    
    const processedProduct = this.deepPreprocessObject(product, 'product');
    
    console.log('✅ 单个商品数据预处理完成');
    
    return processedProduct;
  }

  /**
   * 获取预处理统计信息
   * @return {Object} 统计信息
   */
  getStats() {
    return {
      steamKeywordsCount: this.steamKeywords.length,
      invalidKeywordsCount: this.invalidKeywords.length,
      steamKeywords: [...this.steamKeywords],
      invalidKeywords: [...this.invalidKeywords]
    };
  }

  /**
   * 添加自定义Steam关键词
   * @param {string|Array} keywords 要添加的关键词
   */
  addSteamKeywords(keywords) {
    const newKeywords = Array.isArray(keywords) ? keywords : [keywords];
    newKeywords.forEach(keyword => {
      if (typeof keyword === 'string' && !this.steamKeywords.includes(keyword)) {
        this.steamKeywords.push(keyword);
        console.log(`➕ 添加Steam关键词: ${keyword}`);
      }
    });
  }

  /**
   * 添加自定义无效关键词
   * @param {string|Array} keywords 要添加的关键词
   */
  addInvalidKeywords(keywords) {
    const newKeywords = Array.isArray(keywords) ? keywords : [keywords];
    newKeywords.forEach(keyword => {
      if (typeof keyword === 'string' && !this.invalidKeywords.includes(keyword)) {
        this.invalidKeywords.push(keyword);
        console.log(`➕ 添加无效关键词: ${keyword}`);
      }
    });
  }
}

// 创建全局实例
const imagePreprocessor = new ImagePreprocessor();

// 导出工具函数
module.exports = {
  ImagePreprocessor,
  imagePreprocessor,
  
  // 便捷函数
  preprocessImageUrl: (url, defaultType) => 
    imagePreprocessor.preprocessImageUrl(url, defaultType),
    
  preprocessItems: (items, imageKey, defaultType) => 
    imagePreprocessor.preprocessItems(items, imageKey, defaultType),
    
  deepPreprocessObject: (obj, defaultType) => 
    imagePreprocessor.deepPreprocessObject(obj, defaultType),
    
  preprocessCartItems: (cartItems) => 
    imagePreprocessor.preprocessCartItems(cartItems),
    
  preprocessRecommendProducts: (recommendProducts) => 
    imagePreprocessor.preprocessRecommendProducts(recommendProducts),
    
  preprocessProduct: (product) => 
    imagePreprocessor.preprocessProduct(product),
    
  getStats: () => imagePreprocessor.getStats(),
    
  addSteamKeywords: (keywords) => imagePreprocessor.addSteamKeywords(keywords),
  
  addInvalidKeywords: (keywords) => imagePreprocessor.addInvalidKeywords(keywords)
};