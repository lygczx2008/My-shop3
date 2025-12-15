/**
 * 系统管理器
 * 整合错误处理、撤销管理和样式恢复功能
 * 提供统一的系统管理接口
 */

const errorHandler = require('./errorHandler.js');
const undoManager = require('./undoManager.js');
const styleRestorer = require('./styleRestorer.js');

class SystemManager {
  constructor() {
    this.errorHandler = errorHandler;
    this.undoManager = undoManager;
    this.styleRestorer = styleRestorer;
    this.isInitialized = false;
    this.config = {
      enableErrorLogging: true,
      enableUndoHistory: true,
      enableStyleRestore: true,
      maxHistorySize: 50,
      autoSaveInterval: 30000 // 30秒
    };
    this.autoSaveTimer = null;
  }

  /**
   * 初始化系统
   * @param {Object} config 配置选项
   */
  initialize(config = {}) {
    try {
      // 合并配置
      this.config = { ...this.config, ...config };

      // 初始化各个子系统
      this._initializeErrorHandler();
      this._initializeUndoManager();
      this._initializeStyleRestorer();

      // 启动自动保存
      if (this.config.autoSaveInterval > 0) {
        this.startAutoSave();
      }

      // 监听系统事件
      this._setupEventListeners();

      this.isInitialized = true;
      console.log('系统管理器初始化完成');

      return true;

    } catch (error) {
      console.error('系统初始化失败:', error);
      this.errorHandler.handleError('SYSTEM', error, '系统管理器初始化');
      return false;
    }
  }

  /**
   * 执行带错误处理和撤销支持的操作
   * @param {Function} operation 操作函数
   * @param {Object} metadata 操作元数据
   */
  executeOperation(operation, metadata = {}) {
    if (!this.isInitialized) {
      throw new Error('系统未初始化');
    }

    const startTime = Date.now();
    
    try {
      // 创建撤销函数
      const undoFunction = this._createUndoFunction(metadata);
      
      // 执行操作
      const result = this.undoManager.execute(
        operation,
        undoFunction,
        metadata
      );

      const duration = Date.now() - startTime;
      console.log(`操作执行完成，耗时: ${duration}ms`);

      return result;

    } catch (error) {
      this.errorHandler.handleError(
        'USER_ACTION',
        error,
        metadata.description || '用户操作',
        null,
        { duration: Date.now() - startTime }
      );
      throw error;
    }
  }

  /**
   * 撤销操作
   * @param {number} steps 撤销步数
   */
  undo(steps = 1) {
    try {
      const results = this.undoManager.undo(steps);
      
      // 恢复对应的样式
      if (this.config.enableStyleRestore) {
        this.styleRestorer.restoreOriginalStyles('.manual-item');
        this.styleRestorer.restoreOriginalStyles('.status-text');
      }

      return results;

    } catch (error) {
      this.errorHandler.handleError('SYSTEM', error, '撤销操作');
      throw error;
    }
  }

  /**
   * 重做操作
   * @param {number} steps 重做步数
   */
  redo(steps = 1) {
    try {
      return this.undoManager.redo(steps);
    } catch (error) {
      this.errorHandler.handleError('SYSTEM', error, '重做操作');
      throw error;
    }
  }

  /**
   * 保存当前状态
   * @param {string} description 状态描述
   */
  saveState(description = '') {
    try {
      const timestamp = Date.now();
      const state = {
        timestamp,
        description,
        errorLogs: this.errorHandler.getErrorLogs(),
        undoHistory: this.undoManager.getHistory(),
        styleSnapshot: this.styleRestorer.createStyleSnapshot(`state_${timestamp}`)
      };

      console.log(`保存系统状态: ${description}`);
      return state;

    } catch (error) {
      this.errorHandler.handleError('SYSTEM', error, '保存状态');
      return null;
    }
  }

  /**
   * 恢复状态
   * @param {Object} state 状态对象
   */
  restoreState(state) {
    try {
      // 恢复样式
      if (state.styleSnapshot) {
        this.styleRestorer.restoreStyleSnapshot(state.styleSnapshot.name);
      }

      // 恢复撤销历史（谨慎操作）
      if (state.undoHistory) {
        // 这里需要根据具体需求实现
        console.log('恢复撤销历史:', state.undoHistory.length);
      }

      console.log(`恢复系统状态: ${state.description}`);
      return true;

    } catch (error) {
      this.errorHandler.handleError('SYSTEM', error, '恢复状态');
      return false;
    }
  }

  /**
   * 重置系统到初始状态
   */
  resetSystem() {
    try {
      // 清空错误日志
      this.errorHandler.clearErrorLogs();

      // 清空操作历史
      this.undoManager.clearHistory();

      // 重置样式
      this.styleRestorer.resetAllStyles();

      console.log('系统已重置到初始状态');
      return true;

    } catch (error) {
      this.errorHandler.handleError('SYSTEM', error, '重置系统');
      return false;
    }
  }

