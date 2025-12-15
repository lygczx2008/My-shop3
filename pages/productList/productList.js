// productlist.js - 商品列表页逻辑
Page({
  data: {
    // 搜索相关
    searchKeyword: '',
    
    // 排序相关
    sortType: 'default', // default, sales, price
    sortOrder: 'desc', // asc, desc
    
    // 筛选相关
    showFilterModal: false,
    selectedCapacity: '',
    selectedInterface: '',
    minPrice: '',
    maxPrice: '',
    
    // 商品列表
    products: [],
    loading: false,
    hasMore: true,
    page: 1,
    pageSize: 10,
    
    // 商品分类
    categoryType: '' // car, music, hot, new
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: function (options) {
    console.log('商品列表页加载', options);
    
    // 获取分类参数
    if (options.type) {
      this.setData({
        categoryType: options.type
      });
    }
    
    // 云开发环境已在app.js中初始化
    
    // 加载商品数据
    this.loadProducts();
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow: function () {
    // 每次显示页面时刷新购物车数量
    this.updateCartCount();
  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh: function () {
    // 重置数据
    this.setData({
      products: [],
      page: 1,
      hasMore: true
    });
    
    // 重新加载数据
    this.loadProducts().then(() => {
      wx.stopPullDownRefresh();
    });
  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom: function () {
    if (this.data.hasMore && !this.data.loading) {
      this.loadProducts();
    }
  },

  /**
   * 生成模拟商品数据
   */
  generateMockProducts: function(count = 10) {
    // 导入图片工具函数
    const { handleImagePath } = require('../../utils/imageUtils');
    const mockProducts = [];
    const { categoryType } = this.data;
    
    // 根据分类生成不同的模拟数据
    const productTypes = categoryType === 'car' ? ['car'] : 
                         categoryType === 'music' ? ['music'] : 
                         ['car', 'music'];
    
    for (let i = 0; i < count; i++) {
      const type = productTypes[Math.floor(Math.random() * productTypes.length)];
      const mockProduct = {
        _id: `mock_${Date.now()}_${i}`,
        name: `${type === 'car' ? '车载' : '音乐'}U盘 ${i + 1}`,
        description: `${type === 'car' ? '高品质车载音乐U盘，支持多种格式' : '海量音乐资源，高品质无损音质'}`,
        price: (Math.random() * 100 + 29.99).toFixed(2),
        originalPrice: (Math.random() * 50 + 129.99).toFixed(2),
        discount: (Math.random() * 0.5 + 0.5).toFixed(2),
        image: handleImagePath('/images/placehold.png', 'product'),
        images: [
          handleImagePath('/images/placehold.png', 'product'),
          handleImagePath('/images/placehold.png', 'product'),
          handleImagePath('/images/placehold.png', 'product')
        ],
        detailImages: [
          handleImagePath('/images/placehold.png', 'product'),
          handleImagePath('/images/placehold.png', 'product')
        ],
        capacity: `${Math.floor(Math.random() * 6 + 1) * 32}G`,
        interface: ['USB2.0', 'USB3.0', 'Type-C'][Math.floor(Math.random() * 3)],
        type: type,
        isHot: Math.random() > 0.7,
        isNew: Math.random() > 0.8,
        sales: Math.floor(Math.random() * 1000),
        stock: Math.floor(Math.random() * 100 + 50),
        rating: (Math.random() * 1 + 4).toFixed(1),
        reviewCount: Math.floor(Math.random() * 500),
        isActive: true,
        sort: i,
        loading: false,
        imageError: false
      };
      
      mockProducts.push(mockProduct);
    }
    
    return mockProducts;
  },
  
  /**
   * 图片加载完成事件
   */
  onImageLoad: function(e) {
    const index = e.currentTarget.dataset.index;
    const { products } = this.data;
    products[index].loading = false;
    products[index].imageError = false;
    this.setData({
      products
    });
  },
  
  /**
   * 图片加载错误事件
   */
  onImageError: function(e) {
    const index = e.currentTarget.dataset.index;
    const { products } = this.data;
    products[index].loading = false;
    products[index].imageError = true;
    this.setData({
      products
    });
  },

  /**
   * 加载商品数据
   */
  loadProducts: function() {
    if (this.data.loading) return Promise.resolve();
    
    this.setData({ loading: true });
    
    const { page, pageSize, sortType } = this.data;
    
    // 转换排序参数为云函数支持的格式
    let sort = 'sales';
    if (sortType === 'price') {
      sort = 'price_asc';
    }
    
    return new Promise((resolve, reject) => {
      // 调用云函数获取商品列表
      wx.cloud.callFunction({
        name: 'goodsManager',
        data: {
          action: 'getGoodsList',
          page: page,
          size: pageSize,
          sort: sort
        },
        success: (res) => {
          console.log('获取商品列表成功:', res);
          
          if (res.result && res.result.success) {
          // 将云函数返回的数据转换为前端需要的格式
          const products = res.result.list.map(goods => {
            // 取第一个规格作为默认规格
            const defaultSpec = goods.specs[0] || {};
            
            return {
              _id: goods.goodsId,
              name: goods.goodsName,
              price: goods.price.toFixed(2),
              originalPrice: (goods.price * 1.5).toFixed(2),
              discount: '0.5',
              image: goods.mainImg,
              images: goods.detailImgs.slice(0, 3),
              detailImages: goods.detailImgs,
              capacity: defaultSpec.size || '32G',
              interface: 'USB3.0', // 从规格中提取或默认
              type: 'car', // 从商品数据中提取或默认
              isHot: Math.random() > 0.7,
              isNew: Math.random() > 0.8,
              sales: goods.sales,
              stock: defaultSpec.stock || 0,
              rating: '4.5',
              reviewCount: Math.floor(goods.sales * 0.5),
              isActive: goods.isOnSale,
              sort: 0,
              loading: false,
              imageError: false
            };
          });
            
            this.setData({
              products: page === 1 ? products : [...this.data.products, ...products],
              hasMore: products.length === pageSize,
              page: page + 1,
              loading: false
            });
          } else {
            // 云函数调用失败，使用模拟数据兜底
            console.warn('云函数调用失败，使用模拟商品数据:', res.result);
            const mockProducts = this.generateMockProducts(pageSize);
            
            this.setData({
              products: page === 1 ? mockProducts : [...this.data.products, ...mockProducts],
              hasMore: mockProducts.length === pageSize,
              page: page + 1,
              loading: false
            });
          }
          
          resolve();
        },
        fail: (error) => {
          console.error('获取商品列表失败:', error);
          
          // 云函数调用失败，使用模拟数据兜底
          const mockProducts = this.generateMockProducts(pageSize);
          
          this.setData({
            products: page === 1 ? mockProducts : [...this.data.products, ...mockProducts],
            hasMore: mockProducts.length === pageSize,
            page: page + 1,
            loading: false
          });
          
          resolve();
        }
      });
    });
  },

  /**
   * 搜索输入
   */
  onSearchInput: function(e) {
    this.setData({
      searchKeyword: e.detail.value
    });
  },

  /**
   * 确认搜索
   */
  onSearchConfirm: function() {
    this.setData({
      products: [],
      page: 1,
      hasMore: true
    });
    this.loadProducts();
  },

  /**
   * 切换排序方式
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
      products: [],
      page: 1,
      hasMore: true
    });
    
    this.loadProducts();
  },

  /**
   * 显示筛选弹窗
   */
  showFilter: function() {
    this.setData({
      showFilterModal: true
    });
  },

  /**
   * 隐藏筛选弹窗
   */
  hideFilter: function() {
    this.setData({
      showFilterModal: false
    });
  },

  /**
   * 阻止事件冒泡
   */
  stopPropagation: function() {
    // 阻止事件冒泡
  },

  /**
   * 选择容量
   */
  selectCapacity: function(e) {
    const value = e.currentTarget.dataset.value;
    this.setData({
      selectedCapacity: value
    });
  },

  /**
   * 选择接口类型
   */
  selectInterface: function(e) {
    const value = e.currentTarget.dataset.value;
    this.setData({
      selectedInterface: value
    });
  },

  /**
   * 最低价输入
   */
  onMinPriceInput: function(e) {
    this.setData({
      minPrice: e.detail.value
    });
  },

  /**
   * 最高价输入
   */
  onMaxPriceInput: function(e) {
    this.setData({
      maxPrice: e.detail.value
    });
  },

  /**
   * 重置筛选
   */
  resetFilter: function() {
    this.setData({
      selectedCapacity: '',
      selectedInterface: '',
      minPrice: '',
      maxPrice: ''
    });
  },

  /**
   * 确认筛选
   */
  confirmFilter: function() {
    this.setData({
      products: [],
      page: 1,
      hasMore: true,
      showFilterModal: false
    });
    this.loadProducts();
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
    
    // 检查用户登录状态
    this.checkLogin().then(() => {
      this.doAddToCart(product);
    }).catch(() => {
      wx.showModal({
        title: '提示',
        content: '请先登录后再添加商品',
        confirmText: '去登录',
        success: (res) => {
          if (res.confirm) {
            // 跳转到个人中心页，让用户在那里登录
            wx.switchTab({
              url: '/pages/profile/profile'
            });
          }
        }
      });
    });
  },

  /**
   * 执行添加到购物车操作
   */
  doAddToCart: function(product) {
    wx.showLoading({
      title: '添加中...'
    });
    
    // 使用与productDetail.js相同的本地存储方案
    let cartItems = wx.getStorageSync('localCart') || [];
    
    // 检查是否已存在相同商品
    const existingItem = cartItems.find(item => 
      item.productId === product._id &&
      item.capacity === product.capacity &&
      item.interface === product.interface
    );
    
    if (existingItem) {
      // 已存在则增加数量
      existingItem.quantity += 1;
      if (existingItem.quantity > product.stock) {
        existingItem.quantity = product.stock;
        wx.hideLoading();
        wx.showToast({
          title: '库存不足，已添加最大数量',
          icon: 'none'
        });
        // 保存到本地存储
        wx.setStorageSync('localCart', cartItems);
        // 更新购物车数量
        this.updateCartCount();
        return;
      }
    } else {
      // 不存在则添加新项
      cartItems.push({
        id: Date.now().toString(),
        productId: product._id,
        name: product.name,
        image: product.image,
        price: product.price,
        capacity: product.capacity,
        interface: product.interface,
        quantity: 1,
        selected: true,
        createTime: new Date().toISOString()
      });
    }
    
    // 保存到本地存储
    wx.setStorageSync('localCart', cartItems);
    
    wx.hideLoading();
    wx.showToast({
      title: '已加入购物车',
      icon: 'success'
    });
    
    // 更新购物车数量
    this.updateCartCount();
  },

  /**
   * 更新购物车数量
   */
  updateCartCount: function() {
    // 从本地存储获取购物车数据
    const localCart = wx.getStorageSync('localCart') || [];
    
    // 只计算有效的商品数量
    const totalCount = localCart.reduce((total, item) => {
      // 验证商品对象的有效性
      if (item && 
          typeof item === 'object' && 
          typeof item.quantity === 'number' && 
          item.quantity > 0 && 
          typeof item.id === 'string' && 
          typeof item.productId === 'string') {
        return total + item.quantity;
      }
      return total;
    }, 0);
    
    console.log('更新购物车数量：', totalCount);
    
    // 更新全局购物车数量
    const app = getApp();
    if (app.globalData) {
      app.globalData.cartCount = totalCount;
    }
    
    // 显示购物车数量提示
    wx.setTabBarBadge({
      index: 2, // 购物车tab的索引
      text: totalCount > 0 ? totalCount.toString() : ''
    }).catch(err => {
      // 如果设置失败，可能是因为当前页面不是tabBar页面
      console.warn('设置购物车数量失败：', err);
    });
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
   * 获取用户ID
   */
  getUserId: function() {
    const userInfo = wx.getStorageSync('userInfo');
    return userInfo ? userInfo.openId : 'anonymous';
  },

  /**
   * 跳转到首页
   */
  goToHome: function() {
    wx.switchTab({
      url: '/pages/index/index'
    });
  }
});