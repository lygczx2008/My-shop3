/**
 * 任务撤销管理器
 * 提供多级回退操作和状态管理功能
 */

class UndoManager {
  constructor() {
    // 操作历史栈
    this.history = [];
    // 最大历史记录数量
    this.maxHistorySize = 50;
    // 当前指针位置
    this.currentIndex = -1;
    // 快照存储
    this.snapshots = new Map();
    // 操作类型
    this.operationTypes = {
      CREATE: '创建',
      UPDATE: '更新',
      DELETE: '删除',
      STYLE_CHANGE: '样式变更',
      DATA_CHANGE: '数据变更',
      NAVIGATION: '导航',
      UPLOAD: '上传'
    };
  }

  /**
   * 执行操作并记录到历史
   * @param {Function} operation 要执行的操作函数
   * @param {Function} undo 撤销函数
   * @param {Object} metadata 操作元数据
   */
  execute(operation, undo, metadata = {}) {
    const operationRecord = {
      id: Date.now() + Math.random(),
      timestamp: new Date().toISOString(),
      type: metadata.type || 'DATA_CHANGE',
      description: metadata.description || '',
      undo: undo,
      redo: operation,
      beforeState: metadata.beforeState || null,
      afterState: metadata.afterState || null,
      target: metadata.target || '',
      context: metadata.context || '',
      user: metadata.user || 'anonymous'
    };

    try {
      // 执行操作
      const result = operation();
      
      // 更新记录结果
      operationRecord.afterState = this._createSnapshot(metadata.target);
      operationRecord.result = result;
      
      // 清除当前位置之后的历史记录
      this.history = this.history.slice(0, this.currentIndex + 1);
      
      // 添加新记录
      this.history.push(operationRecord);
      this.currentIndex++;
      
      // 限制历史记录大小
      if (this.history.length > this.maxHistorySize) {
        this.history.shift();
        this.currentIndex--;
      }
      
      console.log(`操作执行成功: ${operationRecord.description}`);
      return result;
      
    } catch (error) {
      console.error('操作执行失败:', error);
      throw error;
    }
  }

  /**
   * 撤销操作
   * @param {number} steps 撤销步数，默认为1
   */
  undo(steps = 1) {
    if (!this.canUndo(steps)) {
      console.warn('无法撤销，没有可撤销的操作');
      return false;
    }

    try {
      const results = [];
      
      for (let i = 0; i < steps; i++) {
        const operation = this.history[this.currentIndex];
        
        if (operation && operation.undo) {
          // 执行撤销操作
          const undoResult = operation.undo();
          results.push(undoResult);
          
          // 更新指针位置
          this.currentIndex--;
          
          console.log(`撤销操作: ${operation.description}`);
        }
      }
      
      return results;
      
    } catch (error) {
      console.error('撤销操作失败:', error);
      throw error;
    }
  }

  /**
   * 重做操作
   * @param {number} steps 重做步数，默认为1
   */
  redo(steps = 1) {
    if (!this.canRedo(steps)) {
      console.warn('无法重做，没有可重做的操作');
      return false;
    }

    try {
      const results = [];
      
      for (let i = 0; i < steps; i++) {
        const operation = this.history[this.currentIndex + 1];
        
        if (operation && operation.redo) {
          // 执行重做操作
          const redoResult = operation.redo();
          results.push(redoResult);
          
          // 更新指针位置
          this.currentIndex++;
          
          console.log(`重做操作: ${operation.description}`);
        }
      }
      
      return results;
      
    } catch (error) {
      console.error('重做操作失败:', error);
      throw error;
    }
  }

  /**
   * 检查是否可以撤销
   * @param {number} steps 检查步数
   */
  canUndo(steps = 1) {
    return this.currentIndex >= steps - 1;
  }

  /**
   * 检查是否可以重做
   * @param {number} steps 检查步数
   */
  canRedo(steps = 1) {
    return this.currentIndex + steps < this.history.length;
  }

  /**
   * 获取操作历史
   * @param {number} limit 限制数量
   * @param {string} type 按类型过滤
   */
  getHistory(limit = 20, type = null) {
    let history = this.history.slice();
    
    if (type) {
      history = history.filter(op => op.type === type);
    }
    
    return history.slice(0, limit);
  }

  /**
   * 获取当前状态
   */
  getCurrentState() {
    return {
      currentIndex: this.currentIndex,
      historyLength: this.history.length,
      canUndo: this.canUndo(),
      canRedo: this.canRedo(),
      currentOperation: this.currentIndex >= 0 ? this.history[this.currentIndex] : null
    };
  }

  /**
   * 跳转到指定历史点
   * @param {number} index 目标索引
   */
  jumpToHistory(index) {
    if (index < 0 || index >= this.history.length) {
      throw new Error('无效的历史索引');
    }

    try {
      // 计算需要撤销或重做的步数
      const steps = index - this.currentIndex;
      
      if (steps > 0) {
        return this.redo(steps);
      } else if (steps < 0) {
        return this.undo(Math.abs(steps));
      }
      
      return [];
      
    } catch (error) {
      console.error('跳转历史失败:', error);
      throw error;
    }
  }

