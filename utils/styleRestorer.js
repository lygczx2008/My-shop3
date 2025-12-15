/**
 * 页面样式恢复管理器
 * 提供样式保存、恢复和浏览器兼容性支持
 */

class StyleRestorer {
  constructor() {
    // 原始样式存储
    this.originalStyles = new Map();
    // 当前样式快照
    this.currentSnapshot = null;
    // 样式变更历史
    this.styleHistory = [];
    // 浏览器兼容性缓存
    this.browserCompatCache = new Map();
    // 响应式断点
    this.breakpoints = {
      xs: '320px',
      sm: '576px',
      md: '768px',
      lg: '992px',
      xl: '1200px',
      xxl: '1400px'
    };
    // 支持的CSS属性
    this.supportedProperties = [
      'width', 'height', 'padding', 'margin', 'background', 'color',
      'font-size', 'font-weight', 'text-align', 'display', 'position',
      'transform', 'transition', 'animation', 'flex', 'grid'
    ];
    
    // 环境检测
    this.isBrowser = typeof document !== 'undefined' && typeof window !== 'undefined';
    this.isMiniProgram = typeof wx !== 'undefined' && wx.createSelectorQuery;
  }

  /**
   * 保存元素原始样式
   * @param {Element|string} element 元素对象或选择器
   * @param {Array} properties 要保存的属性，为空则保存所有
   */
  saveOriginalStyles(element, properties = []) {
    // 如果不是浏览器环境，直接返回null
    if (!this.isBrowser) {
      console.warn('saveOriginalStyles: 非浏览器环境，无法保存元素样式');
      return null;
    }

    const el = this._getElement(element);
    if (!el) return null;

    const elementId = this._getElementId(el);
    const savedStyles = {};

    // 获取计算样式
    const computedStyle = this._getComputedStyle(el);
    
    // 保存指定属性或所有支持的属性
    const propsToSave = properties.length > 0 ? properties : this.supportedProperties;
    
    propsToSave.forEach(prop => {
      const value = computedStyle.getPropertyValue ? computedStyle.getPropertyValue(prop) : computedStyle[prop];
      if (value) {
        savedStyles[prop] = value;
      }
    });

    // 保存内联样式
    if (el.style && el.style.cssText) {
      savedStyles.inlineStyles = el.style.cssText;
    }

    // 保存class列表
    if (el.className) {
      savedStyles.className = el.className;
    }

    // 存储到Map
    this.originalStyles.set(elementId, {
      timestamp: Date.now(),
      styles: savedStyles,
      element: el
    });

    console.log(`保存元素样式: ${elementId}`);
    return savedStyles;
  }

  /**
   * 恢复元素原始样式
   * @param {Element|string} element 元素对象或选择器
   * @param {Array} properties 要恢复的属性，为空则恢复所有
   */
  restoreOriginalStyles(element, properties = []) {
    // 如果不是浏览器环境，直接返回false
    if (!this.isBrowser) {
      console.warn('restoreOriginalStyles: 非浏览器环境，无法恢复元素样式');
      return false;
    }

    const el = this._getElement(element);
    if (!el) return false;

    const elementId = this._getElementId(el);
    const originalData = this.originalStyles.get(elementId);
    
    if (!originalData) {
      console.warn(`未找到元素的原始样式: ${elementId}`);
      return false;
    }

    try {
      const originalStyles = originalData.styles;
      const propsToRestore = properties.length > 0 ? properties : Object.keys(originalStyles);

      propsToRestore.forEach(prop => {
        if (prop === 'inlineStyles') {
          // 恢复内联样式
          el.style.cssText = originalStyles[prop];
        } else if (prop === 'className') {
          // 恢复class列表
          el.className = originalStyles[prop];
        } else if (originalStyles[prop] !== undefined) {
          // 恢复单个属性
          this._setStyleWithFallback(el, prop, originalStyles[prop]);
        }
      });

      console.log(`恢复元素样式: ${elementId}`);
      return true;

    } catch (error) {
      console.error('恢复样式失败:', error);
      return false;
    }
  }

  /**
   * 创建当前页面样式快照
   * @param {string} snapshotName 快照名称
   */
  createStyleSnapshot(snapshotName = 'default') {
    // 如果不是浏览器环境，直接返回一个空快照
    if (!this.isBrowser) {
      console.warn('createStyleSnapshot: 非浏览器环境，无法创建样式快照');
      const snapshot = {
        name: snapshotName,
        timestamp: Date.now(),
        url: '',
        elements: new Map(),
        globalStyles: null,
        viewport: this._getViewportInfo()
      };
      this.currentSnapshot = snapshot;
      this.styleHistory.push(snapshot);
      return snapshot;
    }

    const snapshot = {
      name: snapshotName,
      timestamp: Date.now(),
      url: typeof window !== 'undefined' ? window.location.href : '',
      elements: new Map(),
      globalStyles: this._captureGlobalStyles(),
      viewport: this._getViewportInfo()
    };

    // 保存所有重要元素的样式
    const importantSelectors = [
      '.container', '.page-header', '.manual-item', '.manual-image-container',
      '.carousel-swiper', '.status-text', '.manual-info', '.manual-meta'
    ];

    importantSelectors.forEach(selector => {
      const elements = this._querySelectorAll(selector);
      elements.forEach(el => {
        const elementId = this._getElementId(el);
        const styles = this.saveOriginalStyles(el);
        if (styles) {
          snapshot.elements.set(elementId, {
            selector: selector,
            styles: styles,
            computedStyle: this._getComputedStyle(el)
          });
        }
      });
    });

    this.currentSnapshot = snapshot;
    this.styleHistory.push(snapshot);

    // 限制历史数量
    if (this.styleHistory.length > 10) {
      this.styleHistory.shift();
    }

    console.log(`创建样式快照: ${snapshotName}`);
    return snapshot;
  }

