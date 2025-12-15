// index.js - 首页逻辑
const imageUtils = require('../../utils/imageUtils');

Page({
  data: {
    // 默认图片 - 直接使用工具函数获取
    defaultProductImage: null,
    defaultBannerImage: null,
    defaultCategoryIcon: null,
    
    // 轮播图数据 - 初始为空，在onLoad中设置
    banners: [],
    
    // 分类轮播图数据
    categoryBanners: {
      discount: [],
      new: [],
      hot: [],
      member: [],
      festival: []
    },
    
    // 当前显示的轮播图
    currentBanners: [],
    
    // 当前选中的分类
    currentCategory: 'discount',
    
    // 当前轮播图索引
    currentBannerIndex: 0,
    
    // 当前标签ID（用于滚动定位）
    currentTabId: 'tab-discount',
    
    // 轮播图配置
    bannerConfig: {
      autoplay: true,
      interval: 5000,  // 5秒间隔
      duration: 500,
      circular: true
    },
    
    // 加载状态管理
    loadingStates: {},
    
    // 点击提示状态
    showClickHint: {},
    
    // 分类加载状态
    categoryLoading: false,
    
    // 轮播图动画数据
    bannerAnimation: {},
    
    // 热销商品数据 - 初始为空，在onLoad中设置
    hotProducts: [],
    
    // 倒计时
    countdown: '23:59:59'
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: function (options) {
    console.log('首页加载');
    
    // 获取应用实例
    const app = getApp();
    
    // 云开发环境已在app.js中初始化
    
    // 设置默认数据，避免图片加载错误
    this.initDefaultData();
    
    // 启动倒计时
    this.startCountdown();
    
    // 尝试从云数据库加载数据（可选）
    this.loadBanners();
    this.loadHotProducts();
  },

  /**
   * 初始化默认数据
   */
  initDefaultData: function() {
    // 获取默认图片
    const defaultProductImage = imageUtils.getDefaultImage('product');
    const defaultBannerImage = imageUtils.getDefaultImage('banner');
    const defaultCategoryIcon = imageUtils.getDefaultImage('category');
    
    // 分类轮播图数据 - 为每个分类准备默认数据
    const categoryBanners = {
      discount: [
        {
          id: 1,
          image: defaultBannerImage,
          url: '/pages/productList/productList?type=discount',
          productId: '1',
          title: '限时特惠',
          description: '全场商品8折起，限时抢购',
          category: 'discount'
        },
        {
          id: 2,
          image: defaultBannerImage,
          url: '/pages/productList/productList?type=discount',
          productId: '2',
          title: '秒杀专场',
          description: '每日10点准时开抢',
          category: 'discount'
        },
        {
          id: 3,
          image: defaultBannerImage,
          url: '/pages/productList/productList?type=discount',
          productId: '3',
          title: '满减优惠',
          description: '满99减20，满199减50',
          category: 'discount'
        },
        {
          id: 4,
          image: defaultBannerImage,
          url: '/pages/productList/productList?type=discount',
          productId: '4',
          title: '超值套装',
          description: '买2件立享7折优惠',
          category: 'discount'
        },
        {
          id: 5,
          image: defaultBannerImage,
          url: '/pages/productList/productList?type=discount',
          productId: '5',
          title: '清仓特卖',
          description: '断码商品低至5折',
          category: 'discount'
        }
      ],
      new: [
        {
          id: 6,
          image: defaultBannerImage,
          url: '/pages/productList/productList?type=new',
          productId: '6',
          title: '新品上市',
          description: '最新款车载U盘首发',
          category: 'new'
        },
        {
          id: 7,
          image: defaultBannerImage,
          url: '/pages/productList/productList?type=new',
          productId: '7',
          title: '首发推荐',
          description: '本季必买新品清单',
          category: 'new'
        },
        {
          id: 8,
          image: defaultBannerImage,
          url: '/pages/productList/productList?type=new',
          productId: '8',
          title: '潮流新品',
          description: '年轻人都爱的高科技U盘',
          category: 'new'
        },
        {
          id: 9,
          image: defaultBannerImage,
          url: '/pages/productList/productList?type=new',
          productId: '9',
          title: '智能新品',
          description: 'AI智能音乐推荐系统',
          category: 'new'
        },
        {
          id: 10,
          image: defaultBannerImage,
          url: '/pages/productList/productList?type=new',
          productId: '10',
          title: '环保新品',
          description: '可降解材料制作',
          category: 'new'
        }
      ],
      hot: [
        {
          id: 11,
          image: defaultBannerImage,
          url: '/pages/productList/productList?type=hot',
          productId: '11',
          title: '热门推荐',
          description: '本月销量排行榜',
          category: 'hot'
        },
        {
          id: 12,
          image: defaultBannerImage,
          url: '/pages/productList/productList?type=hot',
          productId: '12',
          title: '销量榜',
          description: '10万+用户的选择',
          category: 'hot'
        },
        {
          id: 13,
          image: defaultBannerImage,
          url: '/pages/productList/productList?type=hot',
          productId: '13',
          title: '口碑爆款',
          description: '4.9星好评推荐',
          category: 'hot'
        },
        {
          id: 14,
          image: defaultBannerImage,
          url: '/pages/productList/productList?type=hot',
          productId: '14',
          title: '人气单品',
          description: '网红同款，爆款热销',
          category: 'hot'
        },
        {
          id: 15,
          image: defaultBannerImage,
          url: '/pages/productList/productList?type=hot',
          productId: '15',
          title: '经典畅销',
          description: '连续3个月销量冠军',
          category: 'hot'
        }
      ],
      member: [
        {
          id: 16,
          image: defaultBannerImage,
          url: '/pages/productList/productList?type=member',
          productId: '16',
          title: '会员专享',
          description: '会员价立减20元',
          category: 'member'
        },
        {
          id: 17,
          image: defaultBannerImage,
          url: '/pages/productList/productList?type=member',
          productId: '17',
          title: 'VIP特权',
          description: '专属客服+包邮特权',
          category: 'member'
        },
        {
          id: 18,
          image: defaultBannerImage,
          url: '/pages/productList/productList?type=member',
          productId: '18',
          title: '积分兑换',
          description: '积分当钱花，最高抵50%',
          category: 'member'
        },
        {
          id: 19,
          image: defaultBannerImage,
          url: '/pages/productList/productList?type=member',
          productId: '19',
          title: '会员生日礼',
          description: '生日当月享双倍积分',
          category: 'member'
        },
        {
          id: 20,
          image: defaultBannerImage,
          url: '/pages/productList/productList?type=member',
          productId: '20',
          title: '专属折扣',
          description: '会员专享商品低至6折',
          category: 'member'
        }
      ],
      festival: [
        {
          id: 21,
          image: defaultBannerImage,
          url: '/pages/productList/productList?type=festival',
          productId: '21',
          title: '节日活动',
          description: '春节特惠，买一送一',
          category: 'festival'
        },
        {
          id: 22,
          image: defaultBannerImage,
          url: '/pages/productList/productList?type=festival',
          productId: '22',
          title: '庆典专场',
          description: '店庆3周年，全场5折起',
          category: 'festival'
        },
        {
          id: 23,
          image: defaultBannerImage,
          url: '/pages/productList/productList?type=festival',
          productId: '23',
          title: '限时活动',
          description: '双11预售，定金翻倍',
          category: 'festival'
        },
        {
          id: 24,
          image: defaultBannerImage,
          url: '/pages/productList/productList?type=festival',
          productId: '24',
          title: '情人节专场',
          description: '情侣套装享8折优惠',
          category: 'festival'
        },
        {
          id: 25,
          image: defaultBannerImage,
          url: '/pages/productList/productList?type=festival',
          productId: '25',
          title: '周年庆活动',
          description: '全场满减，最高减100',
          category: 'festival'
        }
      ]
    };

    // 默认轮播图数据（兼容旧版本）
    const defaultBanners = categoryBanners.discount;
    
    // 默认商品数据
    const defaultProducts = [
      {
        id: 1,
        name: '车载音乐U盘 64G 高品质无损音质',
        description: '预装10万首热门车载歌曲',
        price: '89.00',
        originalPrice: '129.00',
        capacity: '64G',
        interface: 'USB-A',
        sales: 2580,
        image: defaultProductImage,
        isNew: false,
        isHot: true,
        features: ['无损音质', '即插即用', '海量歌曲']
      },
      {
        id: 2,
        name: 'Type-C双接口音乐U盘 32G',
        description: '支持手机车载双用',
        price: '59.00',
        originalPrice: '89.00',
        capacity: '32G',
        interface: 'Type-C',
        sales: 1890,
        image: defaultProductImage,
        isNew: true,
        isHot: false,
        features: ['双接口', '高速传输', '兼容性强']
      },
      {
        id: 3,
        name: '豪华版车载U盘 128G 真金版',
        description: '金属材质 足量存储',
        price: '159.00',
        originalPrice: '229.00',
        capacity: '128G',
        interface: 'USB-A',
        sales: 980,
        image: defaultProductImage,
        isNew: false,
        isHot: true,
        features: ['金属材质', '足量容量', '三年质保']
      }
    ];
    
    // 初始化加载状态
    const initialLoadingStates = {};
    categoryBanners.discount.forEach((_, index) => {
      initialLoadingStates[index] = true;
    });

    this.setData({
      banners: defaultBanners,
      categoryBanners: categoryBanners,
      currentBanners: categoryBanners.discount,
      hotProducts: defaultProducts,
      defaultProductImage: defaultProductImage,
      defaultBannerImage: defaultBannerImage,
      defaultCategoryIcon: defaultCategoryIcon,
      loadingStates: initialLoadingStates,
      showClickHint: {}
    });
    
    // 从本地存储恢复用户上次选择的分类
    this.restoreCategorySelection();
  },

  /**
   * 分类图标加载错误处理
   */
  onCategoryImageError: function(e) {
    console.log('分类图标加载失败，使用占位图');
    // 获取占位图路径
    const { getDefaultImage } = require('../../utils/imageUtils');
    const placeholdImage = getDefaultImage('category');
    
    // 直接修改图片源
    const imageElement = e.currentTarget;
    if (imageElement && imageElement.setAttribute) {
      imageElement.setAttribute('src', placeholdImage);
    }
  },

  /**
   * 轮播图加载错误处理
   */
  onBannerImageError: function(e) {
    console.log('轮播图加载失败，使用占位图');
    const { getDefaultImage } = require('../../utils/imageUtils');
    const index = e.currentTarget.dataset.index;
    const banners = this.data.banners;
    if (banners[index]) {
      // 使用统一的占位图
      banners[index].image = getDefaultImage('banner');
      this.setData({ banners: banners });
    }
  },

  /**
   * 商品图片加载错误处理
   */
  onProductImageError: function(e) {
    console.log('商品图片加载失败，使用占位图');
    const { getDefaultImage } = require('../../utils/imageUtils');
    const index = e.currentTarget.dataset.index;
    const hotProducts = this.data.hotProducts;
    if (hotProducts[index]) {
      // 使用统一的占位图
      hotProducts[index].image = getDefaultImage('product');
      this.setData({ hotProducts: hotProducts });
    }
  },

  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady: function () {
    console.log('首页初次渲染完成');
  },

  /**
   * 恢复分类选择状态
   */
  restoreCategorySelection: function() {
    try {
      const savedCategory = wx.getStorageSync('lastSelectedCategory');
      if (savedCategory && this.data.categoryBanners[savedCategory]) {
        this.switchToCategory(savedCategory, false);
      }
    } catch (error) {
      console.log('恢复分类选择失败:', error);
    }
  },

  /**
   * 保存分类选择状态
   */
  saveCategorySelection: function(category) {
    try {
      wx.setStorageSync('lastSelectedCategory', category);
    } catch (error) {
      console.log('保存分类选择失败:', error);
    }
  },

  /**
   * 切换分类标签
   */
  switchCategory: function(e) {
    const category = e.currentTarget.dataset.category;
    this.switchToCategory(category, true);
  },

  /**
   * 切换到指定分类
   */
  switchToCategory: function(category, animate = true) {
    if (category === this.data.currentCategory) {
      return; // 已经是当前分类，无需切换
    }

    console.log('切换轮播图分类:', category);
    
    // 设置分类加载状态
    this.setData({ categoryLoading: true });
    
    // 准备新分类的加载状态
    const newCategoryBanners = this.data.categoryBanners[category] || [];
    const newLoadingStates = {};
    const newClickHint = {};
    
    newCategoryBanners.forEach((_, index) => {
      newLoadingStates[index] = true;
      newClickHint[index] = false;
    });
    
    // 更新数据
    this.setData({
      currentCategory: category,
      currentBanners: newCategoryBanners,
      currentBannerIndex: 0,
      currentTabId: `tab-${category}`,
      loadingStates: newLoadingStates,
      showClickHint: newClickHint,
      categoryLoading: false
    });

    // 保存用户选择
    if (animate) {
      this.saveCategorySelection(category);
    }

    // 添加切换动画效果
    if (animate) {
      this.playCategorySwitchAnimation();
    }

    // 模拟图片加载（实际项目中会自然加载）
    this.simulateCategoryLoading(newCategoryBanners);
  },

  /**
   * 模拟分类图片加载
   */
  simulateCategoryLoading: function(banners) {
    banners.forEach((_, index) => {
      setTimeout(() => {
        const updateData = {};
        updateData[`loadingStates[${index}]`] = false;
        this.setData(updateData);
      }, 300 + index * 200); // 逐个加载，模拟真实场景
    });
  },

  /**
   * 播放分类切换动画
   */
  playCategorySwitchAnimation: function() {
    // 使用微信小程序的CSS动画方式
    const animationData = wx.createAnimation({
      duration: 300,
      timingFunction: 'ease-in-out'
    });
    
    animationData.opacity(0.3).step();
    animationData.opacity(1).step();
    
    this.setData({
      bannerAnimation: animationData.export()
    });
  },

  /**
   * 重启轮播图自动播放
   */
  restartBannerAutoplay: function() {
    // 重置轮播图到第一张
    const swiper = this.createSelectorQuery().select('.banner');
    if (swiper) {
      swiper.node().then((res) => {
        if (res) {
          // 重新触发轮播图组件更新
          this.setData({ currentBannerIndex: 0 });
        }
      });
    }
  },

  /**
   * 轮播图变化事件
   */
  onBannerChange: function(e) {
    const currentIndex = e.detail.current;
    this.setData({
      currentBannerIndex: currentIndex
    });
    
    // 重置点击提示状态
    const updateData = {};
    updateData[`showClickHint[${currentIndex}]`] = false;
    this.setData(updateData);
  },

  /**
   * 轮播图图片加载完成
   */
  onBannerImageLoad: function(e) {
    const index = e.currentTarget.dataset.index;
    console.log(`轮播图 ${index} 加载完成`);
    
    const updateData = {};
    updateData[`loadingStates[${index}]`] = false;
    this.setData(updateData);
  },

  /**
   * 轮播图点击事件（增强版）
   */
  onBannerTap: function(e) {
    const index = e.currentTarget.dataset.index;
    const productId = e.currentTarget.dataset.productId;
    
    // 显示点击动画
    this.showClickAnimation(index);
    
    // 延迟执行跳转，让动画播放
    setTimeout(() => {
      if (productId) {
        // 跳转到商品详情页面
        wx.navigateTo({
          url: `/pages/productDetail/productDetail?id=${productId}`,
          success: () => {
            console.log('轮播图跳转成功');
          },
          fail: (err) => {
            console.error('轮播图跳转失败：', err);
            // 如果跳转失败，显示友好提示
            wx.showToast({
              title: '跳转失败，请稍后重试',
              icon: 'none'
            });
          }
        });
      } else {
        // 点击反馈
        wx.showToast({
          title: '该轮播图暂无关联商品',
          icon: 'none',
          duration: 1500
        });
      }
    }, 200); // 等待动画播放
  },

  /**
   * 显示点击动画
   */
  showClickAnimation: function(index) {
    // 先清除之前的动画状态
    const newShowClickHint = {};
    Object.keys(this.data.showClickHint).forEach(key => {
      newShowClickHint[key] = false;
    });
    
    // 设置当前点击的动画
    newShowClickHint[index] = true;
    
    this.setData({
      showClickHint: newShowClickHint
    });
    
    // 自动隐藏动画
    setTimeout(() => {
      const updateData = {};
      updateData[`showClickHint[${index}]`] = false;
      this.setData(updateData);
    }, 800);
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow: function () {
    console.log('首页显示');
  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide: function () {
    console.log('首页隐藏');
  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload: function () {
    console.log('首页卸载');
    
    // 清除倒计时定时器
    if (this.countdownTimer) {
      clearInterval(this.countdownTimer);
    }
  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh: function () {
    console.log('下拉刷新');
    
    // 重新加载数据
    this.loadBanners();
    this.loadHotProducts();
    
    // 停止下拉刷新
    wx.stopPullDownRefresh();
  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom: function () {
    console.log('触底加载更多');
    // 可以在这里加载更多商品
  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage: function () {
    const { getDefaultImage } = require('../../utils/imageUtils');
    return {
      title: 'U乐数码铺 - 车载音乐U盘专场',
      path: '/pages/index/index',
      imageUrl: getDefaultImage('banner')
    };
  },

  /**
   * 启动倒计时
   */
  startCountdown: function() {
    this.countdownTimer = setInterval(() => {
      const now = new Date();
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(0, 0, 0, 0);
      
      const diff = tomorrow - now;
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      
      const timeString = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
      
      this.setData({
        countdown: timeString
      });
    }, 1000);
  },

  /**
   * 从云数据库加载轮播图数据
   */
  loadBanners: function() {
    const app = getApp();
    
    // 检查云开发是否可用
    if (!app.globalData.cloudAvailable) {
      console.warn('云开发不可用，使用默认轮播图数据');
      // 使用已有的默认数据，但确保图片路径有效
      const { handleImagePath } = require('../../utils/imageUtils');
      const safeCategoryBanners = {};
      Object.keys(this.data.categoryBanners).forEach(category => {
        safeCategoryBanners[category] = this.data.categoryBanners[category].map(banner => ({
          ...banner,
          image: handleImagePath(banner.image, 'banner')
        }));
      });
      
      this.setData({ 
        categoryBanners: safeCategoryBanners,
        currentBanners: safeCategoryBanners[this.data.currentCategory] || []
      });
      return;
    }
    
    try {
      const db = wx.cloud.database();
      
      // 批量加载各分类的轮播图数据
      const categories = ['discount', 'new', 'hot', 'member', 'festival'];
      const loadPromises = categories.map(category => {
        return db.collection('banners')
          .where({
            isActive: true,
            category: category
          })
          .orderBy('sort', 'asc')
          .limit(5) // 限制每个分类最多5张图
          .get()
          .then(res => {
            console.log(`${category}分类数据:`, res.data);
            return {
              category,
              data: res.data.length > 0 ? res.data : this.data.categoryBanners[category]
            };
          })
          .catch(err => {
            console.warn(`加载${category}分类轮播图失败:`, err);
            return {
              category,
              data: this.data.categoryBanners[category]
            };
          });
      });
      
      Promise.all(loadPromises).then(results => {
        const updatedCategoryBanners = {};
        results.forEach(result => {
          // 使用增强的图片处理工具处理图片路径
          updatedCategoryBanners[result.category] = imageUtils.handleImagesInArray(
            result.data, 
            'image', 
            'banner'
          );
        });
        
        this.setData({
          categoryBanners: updatedCategoryBanners,
          currentBanners: updatedCategoryBanners[this.data.currentCategory] || []
        });
        
        console.log('分类轮播图数据加载完成:', updatedCategoryBanners);
      });
      
    } catch (error) {
      console.error('轮播图加载异常：', error);
    }
  },

  /**
   * 从云数据库加载热销商品数据
   */
  loadHotProducts: function() {
    const app = getApp();
    
    // 检查云开发是否可用
    if (!app.globalData.cloudAvailable) {
      console.warn('云开发不可用，使用默认商品数据');
      // 使用已有的默认数据，但确保图片路径有效
      const { handleImagePath } = require('../../utils/imageUtils');
      const safeProducts = this.data.hotProducts.map(product => ({
        ...product,
        image: handleImagePath(product.image, 'product')
      }));
      this.setData({ hotProducts: safeProducts });
      return;
    }
    
    try {
      const db = wx.cloud.database();
      
      // 查询热销商品集合
      db.collection('products').where({
        isHot: true,
        isActive: true
      }).orderBy('sales', 'desc').limit(10).get().then(res => {
        console.log('热销商品数据：', res.data);
        
        if (res.data.length > 0) {
          // 使用增强的图片处理工具处理图片路径
          const safeProducts = imageUtils.handleImagesInArray(res.data, 'image', 'product');
          
          this.setData({
            hotProducts: safeProducts
          });
        }
      }).catch(err => {
        // 检查是否是集合不存在错误
        if (err.errCode === -502005) {
          console.log('商品集合不存在，使用默认数据');
          // 已使用默认数据，无需重新设置
        } else {
          console.error('加载热销商品失败：', err);
          // 其他错误，确保图片路径有效
          const safeProducts = imageUtils.handleImagesInArray(this.data.hotProducts, 'image', 'product');
          this.setData({ hotProducts: safeProducts });
        }
      });
    } catch (error) {
      console.error('商品加载异常：', error);
    }
  },

  /**
   * 跳转到搜索页面
   */
  goToSearch: function() {
    wx.navigateTo({
      url: '/pages/search/search'
    });
  },

  /**
   * 轮播图点击事件
   */
  onBannerTap: function(e) {
    const productId = e.currentTarget.dataset.productId;
    if (productId) {
      // 跳转到商品详情页面
      wx.navigateTo({
        url: `/pages/productDetail/productDetail?id=${productId}`,
        success: () => {
          console.log('轮播图跳转成功');
        },
        fail: (err) => {
          console.error('轮播图跳转失败：', err);
          // 如果跳转失败，显示友好提示
          wx.showToast({
            title: '跳转失败，请稍后重试',
            icon: 'none'
          });
        }
      });
    }
  },

  /**
   * 跳转到分类页面
   */
  goToCategory: function(e) {
    const type = e.currentTarget.dataset.type;
    wx.navigateTo({
      url: `/pages/productList/productList?type=${type}`
    });
  },

  /**
   * 跳转到商品列表页面
   */
  goToProductList: function() {
    wx.switchTab({
      url: '/pages/productList/productList'
    });
  },

  /**
   * 跳转到商品详情页面
   */
  goToDetail: function(e) {
    const productId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/productDetail/productDetail?id=${productId}`
    });
  }
});
