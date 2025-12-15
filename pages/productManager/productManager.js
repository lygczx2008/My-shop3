// productManager.js - 商品管理系统逻辑

// 导入云开发
const db = wx.cloud.database();
const _ = db.command;

// 导入管理员验证工具
const { adminAuthMiddleware } = require('../../utils/adminAuth');

// 导入图片处理工具
const { handleImagePath } = require('../../utils/imageUtils');

// 图片压缩工具
const imageCompressor = {
  compress: async (src, quality = 0.7) => {
    return new Promise((resolve) => {
      wx.getImageInfo({
        src: src,
        success: (res) => {
          const canvas = wx.createCanvasContext('compressCanvas');
          const maxSize = 800; // 最大尺寸
          let { width, height } = res;
          
          // 计算压缩尺寸
          if (width > height) {
            if (width > maxSize) {
              height = (height * maxSize) / width;
              width = maxSize;
            }
          } else {
            if (height > maxSize) {
              width = (width * maxSize) / height;
              height = maxSize;
            }
          }
          
          canvas.drawImage(src, 0, 0, width, height);
          canvas.draw(false, () => {
            wx.canvasToTempFilePath({
              canvasId: 'compressCanvas',
              quality: quality,
              success: (canvasRes) => {
                resolve(canvasRes.tempFilePath);
              },
              fail: () => resolve(src)
            });
          });
        },
        fail: () => resolve(src)
      });
    });
  }
};

// 价格格式化工具
const priceFormatter = {
  format: (value) => {
    const num = parseFloat(value);
    if (isNaN(num)) return '0.00';
    return num.toFixed(2);
  },
  
  validate: (value) => {
    const regex = /^\d*\.?\d{0,2}$/;
    return regex.test(value);
  },
  
  sanitize: (value) => {
    return value.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1');
  }
};

// 防抖函数
const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