  /**
   * 恢复样式快照
   * @param {string} snapshotName 快照名称
   */
  restoreStyleSnapshot(snapshotName) {
    // 如果不是浏览器环境，直接返回false
    if (!this.isBrowser) {
      console.warn('restoreStyleSnapshot: 非浏览器环境，无法恢复样式快照');
      return false;
    }
    
    const snapshot = this.styleHistory.find(s => s.name === snapshotName) || this.currentSnapshot;
    
    if (!snapshot) {
      console.error(`未找到样式快照: ${snapshotName}`);
      return false;
    }

    try {
      // 恢复全局样式
      if (snapshot.globalStyles) {
        this._restoreGlobalStyles(snapshot.globalStyles);
      }

      // 恢复元素样式
      snapshot.elements.forEach((elementData, elementId) => {
        const el = document.querySelector(`[data-style-id="${elementId}"]`) || 
                  document.querySelector(elementData.selector);
        
        if (el) {
          // 设置元素标识
          el.setAttribute('data-style-id', elementId);
          
          // 恢复样式
          const styles = elementData.styles;
          Object.keys(styles).forEach(prop => {
            if (prop === 'inlineStyles') {
              el.style.cssText = styles[prop];
            } else if (prop === 'className') {
              el.className = styles[prop];
            } else {
              this._setStyleWithFallback(el, prop, styles[prop]);
            }
          });
        }
      });

      console.log(`恢复样式快照: ${snapshotName}`);
      return true;

    } catch (error) {
      console.error('恢复快照失败:', error);
      return false;
    }
  }

  /**
   * 检查浏览器兼容性
   * @param {string} property CSS属性
   * @param {string} value CSS值
   */
  checkBrowserCompatibility(property, value) {
    const cacheKey = `${property}:${value}`;
    
    if (this.browserCompatCache.has(cacheKey)) {
      return this.browserCompatCache.get(cacheKey);
    }

    let isSupported = false;
    let fallbackValue = null;
    
    try {
      if (typeof document !== 'undefined') {
        const testElement = document.createElement('div');
        
        // 测试原始属性
        testElement.style[property] = value;
        if (testElement.style[property]) {
          isSupported = true;
        } else {
          // 测试浏览器前缀
          const prefixes = ['webkit', 'moz', 'ms', 'o'];
          for (const prefix of prefixes) {
            const prefixedProperty = `-${prefix}-${property}`;
            testElement.style[prefixedProperty] = value;
            if (testElement.style[prefixedProperty]) {
              isSupported = true;
              fallbackValue = prefixedProperty;
              break;
            }
          }
        }
      }
    } catch (error) {
      console.warn('兼容性测试失败:', error);
    }

    const result = { isSupported, fallbackValue };
    this.browserCompatCache.set(cacheKey, result);
    
    return result;
  }

  /**
   * 应用浏览器兼容的样式
   * @param {Element} element 目标元素
   * @param {string} property CSS属性
   * @param {string} value CSS值
   */
  applyCompatibleStyle(element, property, value) {
    const compat = this.checkBrowserCompatibility(property, value);
    
    if (compat.isSupported) {
      if (compat.fallbackValue) {
        element.style[compat.fallbackValue] = value;
      } else {
        element.style[property] = value;
      }
      return true;
    }
    
    console.warn(`浏览器不支持属性: ${property}: ${value}`);
    return false;
  }

  /**
   * 响应式样式适配
   * @param {Element} element 目标元素
   * @param {Object} responsiveStyles 响应式样式对象
   */
  applyResponsiveStyles(element, responsiveStyles) {
    if (!responsiveStyles) return;

    const viewport = this._getViewportInfo();
    let activeBreakpoint = 'xs';

    // 确定当前断点
    Object.keys(this.breakpoints).forEach(breakpoint => {
      const breakpointValue = parseInt(this.breakpoints[breakpoint]);
      if (viewport.width >= breakpointValue) {
        activeBreakpoint = breakpoint;
      }
    });

    // 应用对应断点的样式
    if (responsiveStyles[activeBreakpoint]) {
      Object.entries(responsiveStyles[activeBreakpoint]).forEach(([property, value]) => {
        this.applyCompatibleStyle(element, property, value);
      });
    }

    // 应用通用样式
    if (responsiveStyles.base) {
      Object.entries(responsiveStyles.base).forEach(([property, value]) => {
        this.applyCompatibleStyle(element, property, value);
      });
    }
  }

