/**
 * 错误监控和恢复工具
 * 专门处理webview丢失等路由相关错误
 */

class ErrorMonitor {
  constructor() {
    this.errorCounts = new Map();
    this.maxErrors = 3;
    this.resetTime = 60000; // 1分钟重置
    this.isMonitoring = false;
    
    this.startMonitoring();
  }

  /**
   * 开始监控错误
   */
  startMonitoring() {
    if (this.isMonitoring) return;
    
    this.isMonitoring = true;
    console.log('错误监控已启动');
  }

  /**
   * 记录错误
   */
  recordError(errorType, errorMsg) {
    const key = `${errorType}:${errorMsg}`;
    const current = this.errorCounts.get(key) || { count: 0, lastTime: 0 };
    
    const now = Date.now();
    if (now - current.lastTime > this.resetTime) {
      // 超过重置时间，重置计数
      current.count = 0;
    }
    
    current.count++;
    current.lastTime = now;
    this.errorCounts.set(key, current);
    
    console.warn(`错误记录: ${key}, 计数: ${current.count}`);
    
    // 如果错误次数过多，触发恢复机制
    if (current.count >= this.maxErrors) {
      this.triggerRecovery(errorType, errorMsg);
    }
  }

  /**
   * 触发恢复机制
   */
  triggerRecovery(errorType, errorMsg) {
    console.warn(`触发恢复机制: ${errorType} - ${errorMsg}`);
    
    if (errorMsg.includes('webviewId') || errorMsg.includes('routeDone')) {
      this.recoverFromWebViewError();
    } else if (errorMsg.includes('navigateTo:fail')) {
      this.recoverFromNavigationError();
    }
  }

  /**
   * 从webview错误中恢复
   */
  recoverFromWebViewError() {
    console.log('开始从webview错误中恢复...');
    
    // 显示友好提示
    wx.showToast({
      title: '页面异常，正在恢复...',
      icon: 'none',
      duration: 1500
    });
    
    // 延迟跳转到首页，重新初始化
    setTimeout(() => {
      try {
        const pages = getCurrentPages();
        const currentPage = pages[pages.length - 1];
        
        if (currentPage && typeof currentPage.reinitialize === 'function') {
          // 如果当前页面有重新初始化方法
          currentPage.reinitialize();
        } else {
          // 否则跳转到首页
          wx.switchTab({
            url: '/pages/index/index',
            fail: () => {
              console.error('恢复失败，无法跳转到首页');
              wx.showToast({
                title: '恢复失败，请重启小程序',
                icon: 'none',
                duration: 3000
              });
            }
          });
        }
      } catch (error) {
        console.error('恢复过程中发生错误:', error);
      }
    }, 2000);
  }

  /**
   * 从导航错误中恢复
   */
  recoverFromNavigationError() {
    console.log('开始从导航错误中恢复...');
    
    // 显示友好提示
    wx.showToast({
      title: '导航异常，请重试',
      icon: 'none',
      duration: 1500
    });
  }

  /**
   * 清理错误记录
   */
  clearErrorRecords() {
    this.errorCounts.clear();
    console.log('错误记录已清理');
  }

  /**
   * 获取错误统计
   */
  getErrorStats() {
    return Object.fromEntries(this.errorCounts);
  }
}

// 创建全局实例
const errorMonitor = new ErrorMonitor();

module.exports = {
  errorMonitor
};