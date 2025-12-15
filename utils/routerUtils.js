/**
 * 路由工具类 - 安全处理页面跳转，防止webview丢失错误
 */

class RouterUtils {
  constructor() {
    // 防抖时间间隔，增加到500ms，减少快速跳转导致的webview丢失
    this.debounceTime = 500;
    this.lastNavigateTime = 0;
    this.navigationInProgress = false;
    
    // 重试次数和间隔
    this.maxRetries = 2;
    this.retryDelay = 500;
    
    // 绑定方法到实例
    this.safeNavigateTo = this.safeNavigateTo.bind(this);
    this.safeRedirectTo = this.safeRedirectTo.bind(this);
    this.safeSwitchTab = this.safeSwitchTab.bind(this);
    this.safeNavigateBack = this.safeNavigateBack.bind(this);
  }

  /**
   * 防抖检查
   */
  isDebounced() {
    const now = Date.now();
    if (now - this.lastNavigateTime < this.debounceTime) {
      console.warn('路由操作过于频繁，已防抖');
      return true;
    }
    this.lastNavigateTime = now;
    return false;
  }

  /**
   * 安全的页面跳转 (navigateTo)
   * @param {string} url - 页面路径
   * @param {object} options - 跳转选项
   * @param {number} retryCount - 当前重试次数，内部使用，外部调用无需传入
   */
  safeNavigateTo(url, options = {}) {
    if (this.isDebounced()) return Promise.reject(new Error('防抖拦截'));
    
    if (this.navigationInProgress) {
      console.warn('有导航正在进行中，忽略新的导航请求');
      return Promise.reject(new Error('导航进行中'));
    }

    return new Promise((resolve, reject) => {
      // 检查是否为tabBar页面
      if (this.isTabBarPage(url)) {
        console.warn(`检测到tabBar页面 ${url}，自动切换为switchTab`);
        this.safeSwitchTab(url, options).then(resolve).catch(reject);
        return;
      }

      this.navigationInProgress = true;
      
      wx.navigateTo({
        url: url,
        ...options,
        success: (res) => {
          console.log(`成功跳转到: ${url}`);
          this.navigationInProgress = false;
          resolve(res);
        },
        fail: (err) => {
          this.navigationInProgress = false;
          
          // 处理导航错误，不再自动重试
          this.handleNavigationError(err, url, 'navigateTo');
          reject(err);
        }
      });
    });
  }

  /**
   * 安全的页面重定向 (redirectTo)
   * @param {string} url - 页面路径
   * @param {object} options - 跳转选项
   */
  safeRedirectTo(url, options = {}) {
    if (this.isDebounced()) return Promise.reject(new Error('防抖拦截'));

    return new Promise((resolve, reject) => {
      this.navigationInProgress = true;
      
      wx.redirectTo({
        url: url,
        ...options,
        success: (res) => {
          console.log(`成功重定向到: ${url}`);
          this.navigationInProgress = false;
          resolve(res);
        },
        fail: (err) => {
          this.navigationInProgress = false;
          this.handleNavigationError(err, url, 'redirectTo');
          reject(err);
        }
      });
    });
  }

  /**
   * 安全的Tab切换 (switchTab)
   * @param {string} url - 页面路径
   * @param {object} options - 跳转选项
   */
  safeSwitchTab(url, options = {}) {
    if (this.isDebounced()) return Promise.reject(new Error('防抖拦截'));

    return new Promise((resolve, reject) => {
      this.navigationInProgress = true;
      
      wx.switchTab({
        url: url,
        ...options,
        success: (res) => {
          console.log(`成功切换到Tab: ${url}`);
          this.navigationInProgress = false;
          resolve(res);
        },
        fail: (err) => {
          this.navigationInProgress = false;
          this.handleNavigationError(err, url, 'switchTab');
          reject(err);
        }
      });
    });
  }

  /**
   * 安全的页面返回 (navigateBack)
   * @param {number} delta - 返回层数
   * @param {object} options - 返回选项
   */
  safeNavigateBack(delta = 1, options = {}) {
    if (this.isDebounced()) return Promise.reject(new Error('防抖拦截'));

    return new Promise((resolve, reject) => {
      this.navigationInProgress = true;
      
      wx.navigateBack({
        delta: delta,
        ...options,
        success: (res) => {
          console.log(`成功返回${delta}层`);
          this.navigationInProgress = false;
          resolve(res);
        },
        fail: (err) => {
          this.navigationInProgress = false;
          console.warn('页面返回失败:', err);
          
          // 如果返回失败，尝试返回首页
          if (delta > 0) {
            this.safeSwitchTab('/pages/index/index').then(resolve).catch(reject);
          } else {
            reject(err);
          }
        }
      });
    });
  }

  /**
   * 检查是否为TabBar页面
   * @param {string} url - 页面路径
   * @returns {boolean}
   */
  isTabBarPage(url) {
    const tabBarPages = [
      '/pages/index/index',
      'pages/index/index',
      '/pages/productList/productList',
      'pages/productList/productList',
      '/pages/cart/cart',
      'pages/cart/cart',
      '/pages/profile/profile',
      'pages/profile/profile'
    ];
    
    return tabBarPages.includes(url) || tabBarPages.includes('/' + url);
  }

  /**
   * 处理导航错误
   * @param {object} err - 错误对象
   * @param {string} url - 目标URL
   * @param {string} method - 导航方法
   */
  handleNavigationError(err, url, method) {
    console.error(`${method} 跳转失败:`, err);
    
    if (err.errMsg) {
      if (err.errMsg.includes('routeDone with a webviewId') || 
          err.errMsg.includes('webviewId.*not found')) {
        console.warn('webview实例丢失，可能是快速跳转导致');
        return;
      }
      
      if (err.errMsg.includes('can not navigateTo a tabbar page')) {
        console.warn('尝试使用navigateTo跳转tabBar页面，自动切换为switchTab');
        this.safeSwitchTab(url);
        return;
      }
      
      if (err.errMsg.includes('can not switch to no-tabBar page')) {
        console.warn('尝试使用switchTab跳转非tabBar页面，自动切换为navigateTo');
        this.safeNavigateTo(url);
        return;
      }
      
      if (err.errMsg.includes('page is not found')) {
        console.warn('页面不存在:', url);
        return;
      }
      
      if (err.errMsg.includes('fail')) {
        console.warn('导航失败:', err.errMsg);
        // 不显示错误提示，避免干扰用户
        return;
      }
    }
  }

  /**
   * 智能导航 - 自动选择合适的导航方法
   * @param {string} url - 页面路径
   * @param {object} options - 选项
   */
  smartNavigate(url, options = {}) {
    if (this.isTabBarPage(url)) {
      return this.safeSwitchTab(url, options);
    } else {
      return this.safeNavigateTo(url, options);
    }
  }
}

// 创建全局单例
const routerUtils = new RouterUtils();

// 导出工具方法
module.exports = {
  safeNavigateTo: routerUtils.safeNavigateTo,
  safeRedirectTo: routerUtils.safeRedirectTo,
  safeSwitchTab: routerUtils.safeSwitchTab,
  safeNavigateBack: routerUtils.safeNavigateBack,
  smartNavigate: routerUtils.smartNavigate,
  routerUtils
};