  /**
   * 生成响应式CSS
   * @param {Object} styles 样式对象
   */
  generateResponsiveCSS(styles) {
    let css = '';

    // 基础样式
    if (styles.base) {
      css += this._generateCSSRule('', styles.base);
    }

    // 响应式样式
    Object.entries(this.breakpoints).forEach(([name, width]) => {
      if (styles[name]) {
        css += `@media (min-width: ${width}) {\n`;
        css += this._generateCSSRule('', styles[name]);
        css += '}\n';
      }
    });

    return css;
  }

  /**
   * 重置所有样式到初始状态
   */
  resetAllStyles() {
    try {
      // 恢复所有保存的原始样式
      this.originalStyles.forEach((data, elementId) => {
        if (data.element) {
          this.restoreOriginalStyles(data.element);
        }
      });

      // 清除自定义样式表
      this._removeCustomStylesheets();

      console.log('所有样式已重置到初始状态');
      return true;

    } catch (error) {
      console.error('重置样式失败:', error);
      return false;
    }
  }

  /**
   * 获取样式历史
   */
  getStyleHistory() {
    return this.styleHistory.map(snapshot => ({
      name: snapshot.name,
      timestamp: snapshot.timestamp,
      elementCount: snapshot.elements.size
    }));
  }

  /**
   * 导出样式配置
   */
  exportStyles() {
    return {
      exportTime: new Date().toISOString(),
      originalStyles: Array.from(this.originalStyles.entries()),
      currentSnapshot: this.currentSnapshot,
      styleHistory: this.styleHistory,
      browserCompatCache: Array.from(this.browserCompatCache.entries())
    };
  }

  /**
   * 导入样式配置
   * @param {Object} config 样式配置
   */
  importStyles(config) {
    try {
      if (config.originalStyles) {
        this.originalStyles = new Map(config.originalStyles);
      }
      
      if (config.styleHistory) {
        this.styleHistory = config.styleHistory;
      }
      
      if (config.browserCompatCache) {
        this.browserCompatCache = new Map(config.browserCompatCache);
      }
      
      console.log('样式配置导入成功');
      return true;

    } catch (error) {
      console.error('样式配置导入失败:', error);
      return false;
    }
  }

  // 私有方法

  _getElement(element) {
    if (!this.isBrowser) {
      return null;
    }
    
    if (typeof element === 'string') {
      return document.querySelector(element);
    }
    return element;
  }

  _getElementId(element) {
    if (!this.isBrowser) {
      return `el_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
    
    let id = element.getAttribute('data-style-id');
    if (!id) {
      id = 'el_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
      element.setAttribute('data-style-id', id);
    }
    return id;
  }

  _querySelectorAll(selector) {
    if (!this.isBrowser) {
      return [];
    }
    
    return Array.from(document.querySelectorAll(selector));
  }

  _getComputedStyle(element) {
    if (!this.isBrowser) {
      return {};
    }
    
    if (typeof window !== 'undefined' && window.getComputedStyle) {
      return window.getComputedStyle(element);
    }
    return element.currentStyle || {};
  }

  _setStyleWithFallback(element, property, value) {
    if (!element || !element.style) return;
    
    // 尝试直接设置
    element.style[property] = value;
    
    // 如果设置失败，尝试带前缀的版本
    if (!element.style[property]) {
      const prefixes = ['webkit', 'moz', 'ms', 'o'];
      for (const prefix of prefixes) {
        const prefixedProperty = prefix + property.charAt(0).toUpperCase() + property.slice(1);
        element.style[prefixedProperty] = value;
        if (element.style[prefixedProperty]) {
          break;
        }
      }
    }
  }

  _captureGlobalStyles() {
    if (!this.isBrowser) return null;
    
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

  _restoreGlobalStyles(globalStyles) {
    if (!this.isBrowser || !globalStyles) return;
    
    // 创建新的样式表
    const styleElement = document.createElement('style');
    styleElement.type = 'text/css';
    
    let cssContent = '';
    Object.values(globalStyles).forEach(rules => {
      if (Array.isArray(rules)) {
        cssContent += rules.join('\n');
      }
    });
    
    styleElement.textContent = cssContent;
    document.head.appendChild(styleElement);
  }

  _getViewportInfo() {
    if (!this.isBrowser) {
      return { width: 0, height: 0 };
    }
    
    return {
      width: window.innerWidth || document.documentElement.clientWidth,
      height: window.innerHeight || document.documentElement.clientHeight
    };
  }

  _generateCSSRule(selector, styles) {
    let css = selector ? `${selector} {\n` : '';
    Object.entries(styles).forEach(([property, value]) => {
      css += `  ${property}: ${value};\n`;
    });
    css += selector ? '}\n' : '';
    return css;
  }

  _removeCustomStylesheets() {
    if (!this.isBrowser) return;
    
    const stylesheets = document.querySelectorAll('style[data-custom]');
    stylesheets.forEach(sheet => sheet.remove());
  }
}

// 创建全局样式恢复器实例
const styleRestorer = new StyleRestorer();

// 导出样式恢复器
module.exports = styleRestorer;