Page({
  data: {
    // 一体化搜索与统计面板
    unifiedControlPanel: true,
    
    // 搜索和筛选
    searchKeyword: '',
    currentFilter: 'all',
    currentStatusTab: 'all',
    statusTabs: [
      { label: '全部商品', value: 'all', count: 0 },
      { label: '在售中', value: 'active', count: 0 },
      { label: '已下架', value: 'inactive', count: 0 },
      { label: '待审核', value: 'pending', count: 0 },
      { label: '低库存', value: 'low-stock', count: 0 },
      { label: '热销', value: 'hot-sale', count: 0 }
    ],
    
    // 商品列表
    products: [],
    filteredProducts: [],
    page: 1,
    pageSize: 20,
    hasMore: true,
    isLoading: false,
    isRefreshing: false,
    
    // 实时统计信息
    stats: {
      total: 0,
      active: 0,
      inactive: 0,
      pending: 0,
      lowStock: 0,
      hot: 0
    },
    
    // 高级筛选状态
    hasActiveFilters: false,
    activeFilterCount: 0,
    
    // 批量操作
    batchMode: false,
    selectedProducts: [],
    selectAll: false,
    
    // UI状态
    showQuickPanel: false,
    showQuickEdit: false,
    showAdvancedFilter: false,
    dragMode: false,
    dragItem: null,
    
    // 快速编辑相关
    editForm: {
      id: '',
      name: '',
      sku: '',
      price: '',
      stock: '',
      category: '',
      categoryIndex: 0,
      status: 'active',
      description: ''
    },
    errors: {},
    
    // 分类选项
    categoryOptions: [
      { name: '电子产品', value: 'electronics' },
      { name: '服装鞋包', value: 'clothing' },
      { name: '家居用品', value: 'home' },
      { name: '美妆个护', value: 'beauty' },
      { name: '食品生鲜', value: 'food' },
      { name: '图书文娱', value: 'books' },
      { name: '运动户外', value: 'sports' },
      { name: '其他', value: 'other' }
    ],
    
    // 状态选项
    statusOptions: [
      { label: '在售', value: 'active' },
      { label: '下架', value: 'inactive' },
      { label: '待审核', value: 'pending' }
    ],
    
    // 库存筛选选项
    stockFilterOptions: [
      { label: '全部', value: 'all' },
      { label: '有货', value: 'inStock' },
      { label: '缺货', value: 'outOfStock' },
      { label: '库存不足', value: 'lowStock' }
    ],
    
    // 标签选项
    tagOptions: [
      { label: '热销', value: 'hot' },
      { label: '新品', value: 'new' },
      { label: '推荐', value: 'recommend' },
      { label: '特价', value: 'sale' }
    ],
    
    // 高级筛选条件
    advancedFilters: {
      minPrice: '',
      maxPrice: '',
      stockFilter: 0,
      createDate: '',
      tag: '',
      categoryIndex: 0
    },
    
    // 网络状态
    networkStatus: 'wifi',
    lastSyncTime: null,
    
    // 虚拟滚动相关
    visibleProducts: [], // 当前可见的商品列表
    totalHeight: 0, // 商品列表总高度
    offsetTop: 0, // 滚动偏移量
    itemHeight: 200, // 单个商品卡片高度（预估）
    visibleCount: 10, // 可见商品数量
    bufferCount: 5, // 缓冲区商品数量
    scrollTop: 0, // 当前滚动位置
    
    // 快捷筛选标签初始值
    quickFilterTabs: [
      { label: '低库存', value: 'low_stock', icon: '⚠️', count: 0 },
      { label: '在售中', value: 'on_sale', icon: '🛒', count: 0 },
      { label: '已下架', value: 'off_sale', icon: '📦', count: 0 },
      { label: '待审核', value: 'pending', icon: '⏳', count: 0 },
      { label: '有优惠', value: 'discount', icon: '💸', count: 0 }
    ]
  },

  onLoad: async function () {
    console.log('商品管理页面加载');
    
    // 管理员权限验证
    const authPassed = await adminAuthMiddleware(this);
    if (!authPassed) return;
    
    // 初始化网络状态监听
    this.initNetworkMonitor();
    
    // 初始化筛选数据
    this.initFilterData();
    
    // 获取全局应用实例
    const app = getApp();
    
    // 检查云开发可用性
    const cloudStatus = app.getCloudStatus();
    console.log('云开发状态:', cloudStatus);
    
    // 如果云开发不可用，显示提示
    if (!cloudStatus.available) {
      wx.showModal({
        title: '云开发不可用',
        content: '当前云开发服务不可用，部分功能可能受限。请检查网络连接或稍后重试。',
        showCancel: false,
        confirmText: '知道了'
      });
    }
    
    // 检测设备是否为移动端
    const sysInfo = wx.getSystemInfoSync();
    const isMobile = sysInfo.windowWidth < 768;
    
    // 初始化数据
    this.setData({
      // 筛选逻辑默认值
      filterLogic: 'and',
      // 保存的筛选条件列表
      savedFilters: [],
      // 加载状态
      isFiltering: false,
      // 移动端适配
      isMobile: isMobile,
      showMobileFilter: false
    });
    
    // 加载商品数据
    this.loadProducts(true);
    
    // 加载统计信息
    this.loadStats();
    
    // 初始化搜索防抖，设置为500ms
    this.debouncedSearch = debounce(this.performSearch, 500);
  },

  onShow: function () {
    // 页面显示时刷新数据
    if (this.data.lastSyncTime && Date.now() - this.data.lastSyncTime > 30000) {
      this.loadProducts(true);
      this.loadStats();
    }
  },

  onPullDownRefresh: function () {
    this.onRefresh();
  },

  onReachBottom: function () {
    this.loadMoreProducts();
  },

  // 初始化网络状态监听
  initNetworkMonitor: function() {
    wx.onNetworkStatusChange((res) => {
      this.setData({
        networkStatus: res.networkType
      });
      
      // 弱网环境下的优化
      if (res.networkType === '2g' || res.networkType === '3g' || res.networkType === 'none') {
        this.optimizeForWeakNetwork();
      }
    });
    
    wx.getNetworkType({
      success: (res) => {
        this.setData({
          networkStatus: res.networkType
        });
        
        if (res.networkType === '2g' || res.networkType === '3g' || res.networkType === 'none') {
          this.optimizeForWeakNetwork();
        }
      }
    });
  },

  // 弱网环境优化
  optimizeForWeakNetwork: function() {
    console.log('弱网环境，启用优化模式');
    // 减少每页加载数量
    this.setData({
      pageSize: 10
    });
    
    // 延长图片加载时间
    wx.showToast({
      title: '网络较慢，已优化加载',
      icon: 'none',
      duration: 2000
    });
  },

  // 生成筛选条件的唯一key
  generateFilterKey: function() {
    const { currentFilter, searchKeyword, advancedFilters, filterLogic } = this.data;
    const { categoryIndex, minPrice, maxPrice, stockFilter, createDate, tag } = advancedFilters;
    
    // 生成唯一key
    return `${currentFilter}_${searchKeyword}_${categoryIndex}_${minPrice}_${maxPrice}_${stockFilter}_${createDate}_${tag}_${filterLogic}`;
  },
  
  // 从缓存加载筛选结果
  loadFromCache: function() {
    const filterKey = this.generateFilterKey();
    const cacheKey = `productManager_cache_${filterKey}`;
    const cachedData = wx.getStorageSync(cacheKey);
    
    if (cachedData && Date.now() - cachedData.timestamp < 5 * 60 * 1000) { // 5分钟内的缓存有效
      this.setData({
        products: cachedData.products,
        filteredProducts: cachedData.products,
        hasMore: cachedData.hasMore,
        isLoading: false,
        isRefreshing: false,
        lastSyncTime: cachedData.timestamp,
        isFiltering: false
      });
      
      // 更新状态标签数量
      this.updateStatusTabsCount(cachedData.products);
      
      // 初始化虚拟滚动
      this.calculateTotalHeight();
      this.updateVisibleProducts(this.data.scrollTop);
      
      return true;
    }
    return false;
  },
  
  // 保存筛选结果到缓存
  saveToCache: function(products, hasMore) {
    const filterKey = this.generateFilterKey();
    const cacheKey = `productManager_cache_${filterKey}`;
    const cacheData = {
      products: products,
      hasMore: hasMore,
      timestamp: Date.now()
    };
    
    try {
      wx.setStorageSync(cacheKey, cacheData);
    } catch (error) {
      console.error('保存缓存失败:', error);
    }
  },
  
  // 加载商品列表 - 优化版，支持实时统计更新、缓存和虚拟滚动
  loadProducts: async function(reset = false) {
    if (this.data.isLoading) return;
    
    // 如果是首次加载且有缓存，直接使用缓存
    if (reset) {
      const hasCache = this.loadFromCache();
      if (hasCache) {
        console.log('使用缓存数据');
        return;
      }
    }
    
    const page = reset ? 1 : this.data.page;
    this.setData({
      isLoading: true,
      page: page
    });

    try {
      // 构建查询条件
      let query = db.collection('products');
      const conditions = [];
      
      // 基础筛选条件
      if (this.data.currentFilter !== 'all') {
        conditions.push({
          status: this.data.currentFilter
        });
      }
      
      // 应用搜索条件
      if (this.data.searchKeyword) {
        const keyword = this.data.searchKeyword.trim();
        conditions.push(
          _.or([
            { name: db.RegExp({
              regexp: keyword,
              options: 'i'
            })},
            { sku: db.RegExp({
              regexp: keyword,
              options: 'i'
            })},
            { category: db.RegExp({
              regexp: keyword,
              options: 'i'
            })}
          ])
        );
      }
      
      // 应用高级筛选条件
      const { advancedFilters } = this.data;
      
      // 价格范围筛选
      if (advancedFilters.minPrice || advancedFilters.maxPrice) {
        const priceCondition = {};
        if (advancedFilters.minPrice) {
          priceCondition.gte = parseFloat(advancedFilters.minPrice);
        }
        if (advancedFilters.maxPrice) {
          priceCondition.lte = parseFloat(advancedFilters.maxPrice);
        }
        conditions.push({ price: priceCondition });
      }
      
      // 库存筛选
      if (advancedFilters.stockFilter && advancedFilters.stockFilter !== 0) {
        switch (advancedFilters.stockFilter) {
          case 1: // 有货
            conditions.push({ stock: _.gt(0) });
            break;
          case 2: // 缺货
            conditions.push({ stock: _.eq(0) });
            break;
          case 3: // 库存不足
            conditions.push({ stock: _.lt(10) });
            break;
        }
      }
      
      // 创建时间筛选
      if (advancedFilters.createDate) {
        const createDate = new Date(advancedFilters.createDate);
        conditions.push({ 
          createTime: _.gte(createDate)
        });
      }
      
      // 标签筛选
      if (advancedFilters.tag) {
        conditions.push({ 
          tags: _.in([advancedFilters.tag])
        });
      }
      
      // 分类筛选
      const selectedCategory = this.data.categoryOptions[advancedFilters.categoryIndex];
      if (selectedCategory && selectedCategory.value !== 'other') {
        conditions.push({ 
          category: selectedCategory.value 
        });
      }
      
      // 合并所有条件，根据筛选逻辑决定使用AND还是OR
      if (conditions.length > 0) {
        const logicOperator = this.data.filterLogic === 'and' ? _.and : _.or;
        query = query.where(logicOperator(conditions));
      }

      // 执行查询
      const result = await query
        .orderBy('updateTime', 'desc')
        .skip((page - 1) * this.data.pageSize)
        .limit(this.data.pageSize)
        .get();

      const products = result.data;
      
      // 处理图片URL，确保有效性
      const processedProducts = products.map(product => ({
        ...product,
        // 使用handleImagePath函数处理所有图片，确保过滤无效URL
        images: (product.images || []).map(img => handleImagePath(img, 'product')),
        // 处理缩略图
        image: product.image ? handleImagePath(product.image, 'product') : '',
        price: priceFormatter.format(product.price || 0),
        createTime: product.createTime ? new Date(product.createTime).toLocaleDateString() : '',
        updateTime: product.updateTime ? new Date(product.updateTime).toLocaleDateString() : ''
      }));

      // 实时更新筛选后的商品列表
      this.setData({
        products: reset ? processedProducts : [...this.data.products, ...processedProducts],
        filteredProducts: reset ? processedProducts : [...this.data.products, ...processedProducts]
      });

      // 更新搜索统计
      this.updateSearchStats();

      // 实时更新筛选后的商品列表
      this.setData({
        products: reset ? processedProducts : [...this.data.products, ...processedProducts],
        filteredProducts: reset ? processedProducts : [...this.data.products, ...processedProducts]
      });

      // 更新搜索统计
      this.updateSearchStats();

      // 合并数据
      const newProducts = reset ? processedProducts : [...this.data.products, ...processedProducts];
      const hasMore = processedProducts.length === this.data.pageSize;

      this.setData({
        products: newProducts,
        hasMore: hasMore,
        isLoading: false,
        isRefreshing: false,
        lastSyncTime: Date.now(),
        isFiltering: false
      });

      // 更新状态标签数量
      this.updateStatusTabsCount(newProducts);
      
      // 更新快捷筛选标签数量
      this.updateQuickFilterStats();
      
      // 初始化虚拟滚动
      this.calculateTotalHeight();
      this.updateVisibleProducts(this.data.scrollTop);
      
      // 如果是首次加载，保存到缓存
      if (reset) {
        this.saveToCache(newProducts, hasMore);
      }

    } catch (error) {
      console.error('加载商品失败:', error);
      
      // 检查是否是集合不存在的错误
      if (error.errCode === -502005 || error.message.includes('collection not exists')) {
        // 直接显示友好提示，不尝试调用云函数
        wx.hideLoading();
        wx.showModal({
          title: '提示',
          content: '商品集合不存在，建议通过云开发控制台手动创建 products 集合，或者部署 initDatabase 云函数后重试。',
          showCancel: false,
          confirmText: '知道了'
        });
        
        // 重置商品列表
        this.setData({
        products: [],
        hasMore: false,
        isLoading: false,
        isRefreshing: false,
        isFiltering: false
      });
        return;
      }
      
      // 弱网环境下的错误处理
      if (this.data.networkStatus === 'none' || this.data.networkStatus === '2g') {
        wx.showToast({
          title: '网络连接异常，请检查网络',
          icon: 'none',
          duration: 3000
        });
      } else {
        wx.showToast({
          title: '加载失败，请稍后重试',
          icon: 'none'
        });
      }
      
      this.setData({
        isLoading: false,
        isRefreshing: false,
        isFiltering: false
      });
    }
  },

  // 初始化数据库
  initDatabase: async function() {
    wx.hideLoading();
    
    // 直接显示友好提示，不尝试调用云函数
    wx.showModal({
      title: '数据库初始化提示',
      content: '建议通过以下方式初始化数据库：\n\n1. 方式一：登录云开发控制台，手动创建 products 集合\n2. 方式二：使用微信开发者工具部署 initDatabase 或 initProductManager 云函数\n3. 方式三：在云开发控制台执行数据库初始化脚本\n\n完成后请刷新页面重试。',
      showCancel: false,
      confirmText: '知道了',
      success: (res) => {
        if (res.confirm) {
          // 可以引导用户到云开发控制台
          console.log('用户确认了数据库初始化提示');
        }
      }
    });
  },

  // 加载统计信息 - 优化版，支持实时数据同步
  loadStats: async function() {
    try {
      const [
        totalResult,
        activeResult,
        inactiveResult,
        pendingResult
      ] = await Promise.all([
        db.collection('products').count(),
        db.collection('products').where({ status: 'active' }).count(),
        db.collection('products').where({ status: 'inactive' }).count(),
        db.collection('products').where({ status: 'pending' }).count()
      ]);

      this.setData({
        stats: {
          total: totalResult.total,
          active: activeResult.total,
          inactive: inactiveResult.total,
          pending: pendingResult.total
        }
      });

    } catch (error) {
      console.error('加载统计信息失败:', error);
      
      // 检查是否是集合不存在的错误
      if (error.errCode === -502005 || error.message.includes('collection not exists')) {
        // 直接重置统计信息，不尝试调用云函数
        this.setData({
          stats: {
            total: 0,
            active: 0,
            inactive: 0,
            pending: 0,
            lowStock: 0,
            hot: 0
          }
        });
        
        // 尝试使用本地数据计算统计
        this.calculateLocalStats();
        return;
      }
      
      // 重置统计信息，避免显示错误数据
      this.setData({
        stats: {
          total: 0,
          active: 0,
          inactive: 0,
          pending: 0,
          lowStock: 0,
          hot: 0
        }
      });
      
      // 尝试使用本地数据计算统计
      this.calculateLocalStats();
    }
  },

  // 搜索输入 - 优化版
  onSearchInput: function(e) {
    const keyword = e.detail.value;
    this.setData({
      searchKeyword: keyword
    });
    
    // 使用防抖搜索
    this.debouncedSearch();
  },

  // 搜索确认
  onSearchConfirm: function(e) {
    const keyword = e.detail.value;
    this.setData({
      searchKeyword: keyword
    });
    
    // 立即执行搜索
    this.performSearch();
  },

  // 执行搜索
  performSearch: function() {
    // 实时更新搜索统计
    this.updateSearchStats();
    
    // 刷新商品列表
    this.loadProducts(true);
  },

  // 更新搜索统计
  updateSearchStats: function() {
    const { products, searchKeyword } = this.data;
    
    if (!searchKeyword) {
      this.setData({
        filteredProducts: products
      });
      return;
    }

    // 本地搜索过滤
    const filteredProducts = products.filter(product => {
      const keyword = searchKeyword.toLowerCase();
      return (
        product.name.toLowerCase().includes(keyword) ||
        product.sku.toLowerCase().includes(keyword) ||
        product.category.toLowerCase().includes(keyword)
      );
    });

    this.setData({
      filteredProducts: filteredProducts
    });
  },

  // 清除搜索
  clearSearch: function() {
    this.setData({
      searchKeyword: ''
    });
    this.loadProducts(true);
  },

  // 快速筛选切换 - 优化版
  onQuickFilterChange: function(e) {
    const filter = e.currentTarget.dataset.filter;
    this.setData({
      currentFilter: filter
    });
    
    // 实时更新统计高亮
    this.updateFilterHighlight(filter);
    
    // 加载商品
    this.loadProducts(true);
  },

  // 状态标签切换
  onStatusTabChange: function(e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({
      currentStatusTab: tab
    });
    
    // 根据状态标签筛选商品
    this.filterProductsByStatus(tab);
    
    // 更新统计高亮
    this.updateStatusTabHighlight(tab);
  },

  // 根据状态标签筛选商品
  filterProductsByStatus: function(statusTab) {
    const { products, searchKeyword } = this.data;
    let filteredProducts = products;
    
    // 根据状态标签进行筛选
    switch (statusTab) {
      case 'active':
        filteredProducts = products.filter(p => p.status === 'active');
        break;
      case 'inactive':
        filteredProducts = products.filter(p => p.status === 'inactive');
        break;
      case 'pending':
        filteredProducts = products.filter(p => p.status === 'pending');
        break;
      case 'low-stock':
        filteredProducts = products.filter(p => p.stock < 10);
        break;
      case 'hot-sale':
        filteredProducts = products.filter(p => p.tags && p.tags.includes('hot'));
        break;
      case 'all':
      default:
        filteredProducts = products;
        break;
    }
    
    // 应用搜索关键词筛选
    if (searchKeyword) {
      filteredProducts = filteredProducts.filter(p => 
        p.name.toLowerCase().includes(searchKeyword.toLowerCase()) ||
        p.sku.toLowerCase().includes(searchKeyword.toLowerCase()) ||
        (p.category && p.category.toLowerCase().includes(searchKeyword.toLowerCase()))
      );
    }
    
    this.setData({
      filteredProducts: filteredProducts
    });
  },

  // 更新状态标签高亮
  updateStatusTabHighlight: function(tab) {
    // 可以添加动画效果或视觉反馈
    console.log('当前激活状态标签:', tab);
  },

  // 更新状态标签数量计数
  updateStatusTabsCount: function(products) {
    const statusTabs = this.data.statusTabs.map(tab => {
      let count = 0;
      
      switch(tab.value) {
        case 'all':
          count = products.length;
          break;
        case 'active':
          count = products.filter(p => p.status === 'active').length;
          break;
        case 'inactive':
          count = products.filter(p => p.status === 'inactive').length;
          break;
        case 'pending':
          count = products.filter(p => p.status === 'pending').length;
          break;
        case 'low-stock':
          count = products.filter(p => p.stock < 10).length;
          break;
        case 'hot-sale':
          count = products.filter(p => p.tags && p.tags.includes('hot')).length;
          break;
        default:
          count = 0;
      }
      
      return {
        ...tab,
        count: count
      };
    });
    
    this.setData({
      statusTabs: statusTabs
    });
  },

  // 更新状态标签数量计数
  updateStatusTabsCount: function(products) {
    const statusTabs = this.data.statusTabs.map(tab => {
      let count = 0;
      
      switch(tab.value) {
        case 'all':
          count = products.length;
          break;
        case 'active':
          count = products.filter(p => p.status === 'active').length;
          break;
        case 'inactive':
          count = products.filter(p => p.status === 'inactive').length;
          break;
        case 'pending':
          count = products.filter(p => p.status === 'pending').length;
          break;
        case 'low-stock':
          count = products.filter(p => p.stock < 10).length;
          break;
        case 'hot-sale':
          count = products.filter(p => p.tags && p.tags.includes('hot')).length;
          break;
        default:
          count = 0;
      }
      
      return {
        ...tab,
        count: count
      };
    });
    
    this.setData({
      statusTabs: statusTabs
    });
  },

  // 状态标签切换
  onStatusTabChange: function(e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({
      currentStatusTab: tab
    });
    
    // 根据状态标签筛选商品
    this.filterProductsByStatus(tab);
    
    // 更新统计高亮
    this.updateStatusTabHighlight(tab);
  },

  // 根据状态标签筛选商品
  filterProductsByStatus: function(statusTab) {
    const { products, searchKeyword } = this.data;
    let filteredProducts = products;
    
    // 根据状态标签进行筛选
    switch (statusTab) {
      case 'active':
        filteredProducts = products.filter(p => p.status === 'active');
        break;
      case 'inactive':
        filteredProducts = products.filter(p => p.status === 'inactive');
        break;
      case 'pending':
        filteredProducts = products.filter(p => p.status === 'pending');
        break;
      case 'low-stock':
        filteredProducts = products.filter(p => p.stock < 10);
        break;
      case 'hot-sale':
        filteredProducts = products.filter(p => p.tags && p.tags.includes('hot'));
        break;
      case 'all':
      default:
        filteredProducts = products;
        break;
    }
    
    // 应用搜索关键词筛选
    if (searchKeyword) {
      filteredProducts = filteredProducts.filter(p => 
        p.name.toLowerCase().includes(searchKeyword.toLowerCase()) ||
        p.sku.toLowerCase().includes(searchKeyword.toLowerCase()) ||
        (p.category && p.category.toLowerCase().includes(searchKeyword.toLowerCase()))
      );
    }
    
    this.setData({
      filteredProducts: filteredProducts
    });
  },

  // 更新状态标签高亮
  updateStatusTabHighlight: function(tab) {
    // 可以添加动画效果或视觉反馈
    console.log('当前激活状态标签:', tab);
  },

  // 更新状态标签数量计数
  updateStatusTabsCount: function(products) {
    const statusTabs = this.data.statusTabs.map(tab => {
      let count = 0;
      
      switch(tab.value) {
        case 'all':
          count = products.length;
          break;
        case 'active':
          count = products.filter(p => p.status === 'active').length;
          break;
        case 'inactive':
          count = products.filter(p => p.status === 'inactive').length;
          break;
        case 'pending':
          count = products.filter(p => p.status === 'pending').length;
          break;
        case 'low-stock':
          count = products.filter(p => p.stock < 10).length;
          break;
        case 'hot-sale':
          count = products.filter(p => p.tags && p.tags.includes('hot')).length;
          break;
        default:
          count = 0;
      }
      
      return {
        ...tab,
        count: count
      };
    });
    
    this.setData({
      statusTabs: statusTabs
    });
  },

  // 更新状态标签数量计数
  updateStatusTabsCount: function(products) {
    const statusTabs = this.data.statusTabs.map(tab => {
      let count = 0;
      
      switch(tab.value) {
        case 'all':
          count = products.length;
          break;
        case 'active':
          count = products.filter(p => p.status === 'active').length;
          break;
        case 'inactive':
          count = products.filter(p => p.status === 'inactive').length;
          break;
        case 'pending':
          count = products.filter(p => p.status === 'pending').length;
          break;
        case 'low-stock':
          count = products.filter(p => p.stock < 10).length;
          break;
        case 'hot-sale':
          count = products.filter(p => p.tags && p.tags.includes('hot')).length;
          break;
        default:
          count = 0;
      }
      
      return {
        ...tab,
        count: count
      };
    });
    
    this.setData({
      statusTabs: statusTabs
    });
  },

  // 更新筛选高亮
  updateFilterHighlight: function(filter) {
    // 可以添加动画效果或视觉反馈
    console.log('当前筛选:', filter);
  },

  // 下拉刷新
  onRefresh: function() {
    this.setData({
      isRefreshing: true
    });
    this.loadProducts(true);
    this.loadStats();
  },

  // 加载更多
  loadMoreProducts: function() {
    if (this.data.hasMore && !this.data.isLoading) {
      this.setData({
        page: this.data.page + 1
      });
      this.loadProducts();
    }
  },

  // 切换商品状态
  toggleProductStatus: async function(e) {
    const productId = e.currentTarget.dataset.id;
    const product = this.data.products.find(p => p.id === productId);
    
    if (!product) return;

    const newStatus = product.status === 'active' ? 'inactive' : 'active';
    const statusText = newStatus === 'active' ? '上架' : '下架';

    try {
      wx.showLoading({
        title: `${statusText}中...`
      });

      await db.collection('products').doc(productId).update({
        data: {
          status: newStatus,
          updateTime: new Date()
        }
      });

      // 更新本地数据
      const products = this.data.products.map(p => 
        p.id === productId ? { ...p, status: newStatus } : p
      );

      this.setData({
        products: products
      });

      // 更新统计
      this.loadStats();

      wx.hideLoading();
      wx.showToast({
        title: `${statusText}成功`,
        icon: 'success'
      });

    } catch (error) {
      wx.hideLoading();
      console.error(`${statusText}失败:`, error);
      wx.showToast({
        title: `${statusText}失败`,
        icon: 'none'
      });
    }
  },

  // 编辑商品
  editProduct: function(e) {
    const productId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/productEditor/productEditor?id=${productId}`
    });
  },

  // 查看商品详情
  viewProductDetail: function(e) {
    const productId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/productEditor/productEditor?id=${productId}&mode=view`
    });
  },

  // 添加商品
  addProduct: function() {
    wx.navigateTo({
      url: '/pages/productEditor/productEditor'
    });
  },
  
  // 测试新商品上传页面
  testGoodsAdd: function() {
    wx.navigateTo({
      url: '/pages/admin/goodsAdd'
    });
  },

  // 显示快捷操作
  showQuickActions: function() {
    this.setData({
      showQuickPanel: true
    });
  },

  // 隐藏快捷操作
  hideQuickActions: function() {
    this.setData({
      showQuickPanel: false
    });
  },

  // 批量操作
  batchOperations: function() {
    this.setData({
      batchMode: true,
      showQuickPanel: false
    });
  },

  // 导入商品
  importProducts: function() {
    this.setData({
      showQuickPanel: false
    });
    
    wx.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['xlsx', 'xls'],
      success: (res) => {
        const tempFilePath = res.tempFiles[0].path;
        // 解析Excel文件并导入商品
        this.importFromFile(tempFilePath);
      },
      fail: () => {
        wx.showToast({
          title: '请选择Excel文件',
          icon: 'none'
        });
      }
    });
  },

  // 导出商品
  exportProducts: async function() {
    this.setData({
      showQuickPanel: false
    });

    try {
      wx.showLoading({
        title: '导出中...'
      });

      // 获取所有商品数据
      const result = await db.collection('products').get();
      const products = result.data;

      // 生成CSV内容
      const csvContent = this.generateCSV(products);
      
      // 写入临时文件
      const fs = wx.getFileSystemManager();
      const fileName = `products_${Date.now()}.csv`;
      const filePath = `${wx.env.USER_DATA_PATH}/${fileName}`;

      fs.writeFile({
        filePath: filePath,
        data: csvContent,
        encoding: 'utf8',
        success: () => {
          wx.hideLoading();
          
          // 分享文件
          wx.shareFileMessage({
            filePath: filePath,
            fileName: fileName,
            success: () => {
              wx.showToast({
                title: '导出成功',
                icon: 'success'
              });
            },
            fail: () => {
              wx.showToast({
                title: '分享失败',
                icon: 'none'
              });
            }
          });
        },
        fail: (error) => {
          wx.hideLoading();
          console.error('导出失败:', error);
          wx.showToast({
            title: '导出失败',
            icon: 'none'
          });
        }
      });

    } catch (error) {
      wx.hideLoading();
      console.error('导出失败:', error);
      wx.showToast({
        title: '导出失败',
        icon: 'none'
      });
    }
  },

  // 生成CSV内容
  generateCSV: function(products) {
    const headers = ['商品名称', 'SKU', '分类', '价格', '库存', '状态', '创建时间'];
    const rows = products.map(product => [
      product.name || '',
      product.sku || '',
      product.category || '',
      product.price || 0,
      product.stock || 0,
      product.status || '',
      product.createTime || ''
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    return '\ufeff' + csvContent; // 添加BOM以支持中文
  },

  // 分类管理
  categoryManage: function() {
    this.setData({
      showQuickPanel: false
    });
    
    wx.navigateTo({
      url: '/pages/categoryManage/categoryManage'
    });
  },

  // 全选
  onSelectAll: function(e) {
    const checked = e.detail.value.includes('all');
    this.setData({
      selectAll: checked,
      selectedProducts: checked ? this.data.products.map(p => p.id) : []
    });
  },

  // 批量上架
  batchApprove: async function() {
    await this.batchUpdateStatus('active', '上架');
  },

  // 批量下架
  batchReject: async function() {
    await this.batchUpdateStatus('inactive', '下架');
  },

  // 批量删除
  batchDelete: async function() {
    const selectedIds = this.data.selectedProducts;
    if (selectedIds.length === 0) {
      wx.showToast({
        title: '请选择商品',
        icon: 'none'
      });
      return;
    }

    wx.showModal({
      title: '确认删除',
      content: `确定要删除选中的${selectedIds.length}个商品吗？此操作不可恢复`,
      success: async (res) => {
        if (res.confirm) {
          await this.batchDeleteProducts();
        }
      }
    });
  },

  // 批量更新状态
  batchUpdateStatus: async function(status, action) {
    const selectedIds = this.data.selectedProducts;
    if (selectedIds.length === 0) {
      wx.showToast({
        title: '请选择商品',
        icon: 'none'
      });
      return;
    }

    try {
      wx.showLoading({
        title: `${action}中...`
      });

      // 批量更新操作
      const batch = db.batch();
      selectedIds.forEach(id => {
        batch.collection('products').doc(id).update({
          data: {
            status: status,
            updateTime: new Date()
          }
        });
      });

      await batch.commit();

      // 更新本地数据
      const products = this.data.products.map(p => 
        selectedIds.includes(p.id) ? { ...p, status } : p
      );

      this.setData({
        products: products,
        batchMode: false,
        selectedProducts: [],
        selectAll: false
      });

      // 更新统计
      this.loadStats();

      wx.hideLoading();
      wx.showToast({
        title: `${action}成功`,
        icon: 'success'
      });

    } catch (error) {
      wx.hideLoading();
      console.error(`批量${action}失败:`, error);
      wx.showToast({
        title: `批量${action}失败`,
        icon: 'none'
      });
    }
  },

  // 批量删除商品
  batchDeleteProducts: async function() {
    const selectedIds = this.data.selectedProducts;

    try {
      wx.showLoading({
        title: '删除中...'
      });

      // 批量删除操作
      const batch = db.batch();
      selectedIds.forEach(id => {
        batch.collection('products').doc(id).remove();
      });

      await batch.commit();

      // 更新本地数据
      const products = this.data.products.filter(p => !selectedIds.includes(p.id));

      this.setData({
        products: products,
        batchMode: false,
        selectedProducts: [],
        selectAll: false
      });

      // 更新统计
      this.loadStats();

      wx.hideLoading();
      wx.showToast({
        title: '删除成功',
        icon: 'success'
      });

    } catch (error) {
      wx.hideLoading();
      console.error('批量删除失败:', error);
      wx.showToast({
        title: '删除失败',
        icon: 'none'
      });
    }
  },

  // 图片加载错误处理
  onImageError: function(e) {
    const index = e.currentTarget.dataset.index;
    const products = this.data.products;
    
    if (products[index]) {
      products[index].images[0] = '/images/placeholder.png';
      this.setData({
        products: products
      });
      
      // 显示错误提示
      wx.showToast({
        title: '图片加载失败',
        icon: 'none',
        duration: 2000
      });
    }
  },

  // 视频播放事件处理
  onVideoPlay: function(e) {
    const index = e.currentTarget.dataset.index;
    const products = this.data.products;
    
    if (products[index]) {
      products[index].isPlaying = true;
      this.setData({
        products: products
      });
    }
  },

  // 视频暂停事件处理
  onVideoPause: function(e) {
    const index = e.currentTarget.dataset.index;
    const products = this.data.products;
    
    if (products[index]) {
      products[index].isPlaying = false;
      this.setData({
        products: products
      });
    }
  },

  // 视频播放/暂停控制
  toggleVideoPlay: function(e) {
    const productId = e.currentTarget.dataset.id;
    const index = e.currentTarget.dataset.index;
    const products = this.data.products;
    
    // 查找视频组件
    const videoContext = wx.createVideoContext(`video-${productId}`);
    
    if (videoContext) {
      // 检查当前播放状态
      const isPlaying = products[index].isPlaying || false;
      
      if (isPlaying) {
        // 暂停视频
        videoContext.pause();
        products[index].isPlaying = false;
      } else {
        // 暂停所有其他视频
        products.forEach((product, idx) => {
          if (idx !== index && product.isPlaying) {
            const otherVideoContext = wx.createVideoContext(`video-${product.id}`);
            otherVideoContext && otherVideoContext.pause();
            product.isPlaying = false;
          }
        });
        
        // 播放当前视频
        videoContext.play();
        products[index].isPlaying = true;
      }
      
      this.setData({
        products: products
      });
    }
  },

  // ========================
  // 拖拽排序功能
  // ========================
  
  // 开始拖拽
  onDragStart: function(e) {
    const index = e.currentTarget.dataset.index;
    const product = this.data.products[index];
    
    this.setData({
      dragMode: true,
      dragItem: product
    });
    
    // 震动反馈
    wx.vibrateShort();
  },

  // 拖拽移动
  onDragMove: function(e) {
    // 微信小程序中拖拽移动的处理
    e.touches && e.touches[0] && e.preventDefault();
  },

  // 结束拖拽
  onDragEnd: function(e) {
    const fromIndex = e.currentTarget.dataset.index;
    const toIndex = this.findDropIndex(e.changedTouches[0]);
    
    if (toIndex !== null && toIndex !== fromIndex) {
      this.moveProduct(fromIndex, toIndex);
    }
    
    this.setData({
      dragMode: false,
      dragItem: null
    });
  },

  // 查找放置位置
  findDropIndex: function(touch) {
    const products = this.data.products;
    const itemHeight = 200; // 估算的商品卡片高度
    const scrollTop = 0; // 当前滚动位置，需要实际获取
    
    for (let i = 0; i < products.length; i++) {
      const itemTop = i * itemHeight + scrollTop;
      const itemBottom = itemTop + itemHeight;
      
      if (touch.clientY >= itemTop && touch.clientY <= itemBottom) {
        return i;
      }
    }
    return products.length - 1;
  },

  // 移动商品位置
  moveProduct: function(fromIndex, toIndex) {
    const products = this.data.products.slice();
    const [movedProduct] = products.splice(fromIndex, 1);
    products.splice(toIndex, 0, movedProduct);
    
    this.setData({
      products: products
    });
    
    // 保存排序到数据库
    this.saveProductOrder();
    
    wx.showToast({
      title: '排序已更新',
      icon: 'success',
      duration: 1500
    });
  },

  // 保存商品排序
  saveProductOrder: async function() {
    try {
      const products = this.data.products;
      const updatePromises = products.map((product, index) => {
        return db.collection('products').doc(product.id).update({
          data: {
            sortOrder: index,
            updateTime: new Date()
          }
        });
      });
      
      await Promise.all(updatePromises);
    } catch (error) {
      console.error('保存排序失败:', error);
    }
  },

  // ========================
  // 快速编辑功能
  // ========================
  
  // 显示快速编辑
  showQuickEdit: function(e) {
    const productId = e.currentTarget.dataset.id;
    const product = this.data.products.find(p => p.id === productId);
    
    if (!product) return;
    
    // 查找分类索引
    const categoryIndex = this.data.categoryOptions.findIndex(
      cat => cat.value === product.category
    );
    
    this.setData({
      showQuickEdit: true,
      editForm: {
        id: product.id,
        name: product.name || '',
        sku: product.sku || '',
        price: product.price || '0.00',
        stock: product.stock || '0',
        category: product.category || '',
        categoryIndex: categoryIndex >= 0 ? categoryIndex : 0,
        status: product.status || 'active',
        description: product.description || ''
      },
      errors: {}
    });
  },

  // 隐藏快速编辑
  hideQuickEdit: function() {
    this.setData({
      showQuickEdit: false,
      editForm: {
        id: '',
        name: '',
        sku: '',
        price: '',
        stock: '',
        category: '',
        categoryIndex: 0,
        status: 'active',
        description: ''
      },
      errors: {}
    });
  },

  // 编辑表单输入
  onEditInputChange: function(e) {
    const field = e.currentTarget.dataset.field;
    const value = e.detail.value;
    const editForm = this.data.editForm;
    const errors = this.data.errors;
    
    // 清除该字段的错误
    delete errors[field];
    
    // 实时验证
    this.validateField(field, value);
    
    editForm[field] = value;
    
    this.setData({
      editForm: editForm,
      errors: errors
    });
  },

  // 分类选择变化
  onCategoryChange: function(e) {
    const index = e.detail.value;
    const category = this.data.categoryOptions[index];
    
    this.setData({
      'editForm.categoryIndex': index,
      'editForm.category': category.value
    });
  },

  // 状态选择变化
  onStatusChange: function(e) {
    this.setData({
      'editForm.status': e.detail.value
    });
  },

  // 表单字段验证
  validateField: function(field, value) {
    const errors = this.data.errors;
    
    switch (field) {
      case 'name':
        if (!value || value.trim().length === 0) {
          errors[field] = '商品名称不能为空';
        } else if (value.length > 100) {
          errors[field] = '商品名称不能超过100个字符';
        } else {
          delete errors[field];
        }
        break;
        
      case 'sku':
        if (!value || value.trim().length === 0) {
          errors[field] = 'SKU不能为空';
        } else if (value.length > 50) {
          errors[field] = 'SKU不能超过50个字符';
        } else {
          delete errors[field];
        }
        break;
        
      case 'price':
        const price = parseFloat(value);
        if (!value || isNaN(price) || price < 0) {
          errors[field] = '请输入有效的价格';
        } else if (price > 999999) {
          errors[field] = '价格不能超过999999元';
        } else {
          delete errors[field];
        }
        break;
        
      case 'stock':
        const stock = parseInt(value);
        if (!value || isNaN(stock) || stock < 0) {
          errors[field] = '请输入有效的库存数量';
        } else if (stock > 999999) {
          errors[field] = '库存不能超过999999';
        } else {
          delete errors[field];
        }
        break;
        
      case 'description':
        if (value && value.length > 500) {
          errors[field] = '描述不能超过500个字符';
        } else {
          delete errors[field];
        }
        break;
    }
    
    this.setData({
      errors: errors
    });
  },

  // 验证整个表单
  validateForm: function() {
    const editForm = this.data.editForm;
    const errors = {};
    
    // 验证所有必填字段
    if (!editForm.name || editForm.name.trim().length === 0) {
      errors.name = '商品名称不能为空';
    }
    
    if (!editForm.sku || editForm.sku.trim().length === 0) {
      errors.sku = 'SKU不能为空';
    }
    
    const price = parseFloat(editForm.price);
    if (!editForm.price || isNaN(price) || price < 0) {
      errors.price = '请输入有效的价格';
    }
    
    const stock = parseInt(editForm.stock);
    if (!editForm.stock || isNaN(stock) || stock < 0) {
      errors.stock = '请输入有效的库存数量';
    }
    
    this.setData({
      errors: errors
    });
    
    return Object.keys(errors).length === 0;
  },

  // 保存快速编辑
  saveQuickEdit: async function() {
    // 表单验证
    if (!this.validateForm()) {
      wx.showToast({
        title: '请检查表单填写',
        icon: 'none',
        duration: 2000
      });
      return;
    }
    
    const editForm = this.data.editForm;
    
    try {
      wx.showLoading({
        title: '保存中...'
      });
      
      await db.collection('products').doc(editForm.id).update({
        data: {
          name: editForm.name.trim(),
          sku: editForm.sku.trim(),
          price: priceFormatter.format(editForm.price),
          stock: parseInt(editForm.stock),
          category: editForm.category,
          status: editForm.status,
          description: editForm.description.trim(),
          updateTime: new Date()
        }
      });
      
      // 更新本地数据
      const products = this.data.products.map(product => {
        if (product.id === editForm.id) {
          return {
            ...product,
            ...editForm
          };
        }
        return product;
      });
      
      this.setData({
        products: products,
        showQuickEdit: false
      });
      
      // 更新统计信息
      this.loadStats();
      
      wx.hideLoading();
      wx.showToast({
        title: '保存成功',
        icon: 'success'
      });
      
    } catch (error) {
      wx.hideLoading();
      console.error('保存失败:', error);
      wx.showToast({
        title: '保存失败，请重试',
        icon: 'none'
      });
    }
  },

  // 长按商品卡片进行批量选择
  onProductLongPress: function(e) {
    const productId = e.currentTarget.dataset.id;
    const selectedProducts = this.data.selectedProducts;
    
    if (this.data.batchMode) {
      // 切换选择状态
      const newSelectedProducts = selectedProducts.includes(productId) 
        ? selectedProducts.filter(id => id !== productId)
        : [...selectedProducts, productId];
      
      this.setData({
        selectedProducts: newSelectedProducts,
        selectAll: newSelectedProducts.length === this.data.products.length
      });
      
      // 震动反馈
      wx.vibrateShort();
    } else {
      // 进入批量选择模式
      this.setData({
        batchMode: true,
        selectedProducts: [productId]
      });
      
      wx.vibrateShort();
      wx.showToast({
        title: '已进入批量选择模式',
        icon: 'success',
        duration: 1500
      });
    }
  },

  // 退出批量选择模式
  exitBatchMode: function() {
    this.setData({
      batchMode: false,
      selectedProducts: [],
      selectAll: false
    });
    
    wx.showToast({
      title: '已退出批量选择',
      icon: 'success',
      duration: 1500
    });
  },

  // 复制商品信息
  copyProductInfo: function(e) {
    const productId = e.currentTarget.dataset.id;
    const product = this.data.products.find(p => p.id === productId);
    
    if (product) {
      const info = `商品名称: ${product.name}\nSKU: ${product.sku}\n价格: ¥${product.price}\n库存: ${product.stock}`;
      
      wx.setClipboardData({
        data: info,
        success: () => {
          wx.showToast({
            title: '已复制到剪贴板',
            icon: 'success'
          });
        },
        fail: () => {
          wx.showToast({
            title: '复制失败',
            icon: 'none'
          });
        }
      });
    }
  },

  // 快速切换商品状态（双击）
  onProductDoubleTap: function(e) {
    // 防抖处理，避免连续双击
    if (this.lastTapTime && Date.now() - this.lastTapTime < 300) {
      clearTimeout(this.doubleTapTimer);
      this.toggleProductStatus(e);
      this.lastTapTime = null;
    } else {
      this.lastTapTime = Date.now();
      this.doubleTapTimer = setTimeout(() => {
        this.lastTapTime = null;
      }, 300);
    }
  },

  // 滑动删除商品
  onProductSwipe: function(e) {
    const productId = e.currentTarget.dataset.id;
    const product = this.data.products.find(p => p.id === productId);
    
    if (product) {
      wx.showModal({
        title: '确认删除',
        content: `确定要删除"${product.name}"吗？此操作不可恢复`,
        confirmColor: '#EF4444',
        success: (res) => {
          if (res.confirm) {
            this.deleteProduct(e);
          }
        }
      });
    }
  },

  // ========================
  // 高级筛选功能
  // ========================
  
  // 切换高级筛选面板 - 优化版
  toggleAdvancedFilter: function() {
    const show = !this.data.showAdvancedFilter;
    this.setData({
      showAdvancedFilter: show
    });
    
    // 更新筛选条件计数
    this.updateFilterCount();
    
    // 添加动画效果
    if (show) {
      wx.createSelectorQuery()
        .select('.advanced-filter-section')
        .boundingClientRect()
        .exec((res) => {
          if (res[0]) {
            // 可以添加滚动到筛选区域的动画
          }
        });
    }
  },

  // 更新筛选条件计数
  updateFilterCount: function() {
    const { advancedFilters } = this.data;
    let count = 0;
    
    // 统计激活的筛选条件
    if (advancedFilters.minPrice || advancedFilters.maxPrice) count++;
    if (advancedFilters.stockFilter && advancedFilters.stockFilter !== 0) count++;
    if (advancedFilters.createDate) count++;
    if (advancedFilters.tag) count++;
    
    this.setData({
      hasActiveFilters: count > 0,
      activeFilterCount: count
    });
  },

  // 高级筛选条件变化 - 实时更新结果
  onAdvancedFilterChange: function(e) {
    const field = e.currentTarget.dataset.field;
    const value = e.detail.value;
    
    this.setData({
      [`advancedFilters.${field}`]: value,
      isFiltering: true
    });
    
    // 实时更新筛选结果
    this.debouncedSearch();
  },
  
  // 分类筛选变更
  onCategoryFilterChange: function(e) {
    const index = e.detail.value;
    this.setData({
      'advancedFilters.categoryIndex': index,
      isFiltering: true
    });
    
    // 实时更新筛选结果
    this.debouncedSearch();
  },
  
  // 筛选逻辑变更
  onLogicChange: function(e) {
    const logic = e.currentTarget.dataset.logic;
    this.setData({
      filterLogic: logic,
      isFiltering: true
    });
    
    // 实时更新筛选结果
    this.debouncedSearch();
  },
  
  // 保存筛选条件
  saveFilter: function() {
    const { advancedFilters, filterLogic, searchKeyword } = this.data;
    
    wx.showModal({
      title: '保存筛选条件',
      content: '请为当前筛选条件命名',
      editable: true,
      placeholderText: '筛选条件名称',
      success: (res) => {
        if (res.confirm && res.content) {
          const filterName = res.content.trim();
          if (filterName) {
            const savedFilter = {
              id: Date.now().toString(),
              name: filterName,
              filters: advancedFilters,
              logic: filterLogic,
              searchKeyword: searchKeyword,
              createTime: new Date().toISOString()
            };
            
            const savedFilters = [...this.data.savedFilters, savedFilter];
            this.setData({ savedFilters });
            
            // 保存到本地缓存
            wx.setStorageSync('productManager_savedFilters', savedFilters);
            
            wx.showToast({
              title: '筛选条件已保存',
              icon: 'success'
            });
          }
        }
      }
    });
  },
  
  // 加载筛选条件
  loadFilter: function() {
    // 从本地缓存获取保存的筛选条件
    const savedFilters = wx.getStorageSync('productManager_savedFilters') || [];
    this.setData({ savedFilters });
    
    if (savedFilters.length === 0) {
      wx.showToast({
        title: '暂无保存的筛选条件',
        icon: 'none'
      });
      return;
    }
    
    // 显示筛选条件选择面板
    const filterNames = savedFilters.map(filter => filter.name);
    wx.showActionSheet({
      itemList: filterNames,
      success: (res) => {
        const selectedFilter = savedFilters[res.tapIndex];
        this.setData({
          advancedFilters: selectedFilter.filters,
          filterLogic: selectedFilter.logic,
          searchKeyword: selectedFilter.searchKeyword,
          isFiltering: true
        });
        
        // 应用筛选条件
        this.performSearch();
      }
    });
  },

  // 库存筛选变化 - 实时更新
  onStockFilterChange: function(e) {
    this.setData({
      'advancedFilters.stockFilter': e.detail.value,
      isFiltering: true
    });
    
    // 实时更新筛选结果
    this.debouncedSearch();
  },

  // 创建时间变化 - 实时更新
  onCreateDateChange: function(e) {
    this.setData({
      'advancedFilters.createDate': e.detail.value,
      isFiltering: true
    });
    
    // 实时更新筛选结果
    this.debouncedSearch();
  },

  // 标签筛选变化 - 实时更新
  onTagFilterChange: function(e) {
    const tag = e.currentTarget.dataset.tag;
    const newTag = this.data.advancedFilters.tag === tag ? '' : tag;
    
    this.setData({
      'advancedFilters.tag': newTag,
      isFiltering: true
    });
    
    // 实时更新筛选结果
    this.debouncedSearch();
  },

  // 重置高级筛选 - 实时更新
  resetAdvancedFilter: function() {
    this.setData({
      advancedFilters: {
        minPrice: '',
        maxPrice: '',
        stockFilter: 0,
        createDate: '',
        tag: '',
        categoryIndex: 0
      },
      filterLogic: 'and',
      searchKeyword: '',
      isFiltering: true
    });
    
    // 实时更新筛选结果
    this.loadProducts(true);
    
    wx.showToast({
      title: '筛选条件已重置',
      icon: 'success',
      duration: 1500
    });
  },
  
  // 移动端筛选面板切换
  toggleMobileFilter: function() {
    this.setData({
      showMobileFilter: !this.data.showMobileFilter
    });
  },
  
  // ========================
  // 虚拟滚动功能
  // ========================
  
  // 滚动事件处理 - 合并版本
  onScroll: function(e) {
    const scrollTop = e.detail.scrollTop;
    const windowHeight = wx.getSystemInfoSync().windowHeight;
    
    this.setData({ 
      scrollTop: scrollTop,
      visibleRange: {
        start: Math.max(0, Math.floor(scrollTop / 200) - 3),
        end: Math.min(this.data.products.length, Math.ceil((scrollTop + windowHeight) / 200) + 3)
      }
    });
    this.updateVisibleProducts(scrollTop);
  },
  
  // 更新可见商品列表
  updateVisibleProducts: function(scrollTop) {
    const { products, itemHeight, visibleCount, bufferCount } = this.data;
    
    // 计算起始索引和结束索引
    const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - bufferCount);
    const endIndex = Math.min(
      products.length,
      Math.ceil(scrollTop / itemHeight) + visibleCount + bufferCount
    );
    
    // 计算偏移量
    const offsetTop = startIndex * itemHeight;
    
    // 获取可见商品
    const visibleProducts = products.slice(startIndex, endIndex);
    
    this.setData({
      visibleProducts,
      offsetTop
    });
  },
  
  // 计算虚拟滚动总高度
  calculateTotalHeight: function() {
    const { products, itemHeight } = this.data;
    const totalHeight = products.length * itemHeight;
    this.setData({ totalHeight });
  },

  // ========================
  // 视觉反馈增强
  // ========================
  
  // 显示操作指示器
  showActionIndicator: function(message, type = 'info', duration = 2000) {
    const indicatorId = `indicator_${Date.now()}`;
    
    this.setData({
      [indicatorId]: {
        message,
        type,
        visible: true
      }
    });
    
    setTimeout(() => {
      this.setData({
        [indicatorId]: null
      });
    }, duration);
  },

  // ========================
  // 统一搜索与筛选功能
  // ========================
  
  // 切换筛选面板显示状态
  toggleFilterPanel: function() {
    const showFilterPanel = !this.data.showFilterPanel;
    this.setData({
      showFilterPanel: showFilterPanel
    });
    
    // 震动反馈
    if (wx.vibrateShort) {
      wx.vibrateShort();
    }
    
    // 显示操作提示
    this.showActionIndicator(
      showFilterPanel ? '筛选面板已展开' : '筛选面板已收起', 
      'info', 
      1000
    );
  },
  
  // 快捷筛选切换
  onQuickFilterChange: function(e) {
    const filterValue = e.currentTarget.dataset.filter;
    const currentFilter = this.data.currentQuickFilter;
    
    // 震动反馈
    if (wx.vibrateShort) {
      wx.vibrateShort();
    }
    
    if (currentFilter === filterValue) {
      // 取消选择
      this.setData({
        currentQuickFilter: null
      });
      this.applyQuickFilter(null);
    } else {
      // 选择新的筛选
      this.setData({
        currentQuickFilter: filterValue
      });
      this.applyQuickFilter(filterValue);
    }
  },
  
  // 应用快捷筛选
  applyQuickFilter: function(filterValue) {
    let filteredProducts = [...this.data.products];
    
    switch (filterValue) {
      case 'low_stock':
        filteredProducts = filteredProducts.filter(p => p.stock < 10);
        break;
      case 'on_sale':
        filteredProducts = filteredProducts.filter(p => p.status === 'active');
        break;
      case 'off_sale':
        filteredProducts = filteredProducts.filter(p => p.status === 'inactive');
        break;
      case 'pending':
        filteredProducts = filteredProducts.filter(p => p.status === 'pending');
        break;
      case 'discount':
        filteredProducts = filteredProducts.filter(p => p.originalPrice && p.originalPrice > p.price);
        break;
      default:
        // 不使用快捷筛选
        break;
    }
    
    this.setData({
      filteredProducts: filteredProducts,
      hasActiveFilters: filterValue !== null
    });
    
    // 更新快捷筛选统计
    this.updateQuickFilterStats();
  },
  
  // 更新快捷筛选统计
  updateQuickFilterStats: function() {
    const products = this.data.products;
    const stats = {
      low_stock: products.filter(p => p.stock < 10).length,
      on_sale: products.filter(p => p.status === 'active').length,
      off_sale: products.filter(p => p.status === 'inactive').length,
      pending: products.filter(p => p.status === 'pending').length,
      discount: products.filter(p => p.originalPrice && p.originalPrice > p.price).length
    };
    
    const quickFilterTabs = [
      { label: '低库存', value: 'low_stock', icon: '⚠️', count: stats.low_stock },
      { label: '在售中', value: 'on_sale', icon: '🛒', count: stats.on_sale },
      { label: '已下架', value: 'off_sale', icon: '📦', count: stats.off_sale },
      { label: '待审核', value: 'pending', icon: '⏳', count: stats.pending },
      { label: '有优惠', value: 'discount', icon: '💸', count: stats.discount }
    ];
    
    this.setData({
      quickFilterTabs: quickFilterTabs
    });
  },
  
  // 应用高级筛选
  applyFilters: function() {
    const { advancedFilters, products, filterLogic } = this.data;
    let filteredProducts = [...products];
    
    // 构建筛选条件数组
    const conditions = [];
    
    // 分类筛选
    if (advancedFilters.categoryIndex > 0) {
      const category = this.data.categoryOptions[advancedFilters.categoryIndex].name;
      conditions.push(p => p.category === category);
    }
    
    // 价格范围筛选
    if (advancedFilters.minPrice) {
      conditions.push(p => p.price >= parseFloat(advancedFilters.minPrice));
    }
    if (advancedFilters.maxPrice) {
      conditions.push(p => p.price <= parseFloat(advancedFilters.maxPrice));
    }
    
    // 库存状态筛选
    if (advancedFilters.stockFilter > 0) {
      const stockOption = this.data.stockFilterOptions[advancedFilters.stockFilter];
      switch (stockOption.value) {
        case 'low':
          conditions.push(p => p.stock < 10);
          break;
        case 'normal':
          conditions.push(p => p.stock >= 10 && p.stock <= 100);
          break;
        case 'high':
          conditions.push(p => p.stock > 100);
          break;
      }
    }
    
    // 状态筛选
    if (advancedFilters.status) {
      conditions.push(p => p.status === advancedFilters.status);
    }
    
    // 标签筛选
    if (advancedFilters.tag) {
      conditions.push(p => p.tags && p.tags.includes(advancedFilters.tag));
    }
    
    // 日期筛选
    if (advancedFilters.createDate) {
      conditions.push(p => p.createTime && p.createTime.includes(advancedFilters.createDate));
    }
    
    // 应用筛选逻辑
    if (conditions.length > 0) {
      if (filterLogic === 'and') {
        // 与逻辑：所有条件都要满足
        filteredProducts = filteredProducts.filter(p => {
          return conditions.every(condition => condition(p));
        });
      } else {
        // 或逻辑：至少满足一个条件
        filteredProducts = filteredProducts.filter(p => {
          return conditions.some(condition => condition(p));
        });
      }
    }
    
    // 更新数据
    this.setData({
      filteredProducts: filteredProducts,
      hasActiveFilters: conditions.length > 0,
      activeFilterCount: conditions.length
    });
    
    // 震动反馈
    if (wx.vibrateShort) {
      wx.vibrateShort();
    }
    
    // 显示操作结果
    this.showActionIndicator(
      `已应用 ${conditions.length} 个筛选条件，找到 ${filteredProducts.length} 个商品`,
      'success',
      2000
    );
    
    // 自动收起筛选面板
    if (this.data.showFilterPanel) {
      setTimeout(() => {
        this.setData({
          showFilterPanel: false
        });
      }, 500);
    }
  },
  
  // 重置筛选条件
  resetAdvancedFilter: function() {
    this.setData({
      advancedFilters: {
        categoryIndex: 0,
        minPrice: '',
        maxPrice: '',
        stockFilter: 0,
        status: '',
        tag: '',
        createDate: ''
      },
      currentQuickFilter: null,
      filteredProducts: [...this.data.products],
      hasActiveFilters: false,
      activeFilterCount: 0
    });
    
    // 震动反馈
    if (wx.vibrateShort) {
      wx.vibrateShort();
    }
    
    this.showActionIndicator('筛选条件已重置', 'info', 1500);
  },
  
  // 搜索框获得焦点
  onSearchFocus: function() {
    this.setData({
      showSearchHistory: true
    });
    
    // 显示搜索历史
    const searchHistory = wx.getStorageSync('productSearchHistory') || [];
    this.setData({
      searchHistory: searchHistory.slice(0, 5)
    });
  },
  
  // 搜索框失去焦点
  onSearchBlur: function() {
    setTimeout(() => {
      this.setData({
        showSearchHistory: false
      });
    }, 200);
  },
  
  // 清除搜索
  clearSearch: function() {
    this.setData({
      searchKeyword: '',
      filteredProducts: [...this.data.products]
    });
    
    // 震动反馈
    if (wx.vibrateShort) {
      wx.vibrateShort();
    }
  },
  
  // 搜索输入
  onSearchInput: function(e) {
    const keyword = e.detail.value;
    this.setData({
      searchKeyword: keyword
    });
    
    // 防抖搜索
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.performSearch(keyword);
    }, 300);
  },
  
  // 执行搜索
  performSearch: function(keyword) {
    const products = this.data.products;
    let filteredProducts = products;
    
    if (keyword.trim()) {
      filteredProducts = products.filter(p => {
        return (
          p.name.toLowerCase().includes(keyword.toLowerCase()) ||
          p.sku.toLowerCase().includes(keyword.toLowerCase()) ||
          p.category.toLowerCase().includes(keyword.toLowerCase()) ||
          (p.tags && p.tags.some(tag => tag.toLowerCase().includes(keyword.toLowerCase())))
        );
      });
      
      // 保存搜索历史
      this.saveSearchHistory(keyword);
    }
    
    this.setData({
      filteredProducts: filteredProducts
    });
  },
  
  // 保存搜索历史
  saveSearchHistory: function(keyword) {
    if (!keyword.trim()) return;
    
    let searchHistory = wx.getStorageSync('productSearchHistory') || [];
    
    // 移除重复项
    searchHistory = searchHistory.filter(item => item !== keyword);
    
    // 添加到开头
    searchHistory.unshift(keyword);
    
    // 限制历史记录数量
    if (searchHistory.length > 10) {
      searchHistory = searchHistory.slice(0, 10);
    }
    
    wx.setStorageSync('productSearchHistory', searchHistory);
  },
  
  // 搜索确认
  onSearchConfirm: function() {
    // 收起键盘
    wx.hideKeyboard();
    
    // 震动反馈
    if (wx.vibrateShort) {
      wx.vibrateShort();
    }
    
    this.showActionIndicator(
      `搜索完成，找到 ${this.data.filteredProducts.length} 个商品`,
      'success',
      1500
    );
  },
  
  // 初始化筛选数据
  initFilterData: function() {
    // 分类选项
    const categoryOptions = [
      { name: '全部分类', value: 'all' },
      { name: '电子产品', value: 'electronics' },
      { name: '服装鞋帽', value: 'clothing' },
      { name: '家居用品', value: 'home' },
      { name: '食品饮料', value: 'food' },
      { name: '美妆个护', value: 'beauty' }
    ];
    
    // 库存状态选项
    const stockFilterOptions = [
      { label: '全部库存', value: 'all' },
      { label: '低库存 (<10)', value: 'low' },
      { label: '正常库存 (10-100)', value: 'normal' },
      { label: '高库存 (>100)', value: 'high' }
    ];
    
    // 状态筛选选项
    const statusFilterOptions = [
      { label: '全部状态', value: '' },
      { label: '在售中', value: 'active' },
      { label: '已下架', value: 'inactive' },
      { label: '待审核', value: 'pending' }
    ];
    
    // 标签选项
    const tagOptions = [
      { label: '新品', value: 'new' },
      { label: '热销', value: 'hot' },
      { label: '推荐', value: 'recommended' },
      { label: '限时优惠', value: 'discount' }
    ];
    
    // 高级筛选条件
    const advancedFilters = {
      categoryIndex: 0,
      minPrice: '',
      maxPrice: '',
      stockFilter: 0,
      status: '',
      tag: '',
      createDate: ''
    };
    
    this.setData({
      categoryOptions: categoryOptions,
      stockFilterOptions: stockFilterOptions,
      statusFilterOptions: statusFilterOptions,
      tagOptions: tagOptions,
      advancedFilters: advancedFilters,
      showFilterPanel: false,
      currentQuickFilter: null,
      hasActiveFilters: false,
      activeFilterCount: 0,
      filterLogic: 'and' // 默认使用与逻辑
    });
    
    // 更新快捷筛选统计
    this.updateQuickFilterStats();
  },
  
  // ========================
  // 智能交互与简化操作
  // ========================
  
  // 智能搜索建议
  showSmartSearchSuggestions: function(keyword) {
    if (!keyword || keyword.length < 2) return;
    
    const suggestions = [];
    const products = this.data.products;
    
    // 搜索商品名称建议
    const nameMatches = products
      .filter(p => p.name.toLowerCase().includes(keyword.toLowerCase()))
      .slice(0, 3)
      .map(p => ({ type: 'product', text: p.name, icon: '📦' }));
    
    suggestions.push(...nameMatches);
    
    // 搜索分类建议
    const categoryMatches = this.data.categoryOptions
      .filter(cat => cat.name.toLowerCase().includes(keyword.toLowerCase()) && cat.value !== 'all')
      .slice(0, 2)
      .map(cat => ({ type: 'category', text: cat.name, icon: '📂' }));
    
    suggestions.push(...categoryMatches);
    
    // 搜索标签建议
    const tagMatches = this.data.tagOptions
      .filter(tag => tag.label.toLowerCase().includes(keyword.toLowerCase()))
      .slice(0, 2)
      .map(tag => ({ type: 'tag', text: tag.label, icon: '🏷️' }));
    
    suggestions.push(...tagMatches);
    
    this.setData({
      searchSuggestions: suggestions.slice(0, 5)
    });
  },
  
  // 一键应用智能筛选
  applySmartFilter: function(suggestion) {
    if (!suggestion) return;
    
    // 震动反馈
    if (wx.vibrateShort) {
      wx.vibrateShort();
    }
    
    switch (suggestion.type) {
      case 'product':
        // 直接搜索该商品名称
        this.setData({
          searchKeyword: suggestion.text
        });
        this.performSearch(suggestion.text);
        break;
        
      case 'category':
        // 筛选该分类
        const categoryIndex = this.data.categoryOptions.findIndex(cat => cat.name === suggestion.text);
        if (categoryIndex > -1) {
          this.setData({
            'advancedFilters.categoryIndex': categoryIndex
          });
          this.applyFilters();
        }
        break;
        
      case 'tag':
        // 筛选该标签
        this.setData({
          'advancedFilters.tag': suggestion.text
        });
        this.applyFilters();
        break;
    }
    
    // 收起搜索建议
    this.setData({
      showSearchHistory: false,
      searchSuggestions: []
    });
  },
  
  // 自动检测常用筛选模式
  detectCommonFilterPatterns: function() {
    const products = this.data.products;
    const patterns = [];
    
    // 检测低库存商品
    const lowStockCount = products.filter(p => p.stock < 10).length;
    if (lowStockCount > 0) {
      patterns.push({
        type: 'low_stock',
        label: `低库存商品 (${lowStockCount}个)`,
        description: '库存数量少于10件的商品',
        icon: '⚠️',
        priority: 1
      });
    }
    
    // 检测长期未更新的商品
    const now = new Date();
    const outdatedProducts = products.filter(p => {
      if (!p.updateTime) return false;
      const updateDate = new Date(p.updateTime);
      const diffDays = (now - updateDate) / (1000 * 60 * 60 * 24);
      return diffDays > 30; // 超过30天未更新
    });
    
    if (outdatedProducts.length > 0) {
      patterns.push({
        type: 'outdated',
        label: `长期未更新 (${outdatedProducts.length}个)`,
        description: '超过30天未更新的商品',
        icon: '📅',
        priority: 2
      });
    }
    
    // 检测热门商品（基于销售数据）
    const hotProducts = products.filter(p => p.salesCount > 100);
    if (hotProducts.length > 0) {
      patterns.push({
        type: 'hot',
        label: `热销商品 (${hotProducts.length}个)`,
        description: '销量超过100件的商品',
        icon: '🔥',
        priority: 3
      });
    }
    
    // 按优先级排序
    patterns.sort((a, b) => a.priority - b.priority);
    
    this.setData({
      smartFilterPatterns: patterns.slice(0, 3)
    });
  },
  
  // 应用智能筛选模式
  applySmartFilterPattern: function(pattern) {
    if (!pattern) return;
    
    // 震动反馈
    if (wx.vibrateShort) {
      wx.vibrateShort();
    }
    
    let filteredProducts = [...this.data.products];
    
    switch (pattern.type) {
      case 'low_stock':
        filteredProducts = filteredProducts.filter(p => p.stock < 10);
        break;
        
      case 'outdated':
        const now = new Date();
        filteredProducts = filteredProducts.filter(p => {
          if (!p.updateTime) return false;
          const updateDate = new Date(p.updateTime);
          const diffDays = (now - updateDate) / (1000 * 60 * 60 * 24);
          return diffDays > 30;
        });
        break;
        
      case 'hot':
        filteredProducts = filteredProducts.filter(p => p.salesCount > 100);
        break;
    }
    
    this.setData({
      filteredProducts: filteredProducts,
      hasActiveFilters: true,
      currentQuickFilter: pattern.type
    });
    
    this.showActionIndicator(
      `已应用智能筛选：${pattern.label}`,
      'success',
      2000
    );
    
    // 自动展开筛选面板显示应用的条件
    this.setData({
      showFilterPanel: true
    });
  },
  
  // 简化筛选操作：一键清除所有筛选
  clearAllFilters: function() {
    this.setData({
      searchKeyword: '',
      currentQuickFilter: null,
      filteredProducts: [...this.data.products],
      hasActiveFilters: false,
      activeFilterCount: 0,
      showFilterPanel: false
    });
    
    // 重置高级筛选条件
    this.resetAdvancedFilter();
    
    // 震动反馈
    if (wx.vibrateShort) {
      wx.vibrateShort();
    }
    
    this.showActionIndicator('已清除所有筛选条件', 'info', 1500);
  },
  
  // 智能搜索输入优化
  onSmartSearchInput: function(e) {
    const keyword = e.detail.value;
    this.setData({
      searchKeyword: keyword
    });
    
    // 显示智能搜索建议
    this.showSmartSearchSuggestions(keyword);
    
    // 防抖搜索
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.performSearch(keyword);
    }, 300);
  },
  
  // 快捷操作：保存当前筛选条件
  saveCurrentFilter: function() {
    const filterConfig = {
      searchKeyword: this.data.searchKeyword,
      advancedFilters: this.data.advancedFilters,
      currentQuickFilter: this.data.currentQuickFilter,
      timestamp: new Date().getTime(),
      name: `筛选条件_${new Date().toLocaleDateString()}`
    };
    
    // 保存到本地存储
    let savedFilters = wx.getStorageSync('savedProductFilters') || [];
    savedFilters.unshift(filterConfig);
    
    // 限制保存数量
    if (savedFilters.length > 5) {
      savedFilters = savedFilters.slice(0, 5);
    }
    
    wx.setStorageSync('savedProductFilters', savedFilters);
    
    // 震动反馈
    if (wx.vibrateShort) {
      wx.vibrateShort();
    }
    
    this.showActionIndicator('筛选条件已保存', 'success', 1500);
  },
  
  // 快捷操作：加载保存的筛选条件
  loadSavedFilter: function(filterConfig) {
    if (!filterConfig) return;
    
    this.setData({
      searchKeyword: filterConfig.searchKeyword || '',
      advancedFilters: filterConfig.advancedFilters || {
        categoryIndex: 0,
        minPrice: '',
        maxPrice: '',
        stockFilter: 0,
        status: '',
        tag: '',
        createDate: ''
      },
      currentQuickFilter: filterConfig.currentQuickFilter || null
    });
    
    // 应用筛选
    if (filterConfig.searchKeyword) {
      this.performSearch(filterConfig.searchKeyword);
    } else {
      this.applyFilters();
    }
    
    // 震动反馈
    if (wx.vibrateShort) {
      wx.vibrateShort();
    }
    
    this.showActionIndicator('筛选条件已加载', 'success', 1500);
  },
  
  // 智能提示：根据当前上下文提供操作建议
  showContextualTips: function() {
    const tips = [];
    const { products, filteredProducts, searchKeyword, hasActiveFilters } = this.data;
    
    // 搜索关键词提示
    if (searchKeyword && filteredProducts.length === 0) {
      tips.push({
        type: 'search_no_results',
        message: `没有找到包含"${searchKeyword}"的商品，尝试调整搜索关键词`,
        action: 'clearSearch',
        actionText: '清除搜索'
      });
    }
    
    // 筛选条件过多提示
    if (hasActiveFilters && filteredProducts.length < 5) {
      tips.push({
        type: 'too_many_filters',
        message: `筛选条件较多，只找到 ${filteredProducts.length} 个商品，尝试简化筛选条件`,
        action: 'clearAllFilters',
        actionText: '清除所有筛选'
      });
    }
    
    // 低库存提醒
    const lowStockCount = products.filter(p => p.stock < 10).length;
    if (lowStockCount > 5) {
      tips.push({
        type: 'low_stock_alert',
        message: `有 ${lowStockCount} 个商品库存较低，建议及时补货`,
        action: 'showLowStock',
        actionText: '查看低库存'
      });
    }
    
    this.setData({
      contextualTips: tips.slice(0, 2)
    });
  },
  
  // ========================
  // 移动端优化增强功能
  // ========================
  
  // 移动端手势优化 - 支持滑动操作
  onTouchStart: function(e) {
    this.touchStartX = e.touches[0].clientX;
    this.touchStartY = e.touches[0].clientY;
    this.touchStartTime = Date.now();
    
    // 记录触摸的商品ID
    const productId = e.currentTarget.dataset.id;
    if (productId) {
      this.touchedProductId = productId;
    }
  },

  onTouchMove: function(e) {
    if (!this.touchStartX || !this.touchStartY) return;
    
    const touchX = e.touches[0].clientX;
    const touchY = e.touches[0].clientY;
    
    // 计算滑动距离
    const deltaX = touchX - this.touchStartX;
    const deltaY = touchY - this.touchStartY;
    
    // 水平滑动幅度大于垂直滑动，判定为水平滑动
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 20) {
      e.preventDefault(); // 阻止垂直滚动干扰
      
      // 滑动操作
      if (deltaX > 50) {
        // 右滑操作 - 快速编辑
        this.handleSwipeRight(e);
      } else if (deltaX < -50) {
        // 左滑操作 - 快速删除
        this.handleSwipeLeft(e);
      }
    }
  },

  onTouchEnd: function(e) {
    const touchEndTime = Date.now();
    const touchDuration = touchEndTime - this.touchStartTime;
    
    // 长按检测（500ms）
    if (touchDuration > 500 && this.touchedProductId) {
      this.handleLongPress(this.touchedProductId);
    }
    
    // 双击检测（300ms）
    if (touchDuration < 300 && this.lastTouchTime && 
        touchEndTime - this.lastTouchTime < 300) {
      this.handleDoubleTap(this.touchedProductId);
    }
    
    this.lastTouchTime = touchEndTime;
    
    // 重置触摸状态
    this.touchStartX = null;
    this.touchStartY = null;
    this.touchedProductId = null;
  },

  // 右滑处理 - 快速编辑
  handleSwipeRight: function() {
    const productId = this.touchedProductId;
    if (!productId) return;
    
    // 震动反馈
    wx.vibrateShort();
    
    // 显示快速编辑
    this.showQuickEdit({ currentTarget: { dataset: { id: productId } } });
    
    // 显示操作提示
    this.showActionIndicator('右滑快速编辑', 'info', 1000);
  },

  // 左滑处理 - 快速删除
  handleSwipeLeft: function() {
    const productId = this.touchedProductId;
    if (!productId) return;
    
    // 震动反馈
    wx.vibrateShort();
    
    // 确认删除
    const product = this.data.products.find(p => p.id === productId);
    if (product) {
      wx.showModal({
        title: '确认删除',
        content: `确定要删除"${product.name}"吗？此操作不可恢复`,
        confirmColor: '#EF4444',
        success: (res) => {
          if (res.confirm) {
            this.deleteProduct({ currentTarget: { dataset: { id: productId } } });
          }
        }
      });
    }
    
    // 显示操作提示
    this.showActionIndicator('左滑快速删除', 'error', 1000);
  },

  // 长按处理 - 批量选择
  handleLongPress: function() {
    const productId = this.touchedProductId;
    if (!productId) return;
    
    // 震动反馈
    wx.vibrateShort();
    
    // 进入批量选择模式
    this.onProductLongPress({ currentTarget: { dataset: { id: productId } } });
  },

  // 双击处理 - 快速切换状态
  handleDoubleTap: function() {
    const productId = this.touchedProductId;
    if (!productId) return;
    
    // 震动反馈
    wx.vibrateShort();
    
    // 快速切换商品状态
    this.toggleProductStatus({ currentTarget: { dataset: { id: productId } } });
    
    // 显示操作提示
    this.showActionIndicator('双击快速切换状态', 'success', 1000);
  },

  // 移动端下拉刷新优化
  onPullDownRefresh: function() {
    // 显示自定义下拉刷新动画
    this.setData({
      isRefreshing: true
    });
    
    // 震动反馈
    wx.vibrateShort();
    
    // 加载数据
    this.loadProducts(true);
    this.loadStats();
    
    // 停止下拉刷新动画
    setTimeout(() => {
      wx.stopPullDownRefresh();
      this.setData({
        isRefreshing: false
      });
    }, 1000);
  },

  // 移动端上拉加载优化
  onReachBottom: function() {
    // 防止频繁触发
    if (this.loadingMore) return;
    
    this.loadingMore = true;
    
    // 显示加载动画
    this.showActionIndicator('正在加载更多商品...', 'info', 2000);
    
    // 加载更多商品
    this.loadMoreProducts();
    
    // 重置标记
    setTimeout(() => {
      this.loadingMore = false;
    }, 500);
  },

  // 移动端键盘处理
  onKeyboardShow: function(e) {
    // 键盘弹出时调整布局
    this.setData({
      keyboardHeight: e.detail.height
    });
    
    // 滚动到输入框位置
    if (this.showQuickEdit) {
      this.scrollToActiveInput();
    }
  },

  onKeyboardHide: function() {
    // 键盘收起时恢复布局
    this.setData({
      keyboardHeight: 0
    });
  },

  // 滚动到当前激活的输入框
  scrollToActiveInput: function() {
    wx.createSelectorQuery()
      .select('.form-input:focus')
      .boundingClientRect()
      .exec((res) => {
        if (res[0]) {
          wx.pageScrollTo({
            scrollTop: res[0].top - 100,
            duration: 300
          });
        }
      });
  },

  // 移动端网络优化
  optimizeForMobileNetwork: function() {
    const { networkStatus } = this.data;
    
    // 根据网络状态优化
    switch (networkStatus) {
      case '2g':
        // 2G网络优化
        this.setData({
          pageSize: 5,
          lazyLoadImages: true
        });
        break;
        
      case '3g':
        // 3G网络优化
        this.setData({
          pageSize: 10,
          lazyLoadImages: true
        });
        break;
        
      case '4g':
      case 'wifi':
        // 高速网络
        this.setData({
          pageSize: 20,
          lazyLoadImages: false
        });
        break;
        
      default:
        // 默认优化
        this.setData({
          pageSize: 10,
          lazyLoadImages: true
        });
    }
  },

  // 移动端图片懒加载优化
  onImageLoad: function(e) {
    const index = e.currentTarget.dataset.index;
    const products = this.data.products;
    
    if (products[index]) {
      // 标记图片已加载
      products[index].imageLoaded = true;
      this.setData({
        products: products
      });
    }
  },

  // 移动端手势放大图片
  onImagePreview: function(e) {
    const index = e.currentTarget.dataset.index;
    const product = this.data.products[index];
    
    if (product && product.images && product.images.length > 0) {
      wx.previewImage({
        urls: product.images,
        current: product.images[0],
        success: () => {
          // 震动反馈
          wx.vibrateShort();
        }
      });
    }
  },

  // 移动端搜索优化
  onSearchFocus: function() {
    // 搜索框获得焦点时显示搜索历史
    this.setData({
      showSearchHistory: true
    });
  },

  onSearchBlur: function() {
    // 搜索框失去焦点时隐藏搜索历史
    setTimeout(() => {
      this.setData({
        showSearchHistory: false
      });
    }, 200);
  },

  // 移动端批量操作优化
  onBatchSelect: function(e) {
    const productId = e.currentTarget.dataset.id;
    const selectedProducts = this.data.selectedProducts;
    
    // 切换选择状态
    const newSelectedProducts = selectedProducts.includes(productId) 
      ? selectedProducts.filter(id => id !== productId)
      : [...selectedProducts, productId];
    
    this.setData({
      selectedProducts: newSelectedProducts,
      selectAll: newSelectedProducts.length === this.data.products.length
    });
    
    // 震动反馈
    wx.vibrateShort();
    
    // 显示选择数量
    this.showActionIndicator(`已选择 ${newSelectedProducts.length} 个商品`, 'info', 1000);
  },

  // 移动端退出批量选择
  onBatchExit: function() {
    this.setData({
      batchMode: false,
      selectedProducts: [],
      selectAll: false
    });
    
    // 震动反馈
    wx.vibrateShort();
    
    this.showActionIndicator('已退出批量选择', 'success', 1500);
  },

  // 显示成功反馈
  showSuccessFeedback: function(message) {
    // 设置默认值
    if (message === undefined) {
      message = '操作成功';
    }
    
    // 震动反馈
    wx.vibrateShort({
      type: 'light'
    });
    
    // 显示成功指示器
    this.showActionIndicator(message, 'success', 1500);
    
    // 播放成功音效（如果支持）
    if (wx.playBackgroundAudio) {
      wx.playBackgroundAudio({
        dataUrl: '/sounds/success.mp3',
        fail: () => {} // 忽略音频播放失败
      });
    }
  },

  // 显示错误反馈
  showErrorFeedback: function(message) {
    // 设置默认值
    if (message === undefined) {
      message = '操作失败';
    }
    // 震动反馈
    wx.vibrateShort({
      type: 'heavy'
    });
    
    // 显示错误指示器
    this.showActionIndicator(message, 'error', 2000);
  },

  // 显示加载反馈
  showLoadingFeedback: function(message) {
    // 设置默认值
    if (message === undefined) {
      message = '处理中...';
    }
    this.showActionIndicator(message, 'info', 0); // 不自动隐藏
  },

  // 隐藏加载反馈
  hideLoadingFeedback: function() {
    // 隐藏所有加载指示器
    const data = {};
    Object.keys(this.data).forEach(key => {
      if (key.startsWith('indicator_')) {
        data[key] = null;
      }
    });
    
    this.setData(data);
  },

  // 增强的Toast提示
  showToast: function(options) {
    const defaultOptions = {
      duration: 2000,
      mask: false,
      icon: 'none'
    };
    
    const finalOptions = { ...defaultOptions, ...options };
    
    // 根据消息类型自动设置图标
    if (finalOptions.type === 'success') {
      finalOptions.icon = 'success';
      finalOptions.duration = 1500;
    } else if (finalOptions.type === 'error') {
      finalOptions.icon = 'error';
      finalOptions.duration = 2500;
    }
    
    wx.showToast(finalOptions);
  }
});