  /**
   * 清空历史记录
   */
  clearHistory() {
    this.history = [];
    this.currentIndex = -1;
    this.snapshots.clear();
    console.log('操作历史已清空');
  }

  /**
   * 创建快照
   * @param {string} target 目标对象标识
   * @param {Object} data 快照数据
   */
  createSnapshot(target, data = null) {
    const snapshot = {
      id: Date.now(),
      timestamp: new Date().toISOString(),
      target: target,
      data: data || this._captureState(target)
    };
    
    this.snapshots.set(target, snapshot);
    return snapshot;
  }

  /**
   * 恢复快照
   * @param {string} target 目标对象标识
   */
  restoreSnapshot(target) {
    const snapshot = this.snapshots.get(target);
    
    if (!snapshot) {
      throw new Error(`未找到目标 ${target} 的快照`);
    }
    
    return this._restoreState(snapshot.target, snapshot.data);
  }

  /**
   * 获取所有快照
   */
  getSnapshots() {
    return Array.from(this.snapshots.values());
  }

  /**
   * 删除快照
   * @param {string} target 目标对象标识
   */
  deleteSnapshot(target) {
    return this.snapshots.delete(target);
  }

  /**
   * 导出历史记录
   */
  exportHistory() {
    return {
      exportTime: new Date().toISOString(),
      currentState: this.getCurrentState(),
      history: this.history,
      snapshots: this.getSnapshots()
    };
  }

  /**
   * 导入历史记录
   * @param {Object} data 导入的数据
   */
  importHistory(data) {
    try {
      this.history = data.history || [];
      this.currentIndex = data.currentState?.currentIndex || -1;
      
      if (data.snapshots) {
        this.snapshots.clear();
        data.snapshots.forEach(snapshot => {
          this.snapshots.set(snapshot.target, snapshot);
        });
      }
      
      console.log('历史记录导入成功');
      return true;
      
    } catch (error) {
      console.error('历史记录导入失败:', error);
      return false;
    }
  }

  /**
   * 创建状态快照
   * @param {string} target 目标对象标识
   */
  _createSnapshot(target) {
    return this._captureState(target);
  }

  /**
   * 捕获当前状态
   * @param {string} target 目标对象标识
   */
  _captureState(target) {
    try {
      switch (target) {
        case 'page':
          return this._capturePageState();
        case 'styles':
          return this._captureStylesState();
        case 'data':
          return this._captureDataState();
        default:
          return { timestamp: Date.now(), target: target };
      }
    } catch (error) {
      console.warn('捕获状态失败:', error);
      return { error: error.message };
    }
  }

  /**
   * 恢复状态
   * @param {string} target 目标对象标识
   * @param {Object} state 状态数据
   */
  _restoreState(target, state) {
    try {
      switch (target) {
        case 'page':
          return this._restorePageState(state);
        case 'styles':
          return this._restoreStylesState(state);
        case 'data':
          return this._restoreDataState(state);
        default:
          console.warn('未知的目标类型:', target);
          return false;
      }
    } catch (error) {
      console.error('恢复状态失败:', error);
      return false;
    }
  }

  /**
   * 捕获页面状态
   */
  _capturePageState() {
    if (typeof getCurrentPages !== 'undefined') {
      const pages = getCurrentPages();
      const currentPage = pages[pages.length - 1];
      
      if (currentPage) {
        return {
          route: currentPage.route,
          data: currentPage.data,
          options: currentPage.options
        };
      }
    }
    
    return null;
  }

  /**
   * 恢复页面状态
   */
  _restorePageState(state) {
    // 页面状态恢复需要在具体页面中实现
    console.log('恢复页面状态:', state);
    return state;
  }

  /**
   * 捕获样式状态
   */
  _captureStylesState() {
    if (typeof document !== 'undefined') {
      const styles = {};
      const styleSheets = document.styleSheets;
      
      for (let i = 0; i < styleSheets.length; i++) {
        try {
          const rules = styleSheets[i].cssRules || styleSheets[i].rules;
          if (rules) {
            styles[`sheet_${i}`] = Array.from(rules).map(rule => rule.cssText);
          }
        } catch (e) {
          console.warn('无法读取样式表:', e);
        }
      }
      
      return styles;
    }
    
    return null;
  }

  /**
   * 恢复样式状态
   */
  _restoreStylesState(state) {
    // 样式恢复需要谨慎实现，避免冲突
    console.log('恢复样式状态:', state);
    return state;
  }

  /**
   * 捕获数据状态
   */
  _captureDataState() {
    // 根据具体应用实现数据捕获
    return { timestamp: Date.now() };
  }

  /**
   * 恢复数据状态
   */
  _restoreDataState(state) {
    // 根据具体应用实现数据恢复
    console.log('恢复数据状态:', state);
    return state;
  }
}

// 创建全局撤销管理器实例
const undoManager = new UndoManager();

// 导出撤销管理器
module.exports = undoManager;