  /**
   * 获取系统状态
   */
  getSystemStatus() {
    return {
      isInitialized: this.isInitialized,
      config: this.config,
      errorCount: this.errorHandler.errorLogs.length,
      undoHistory: this.undoManager.getCurrentState(),
      styleSnapshots: this.styleRestorer.getStyleHistory().length,
      lastError: this.errorHandler.errorLogs[0] || null
    };
  }

  /**
   * 生成系统报告
   */
  generateReport() {
    const status = this.getSystemStatus();
    
    const report = {
      timestamp: new Date().toISOString(),
      status: status,
      performance: this._getPerformanceMetrics(),
      errors: {
        total: status.errorCount,
        recent: this.errorHandler.getErrorLogs(10),
        byType: this._getErrorDistribution()
      },
      operations: {
        total: status.undoHistory.historyLength,
        recent: this.undoManager.getHistory(10),
        canUndo: status.undoHistory.canUndo,
        canRedo: status.undoHistory.canRedo
      },
      styles: {
        snapshots: this.styleRestorer.getStyleHistory(),
        browserCompatibility: this._getBrowserCompatibility()
      }
    };

    return report;
  }

  /**
   * 启动自动保存
   */
  startAutoSave() {
    if (this.autoSaveTimer) {
      clearInterval(this.autoSaveTimer);
    }

    this.autoSaveTimer = setInterval(() => {
      this.saveState('自动保存');
    }, this.config.autoSaveInterval);

    console.log('自动保存已启动');
  }

  /**
   * 停止自动保存
   */
  stopAutoSave() {
    if (this.autoSaveTimer) {
      clearInterval(this.autoSaveTimer);
      this.autoSaveTimer = null;
    }
    console.log('自动保存已停止');
  }

  /**
   * 销毁系统
   */
  destroy() {
    this.stopAutoSave();
    
    // 保存最终状态
    this.saveState('系统销毁前保存');
    
    this.isInitialized = false;
    console.log('系统管理器已销毁');
  }

  // 私有方法

  _initializeErrorHandler() {
    if (this.config.enableErrorLogging) {
      console.log('错误处理器已启用');
    }
  }

  _initializeUndoManager() {
    if (this.config.enableUndoHistory) {
      this.undoManager.maxHistorySize = this.config.maxHistorySize;
      console.log('撤销管理器已启用');
    }
  }

  _initializeStyleRestorer() {
    if (this.config.enableStyleRestore) {
      // 保存当前页面的初始样式
      setTimeout(() => {
        this.styleRestorer.createStyleSnapshot('initial');
      }, 1000);
      console.log('样式恢复器已启用');
    }
  }

  _setupEventListeners() {
    if (typeof document !== 'undefined') {
      // 监听样式变化
      const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          if (mutation.type === 'attributes' && mutation.attributeName === 'style') {
            // 可以在这里记录样式变化
          }
        });
      });

      observer.observe(document.body, {
        attributes: true,
        subtree: true,
        attributeFilter: ['style', 'class']
      });
    }
  }

  _createUndoFunction(metadata) {
    return () => {
      // 根据操作类型创建对应的撤销函数
      switch (metadata.type) {
        case 'STYLE_CHANGE':
          return this.styleRestorer.restoreOriginalStyles(metadata.target);
        case 'DATA_CHANGE':
          // 数据变化的撤销需要在具体实现中处理
          return Promise.resolve(true);
        default:
          return Promise.resolve(true);
      }
    };
  }

  _getPerformanceMetrics() {
    if (typeof performance !== 'undefined') {
      const navigation = performance.getEntriesByType('navigation')[0];
      if (navigation) {
        return {
          loadTime: navigation.loadEventEnd - navigation.loadEventStart,
          domContentLoaded: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
          firstPaint: navigation.responseEnd - navigation.requestStart
        };
      }
    }
    return {};
  }

  _getErrorDistribution() {
    const errors = this.errorHandler.getErrorLogs(100);
    const distribution = {};
    
    errors.forEach(error => {
      distribution[error.type] = (distribution[error.type] || 0) + 1;
    });
    
    return distribution;
  }

  _getBrowserCompatibility() {
    const compat = {};
    const testProperties = ['display', 'transform', 'flex', 'grid'];
    
    testProperties.forEach(prop => {
      const result = this.styleRestorer.checkBrowserCompatibility(prop, 'flex');
      compat[prop] = result.isSupported;
    });
    
    return compat;
  }
}

// 创建全局系统管理器实例
const systemManager = new SystemManager();

// 导出系统管理器
module.exports = systemManager;