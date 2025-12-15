/**
 * 评价事件管理器 - 实现实时双向同步
 * 支持评分变更事件监听和数据一致性保证
 */

class ReviewEventManager {
  constructor() {
    this.listeners = new Map(); // 事件监听器集合
    this.dataVersions = new Map(); // 数据版本控制
    this.maxRetryCount = 3; // 最大重试次数
    this.retryDelay = 1000; // 重试延迟(ms)
    
    // 初始化全局实例
    if (!global.reviewEventManager) {
      global.reviewEventManager = this;
    }
    
    return global.reviewEventManager;
  }

  /**
   * 注册事件监听器
   * @param {string} eventType - 事件类型
   * @param {string} pageId - 页面标识
   * @param {Function} callback - 回调函数
   */
  on(eventType, pageId, callback) {
    if (!this.listeners.has(eventType)) {
      this.listeners.set(eventType, new Map());
    }
    
    const eventListeners = this.listeners.get(eventType);
    eventListeners.set(pageId, callback);
    
    console.log(`[ReviewEventManager] 注册事件监听: ${eventType} - ${pageId}`);
  }

  /**
   * 移除事件监听器
   * @param {string} eventType - 事件类型
   * @param {string} pageId - 页面标识
   */
  off(eventType, pageId) {
    if (this.listeners.has(eventType)) {
      const eventListeners = this.listeners.get(eventType);
      eventListeners.delete(pageId);
      
      if (eventListeners.size === 0) {
        this.listeners.delete(eventType);
      }
      
      console.log(`[ReviewEventManager] 移除事件监听: ${eventType} - ${pageId}`);
    }
  }

  /**
   * 触发事件
   * @param {string} eventType - 事件类型
   * @param {Object} data - 事件数据
   * @param {string} sourcePageId - 触发源页面
   */
  emit(eventType, data, sourcePageId) {
    if (!this.listeners.has(eventType)) {
      return;
    }

    const eventListeners = this.listeners.get(eventType);
    const timestamp = Date.now();
    
    // 添加事件元数据
    const eventData = {
      ...data,
      _event: {
        type: eventType,
        timestamp: timestamp,
        source: sourcePageId,
        version: this.getDataVersion(data.reviewId || data.id)
      }
    };

    console.log(`[ReviewEventManager] 触发事件: ${eventType}`, {
      source: sourcePageId,
      data: eventData
    });

    // 异步广播事件，避免阻塞主线程
    setTimeout(() => {
      const listenersToCall = [];
      
      // 收集需要调用的监听器，避免在循环中调用
      eventListeners.forEach((callback, pageId) => {
        // 避免向触发源页面广播
        if (pageId !== sourcePageId) {
          listenersToCall.push({ pageId, callback });
        }
      });
      
      // 批量执行监听器调用
      listenersToCall.forEach(({ pageId, callback }) => {
        try {
          // 使用requestAnimationFrame优化性能
          if (typeof wx !== 'undefined' && wx.requestAnimationFrame) {
            wx.requestAnimationFrame(() => {
              callback(eventData);
            });
          } else {
            // 降级处理
            setTimeout(() => {
              callback(eventData);
            }, 0);
          }
        } catch (error) {
          console.error(`[ReviewEventManager] 事件处理错误: ${pageId}`, error);
        }
      });
    }, 0);
  }

  /**
   * 获取数据版本号
   * @param {string} reviewId - 评价ID
   * @returns {number}
   */
  getDataVersion(reviewId) {
    if (!this.dataVersions.has(reviewId)) {
      this.dataVersions.set(reviewId, 0);
    }
    return this.dataVersions.get(reviewId);
  }

  /**
   * 更新数据版本号
   * @param {string} reviewId - 评价ID
   */
  updateDataVersion(reviewId) {
    const currentVersion = this.getDataVersion(reviewId);
    this.dataVersions.set(reviewId, currentVersion + 1);
    console.log(`[ReviewEventManager] 更新数据版本: ${reviewId} -> v${currentVersion + 1}`);
  }

  /**
   * 触发评分变更事件
   * @param {Object} reviewData - 评价数据
   * @param {string} sourcePageId - 触发源页面
   */
  triggerRatingChange(reviewData, sourcePageId) {
    this.updateDataVersion(reviewData.id);
    this.emit('ratingChange', reviewData, sourcePageId);
  }

  /**
   * 触发评价更新事件
   * @param {Object} reviewData - 评价数据
   * @param {string} sourcePageId - 触发源页面
   */
  triggerReviewUpdate(reviewData, sourcePageId) {
    this.updateDataVersion(reviewData.id);
    this.emit('reviewUpdate', reviewData, sourcePageId);
  }

  /**
   * 同步评价数据（带重试机制）
   * @param {Object} reviewData - 评价数据
   * @param {string} targetPageId - 目标页面
   * @param {number} retryCount - 当前重试次数
   */
  syncReviewData(reviewData, targetPageId, retryCount = 0) {
    return new Promise((resolve, reject) => {
      if (!this.listeners.has('reviewUpdate')) {
        reject(new Error(`目标页面 ${targetPageId} 未注册监听器`));
        return;
      }

      const eventListeners = this.listeners.get('reviewUpdate');
      const callback = eventListeners.get(targetPageId);
      
      if (!callback) {
        reject(new Error(`目标页面 ${targetPageId} 未找到监听器`));
        return;
      }

      try {
        // 模拟网络延迟（仅在测试环境中）
        const simulateNetworkDelay = () => {
          if (typeof wx !== 'undefined' && wx.getSystemInfoSync) {
            const systemInfo = wx.getSystemInfoSync();
            // 在低性能设备上增加延迟
            if (systemInfo.platform === 'android' && systemInfo.memorySize < 4000) {
              return Math.random() * 300 + 200; // 200-500ms延迟
            }
          }
          return 0;
        };

        const delay = simulateNetworkDelay();
        
        if (delay > 0) {
          setTimeout(() => {
            callback(reviewData);
            resolve();
          }, delay);
        } else {
          callback(reviewData);
          resolve();
        }
      } catch (error) {
        if (retryCount < this.maxRetryCount) {
          console.warn(`[ReviewEventManager] 同步失败，重试 ${retryCount + 1}/${this.maxRetryCount}`, error);
          setTimeout(() => {
            this.syncReviewData(reviewData, targetPageId, retryCount + 1)
              .then(resolve)
              .catch(reject);
          }, this.retryDelay * (retryCount + 1));
        } else {
          reject(new Error(`同步失败，达到最大重试次数: ${error.message}`));
        }
      }
    });
  }

  /**
   * 获取当前活跃的页面列表
   * @returns {Array}
   */
  getActivePages() {
    const activePages = [];
    this.listeners.forEach((pageListeners, eventType) => {
      pageListeners.forEach((callback, pageId) => {
        activePages.push({
          pageId,
          eventType
        });
      });
    });
    return activePages;
  }

  /**
   * 清理无效的监听器
   */
  cleanup() {
    const now = Date.now();
    // 可以添加基于时间的清理逻辑
    console.log(`[ReviewEventManager] 当前活跃监听器: ${this.getActivePages().length}`);
  }
}

// 导出单例实例
const reviewEventManager = new ReviewEventManager();
module.exports = reviewEventManager;