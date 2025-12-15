/**
 * 系统错误处理机制
 * 提供统一的错误处理、日志记录和用户友好提示
 */

class ErrorHandler {
  constructor() {
    // 错误日志存储
    this.errorLogs = [];
    // 最大日志数量
    this.maxLogSize = 100;
    // 错误类型映射
    this.errorTypes = {
      NETWORK: '网络错误',
      DATABASE: '数据库错误', 
      VALIDATION: '数据验证错误',
      PERMISSION: '权限错误',
      SYSTEM: '系统错误',
      USER_ACTION: '用户操作错误'
    };
    // 用户友好提示
    this.userMessages = {
      NETWORK: '网络连接异常，请检查网络后重试',
      DATABASE: '数据操作失败，请稍后重试',
      VALIDATION: '输入数据有误，请检查后重新提交',
      PERMISSION: '操作权限不足，请联系管理员',
      SYSTEM: '系统繁忙，请稍后重试',
      USER_ACTION: '操作失败，请检查操作步骤'
    };
  }

  /**
   * 记录错误日志
   * @param {string} type 错误类型
   * @param {Error|string} error 错误对象或错误信息
   * @param {string} context 错误上下文
   * @param {Object} additionalInfo 额外信息
   */
  logError(type, error, context = '', additionalInfo = {}) {
    const errorLog = {
      id: Date.now() + Math.random(),
      timestamp: new Date().toISOString(),
      type: type,
      message: error instanceof Error ? error.message : error,
      stack: error instanceof Error ? error.stack : null,
      context: context,
      additionalInfo: additionalInfo,
      userAgent: this._getUserAgent(),
      sessionId: this._getSessionId()
    };

    // 添加到日志数组
    this.errorLogs.unshift(errorLog);
    
    // 限制日志数量
    if (this.errorLogs.length > this.maxLogSize) {
      this.errorLogs = this.errorLogs.slice(0, this.maxLogSize);
    }

    // 控制台输出详细错误信息
    console.error('【错误日志】', {
      类型: this.errorTypes[type] || type,
      信息: errorLog.message,
      上下文: context,
      时间: errorLog.timestamp,
      堆栈: errorLog.stack,
      额外信息: additionalInfo
    });

    // 如果是微信小程序环境，记录到云数据库
    if (typeof wx !== 'undefined') {
      this._logToCloud(errorLog);
    }

    return errorLog;
  }

  /**
   * 显示用户友好提示
   * @param {string} type 错误类型
   * @param {string} customMessage 自定义消息
   */
  showUserMessage(type, customMessage = null) {
    const message = customMessage || this.userMessages[type] || '操作失败，请重试';
    
    // 根据环境选择提示方式
    if (typeof wx !== 'undefined') {
      // 微信小程序
      wx.showToast({
        title: message,
        icon: 'none',
        duration: 3000
      });
    } else {
      // 浏览器环境
      alert(message);
    }
  }

  /**
   * 处理错误的完整流程
   * @param {string} type 错误类型
   * @param {Error|string} error 错误对象
   * @param {string} context 错误上下文
   * @param {string} customMessage 自定义用户消息
   * @param {Object} additionalInfo 额外信息
   */
  handleError(type, error, context = '', customMessage = null, additionalInfo = {}) {
    // 记录错误
    const errorLog = this.logError(type, error, context, additionalInfo);
    
    // 显示用户友好提示
    this.showUserMessage(type, customMessage);
    
    // 触发错误事件，通知其他组件
    this._triggerErrorEvent(errorLog);
    
    return errorLog;
  }

  /**
   * 获取错误日志
   * @param {number} limit 限制数量
   * @param {string} type 按类型过滤
   */
  getErrorLogs(limit = 50, type = null) {
    let logs = this.errorLogs;
    
    if (type) {
      logs = logs.filter(log => log.type === type);
    }
    
    return logs.slice(0, limit);
  }

  /**
   * 清空错误日志
   */
  clearErrorLogs() {
    this.errorLogs = [];
    console.log('错误日志已清空');
  }

