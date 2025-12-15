// search.js - 搜索页面逻辑
const { handleImagePath } = require('../../utils/imageUtils');
Page({
  data: {
    // 搜索相关
    keyword: '',
    focus: true,
    loading: false,
    
    // 搜索建议
    suggestions: [],
    
    // 搜索历史
    historyList: [],
    
    // 热门搜索
    hotKeywords: [
      { keyword: '车载U盘', isHot: true },
      { keyword: '音乐U盘', isHot: true },
      { keyword: 'Type-C', isHot: false },
      { keyword: '64G', isHot: false },
      { keyword: '无损音质', isHot: true },
      { keyword: '即插即用', isHot: false },
      { keyword: 'USB-A', isHot: false },
      { keyword: '128G', isHot: false }
    ],
    
    // 搜索结果
    searchResults: [],
    sortType: 'default',
    sortOrder: 'desc',
    page: 1,
    pageSize: 10,
    hasMore: true
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: function (options) {
    console.log('搜索页面加载', options);
    
    // 获取传入的关键词
    if (options.keyword) {
      this.setData({
        keyword: options.keyword,
        focus: false
      });
      this.onSearch();
    }
    
    // 检查云开发是否可用
    this.globalData = {
      isCloudInitialized: typeof wx.cloud !== 'undefined'
    };
    
    // 加载搜索历史
    this.loadSearchHistory();
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow: function () {
    // 每次显示页面时刷新搜索历史
    this.loadSearchHistory();
  },

  /**
   * 输入框输入事件
   */
  onInput: function(e) {
    const keyword = e.detail.value.trim();
    this.setData({
      keyword: keyword
    });
    
    if (keyword) {
      // 显示搜索建议
      this.showSuggestions(keyword);
    } else {
      // 清空搜索结果和建议
      this.setData({
        suggestions: [],
        searchResults: [],
        page: 1,
        hasMore: true
      });
    }
  },

  /**
   * 显示搜索建议
   */
  showSuggestions: function(keyword) {
    // 直接使用模拟数据，不再依赖云开发API
    const mockSuggestions = this.getMockSuggestions(keyword);
    this.setData({
      suggestions: mockSuggestions
    });
  },

  /**
   * 获取模拟搜索建议
   */
  getMockSuggestions: function(keyword) {
    const allProducts = [
      '车载U盘 64G 音乐专用',
      '车载音乐U盘 128G 无损音质',
      'Type-C 车载U盘 32G',
      'USB-A 音乐U盘 64G',
      '车载MP3播放器U盘',
      '无损音乐车载U盘套装'
    ];
    
    return allProducts
      .filter(product => product.includes(keyword))
      .slice(0, 5);
  },

  /**
   * 确认搜索
   */
  onSearch: function() {
    const keyword = this.data.keyword.trim();
    
    if (!keyword) {
      wx.showToast({
        title: '请输入搜索关键词',
        icon: 'none'
      });
      return;
    }
    
    // 保存搜索历史
    this.saveSearchHistory(keyword);
    
    // 清空之前的结果
    this.setData({
      suggestions: [],
      searchResults: [],
      page: 1,
      hasMore: true
    });
    
    // 执行搜索
    this.doSearch(keyword);
  },

  /**
   * 执行搜索
   */
  doSearch: function(keyword) {
    if (this.data.loading) return;
    
    this.setData({ loading: true });
    
    // 直接使用模拟数据，不再依赖云开发API
    this.doMockSearch(keyword);
  },

  /**
   * 使用模拟数据进行搜索
   */
  doMockSearch: function(keyword) {
    const mockProducts = this.getMockProducts();
    
    // 根据关键词过滤
    let filteredProducts = mockProducts.filter(product => {
      if (!keyword) return true;
      return product.name.includes(keyword) || 
             product.description.includes(keyword) ||
             product.category.includes(keyword);
    });
    
    // 根据排序方式排序
    const { sortType, sortOrder } = this.data;
    filteredProducts.sort((a, b) => {
      let compareValue = 0;
      
      switch (sortType) {
        case 'sales':
          compareValue = a.sales - b.sales;
          break;
        case 'price':
          compareValue = a.price - b.price;
          break;
        default:
          compareValue = a.sort - b.sort;
      }
      
      return sortOrder === 'asc' ? compareValue : -compareValue;
    });
    
    // 分页
    const { page, pageSize } = this.data;
    const startIndex = (page - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    // 处理搜索结果中的图片路径和状态
    const newResults = filteredProducts.slice(startIndex, endIndex).map(product => ({
      ...product,
      image: handleImagePath(product.image || '/images/placehold.png', 'product'),
      images: product.images ? product.images.map(img => handleImagePath(img, 'product')) : [],
      loading: false,
      imageError: false
    }));
    const updatedResults = page === 1 ? newResults : [...this.data.searchResults, ...newResults];
    
    setTimeout(() => {
      this.setData({
        searchResults: updatedResults,
        hasMore: endIndex < filteredProducts.length,
        page: page + 1,
        loading: false
      });
    }, 500); // 模拟网络延迟
  },
  
  /**
   * 图片加载完成事件
   */
  onImageLoad: function(e) {
    const index = e.currentTarget.dataset.index;
    const { searchResults } = this.data;
    searchResults[index].loading = false;
    searchResults[index].imageError = false;
    this.setData({
      searchResults
    });
  },
  
  /**
   * 图片加载错误事件
   */
  onImageError: function(e) {
    const index = e.currentTarget.dataset.index;
    const { searchResults } = this.data;
    searchResults[index].loading = false;
    searchResults[index].imageError = true;
    this.setData({
      searchResults
    });
  },
  
  /**
   * 重试加载图片
   */
  retryLoadImage: function(e) {
    const index = e.currentTarget.dataset.index;
    const { searchResults } = this.data;
    searchResults[index].loading = true;
    searchResults[index].imageError = false;
    // 重置图片路径以触发重新加载
    const imageUrl = searchResults[index].image;
    searchResults[index].image = '';
    this.setData({
      searchResults
    });
    // 重新设置图片路径
    setTimeout(() => {
      searchResults[index].image = imageUrl;
      this.setData({
        searchResults
      });
    }, 100);
  },

  /**
   * 获取模拟商品数据
   */
  getMockProducts: function() {
    return [
      {
        _id: 'mock_1',
        name: '车载U盘 64G 音乐专用',
        description: '高品质车载音乐U盘，支持多种格式',
        category: '车载U盘',
        price: 39.9,
        originalPrice: 59.9,
        sales: 1520,
        sort: 1,
        isActive: true,
        images: ['/images/product1.jpg'],
        capacity: '64G',
        interface: 'USB-A'
      },
      {
        _id: 'mock_2',
        name: '车载音乐U盘 128G 无损音质',
        description: '大容量车载音乐U盘，支持无损音乐播放',
        category: '车载U盘',
        price: 59.9,
        originalPrice: 89.9,
        sales: 890,
        sort: 2,
        isActive: true,
        images: ['/images/product2.jpg'],
        capacity: '128G',
        interface: 'USB-A'
      },
      {
        _id: 'mock_3',
        name: 'Type-C 车载U盘 32G',
        description: 'Type-C接口车载U盘，兼容多种设备',
        category: '车载U盘',
        price: 29.9,
        originalPrice: 49.9,
        sales: 2100,
        sort: 3,
        isActive: true,
        images: ['/images/product3.jpg'],
        capacity: '32G',
        interface: 'Type-C'
      },
      {
        _id: 'mock_4',
        name: 'USB-A 音乐U盘 64G',
        description: '标准USB-A接口，即插即用',
        category: '音乐U盘',
        price: 34.9,
        originalPrice: 54.9,
        sales: 1680,
        sort: 4,
        isActive: true,
        images: ['/images/product4.jpg'],
        capacity: '64G',
        interface: 'USB-A'
      },
      {
        _id: 'mock_5',
        name: '车载MP3播放器U盘',
        description: '集成MP3播放功能的车载U盘',
        category: '音乐U盘',
        price: 79.9,
        originalPrice: 119.9,
        sales: 520,
        sort: 5,
        isActive: true,
        images: ['/images/product5.jpg'],
        capacity: '32G',
        interface: 'USB-A'
      }
    ];
  },

  /**
   * 清空输入
   */
  onClear: function() {
    this.setData({
      keyword: '',
      suggestions: [],
      searchResults: [],
      page: 1,
      hasMore: true
    });
  },

  /**
   * 取消搜索
   */
  onCancel: function() {
    wx.navigateBack();
  },

  /**
   * 选择搜索建议
   */
  selectSuggestion: function(e) {
    const keyword = e.currentTarget.dataset.keyword;
    
    this.setData({
      keyword: keyword,
      suggestions: [],
      page: 1,
      hasMore: true
    });
    
    this.saveSearchHistory(keyword);
    this.doSearch(keyword);
  },

  /**
   * 选择搜索历史
   */
  selectHistory: function(e) {
    const keyword = e.currentTarget.dataset.keyword;
    
    this.setData({
      keyword: keyword,
      page: 1,
      hasMore: true
    });
    
    this.doSearch(keyword);
  },

  /**
   * 选择热门搜索
   */
  selectHot: function(e) {
    const keyword = e.currentTarget.dataset.keyword;
    
    this.setData({
      keyword: keyword,
      page: 1,
      hasMore: true
    });
    
    this.saveSearchHistory(keyword);
    this.doSearch(keyword);
  },

  /**
   * 切换排序
   */
  changeSort: function(e) {
    const type = e.currentTarget.dataset.type;
    
    let newSortOrder = 'desc';
    if (this.data.sortType === type && this.data.sortOrder === 'desc') {
      newSortOrder = 'asc';
    }
    
    this.setData({
      sortType: type,
      sortOrder: newSortOrder,
      searchResults: [],
      page: 1,
      hasMore: true
    });
    
    this.doSearch(this.data.keyword);
  },

  /**
   * 加载搜索历史
   */
  loadSearchHistory: function() {
    try {
      const history = wx.getStorageSync('searchHistory') || [];
      this.setData({
        historyList: history.slice(0, 10) // 最多显示10个
      });
    } catch (err) {
      console.error('加载搜索历史失败：', err);
    }
  },

  /**
   * 保存搜索历史
   */
  saveSearchHistory: function(keyword) {
    try {
      let history = wx.getStorageSync('searchHistory') || [];
      
      // 移除重复项
      history = history.filter(item => item !== keyword);
      
      // 添加到开头
      history.unshift(keyword);
      
      // 最多保存20个
      history = history.slice(0, 20);
      
      wx.setStorageSync('searchHistory', history);
      
      this.setData({
        historyList: history.slice(0, 10)
      });
    } catch (err) {
      console.error('保存搜索历史失败：', err);
    }
  },

  /**
   * 清空搜索历史
   */
  clearHistory: function() {
    wx.showModal({
      title: '提示',
      content: '确定要清空搜索历史吗？',
      success: (res) => {
        if (res.confirm) {
          wx.removeStorageSync('searchHistory');
          this.setData({
            historyList: []
          });
          wx.showToast({
            title: '已清空',
            icon: 'success'
          });
        }
      }
    });
  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom: function () {
    if (this.data.hasMore && !this.data.loading && this.data.searchResults.length > 0) {
      this.doSearch(this.data.keyword);
    }
  },

  /**
   * 跳转到商品详情页
   */
  goToDetail: function(e) {
    const productId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/productDetail/productDetail?id=${productId}`
    });
  },

  /**
   * 添加到购物车
   */
  addToCart: function(e) {
    const product = e.currentTarget.dataset.product;
    
    // 检查登录状态
    this.checkLogin().then(() => {
      this.doAddToCart(product);
    }).catch(() => {
      wx.showModal({
        title: '提示',
        content: '请先登录后再添加商品',
        confirmText: '去登录',
        success: (res) => {
          if (res.confirm) {
            // 这里可以跳转到登录页
            this.showLoginTip();
          }
        }
      });
    });
  },

  /**
   * 执行添加到购物车
   */
  doAddToCart: function(product) {
    wx.showLoading({
      title: '添加中...'
    });
    
    // 直接使用模拟数据，不再依赖云开发API
    this.doMockAddToCart(product);
  },

  /**
   * 模拟添加到购物车（使用本地存储）
   */
  doMockAddToCart: function(product) {
    try {
      // 导入图片工具函数
      const { handleImagePath } = require('../../utils/imageUtils');
      let cart = wx.getStorageSync('mockCart') || [];
      
      // 检查是否已存在
      const existingIndex = cart.findIndex(item => item.productId === product._id);
      
      if (existingIndex !== -1) {
        // 更新数量
        cart[existingIndex].quantity += 1;
        cart[existingIndex].updateTime = new Date().getTime();
      } else {
        // 新增项
        const cartItem = {
          productId: product._id,
          name: product.name,
          image: handleImagePath(product.images[0] || product.image, 'product'),
          price: product.price,
          capacity: product.capacity || '默认',
          interface: product.interface || '默认',
          quantity: 1,
          selected: true,
          createTime: new Date().getTime(),
          updateTime: new Date().getTime()
        };
        cart.push(cartItem);
      }
      
      wx.setStorageSync('mockCart', cart);
      
      wx.hideLoading();
      wx.showToast({
        title: '添加成功',
        icon: 'success'
      });
    } catch (err) {
      wx.hideLoading();
      console.error('模拟添加购物车失败：', err);
      wx.showToast({
        title: '添加失败',
        icon: 'none'
      });
    }
  },

  /**
   * 检查登录状态
   */
  checkLogin: function() {
    return new Promise((resolve, reject) => {
      const userInfo = wx.getStorageSync('userInfo');
      if (userInfo) {
        resolve();
      } else {
        reject();
      }
    });
  },

  /**
   * 显示登录提示
   */
  showLoginTip: function() {
    wx.showToast({
      title: '请先登录',
      icon: 'none'
    });
  },

  /**
   * 获取用户ID
   */
  getUserId: function() {
    const userInfo = wx.getStorageSync('userInfo');
    return userInfo ? userInfo.openId : 'anonymous';
  }
});