  /**
   * 导出错误日志
   */
  exportErrorLogs() {
    const logData = {
      exportTime: new Date().toISOString(),
      totalLogs: this.errorLogs.length,
      logs: this.errorLogs
    };
    
    console.log('错误日志导出:', logData);
    return logData;
  }

  /**
   * 网络请求错误处理
   * @param {Object} response 响应对象
   * @param {string} apiCall API调用信息
   */
  handleNetworkError(response, apiCall = '') {
    let errorType = 'NETWORK';
    let errorMessage = '网络请求失败';
    
    if (response.statusCode === 401) {
      errorType = 'PERMISSION';
      errorMessage = '未授权访问';
    } else if (response.statusCode === 403) {
      errorType = 'PERMISSION';
      errorMessage = '权限不足';
    } else if (response.statusCode === 404) {
      errorMessage = '请求的资源不存在';
    } else if (response.statusCode >= 500) {
      errorType = 'SYSTEM';
      errorMessage = '服务器内部错误';
    }
    
    return this.handleError(
      errorType,
      new Error(errorMessage),
      `API调用: ${apiCall}`,
      null,
      {
        statusCode: response.statusCode,
        data: response.data
      }
    );
  }

  /**
   * 数据库操作错误处理
   * @param {Error} error 数据库错误
   * @param {string} operation 操作类型
   * @param {Object} query 查询条件
   */
  handleDatabaseError(error, operation = '', query = {}) {
    return this.handleError(
      'DATABASE',
      error,
      `数据库操作: ${operation}`,
      null,
      { query: query }
    );
  }

  /**
   * 表单验证错误处理
   * @param {Array} errors 验证错误数组
   * @param {Object} formData 表单数据
   */
  handleValidationError(errors, formData = {}) {
    const errorMessages = errors.map(err => err.message).join('; ');
    return this.handleError(
      'VALIDATION',
      new Error(errorMessages),
      '表单验证',
      null,
      { errors: errors, formData: formData }
    );
  }

  /**
   * 获取用户代理信息
   */
  _getUserAgent() {
    if (typeof wx !== 'undefined') {
      return `微信小程序 ${wx.getSystemInfoSync().system}`;
    }
    return navigator.userAgent || '未知浏览器';
  }

  /**
   * 获取会话ID
   */
  _getSessionId() {
    if (typeof wx !== 'undefined') {
      return wx.getStorageSync('sessionId') || this._generateSessionId();
    }
    return sessionStorage.getItem('sessionId') || this._generateSessionId();
  }

  /**
   * 生成会话ID
   */
  _generateSessionId() {
    const sessionId = 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    
    if (typeof wx !== 'undefined') {
      wx.setStorageSync('sessionId', sessionId);
    } else {
      sessionStorage.setItem('sessionId', sessionId);
    }
    
    return sessionId;
  }

  /**
   * 记录到云数据库（微信小程序）
   */
  _logToCloud(errorLog) {
    try {
      const db = wx.cloud.database();
      db.collection('error_logs').add({
        data: errorLog
      }).catch(err => {
        console.warn('错误日志上传到云端失败:', err);
      });
    } catch (err) {
      console.warn('云数据库初始化失败:', err);
    }
  }

  /**
   * 触发错误事件
   */
  _triggerErrorEvent(errorLog) {
    if (typeof document !== 'undefined') {
      const event = new CustomEvent('systemError', {
        detail: errorLog
      });
      document.dispatchEvent(event);
    }
  }
}

// 创建全局错误处理器实例
const errorHandler = new ErrorHandler();

// 全局错误捕获
if (typeof window !== 'undefined') {
  window.addEventListener('error', (event) => {
    errorHandler.handleError(
      'SYSTEM',
      event.error || new Error(event.message),
      '全局JavaScript错误'
    );
  });

  window.addEventListener('unhandledrejection', (event) => {
    errorHandler.handleError(
      'SYSTEM',
      event.reason || new Error('未处理的Promise拒绝'),
      '未处理的Promise拒绝'
    );
  });
}

// 导出错误处理器
module.exports = errorHandler;