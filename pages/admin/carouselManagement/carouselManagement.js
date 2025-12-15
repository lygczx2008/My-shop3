// 轮播图管理入口概览页面逻辑
const { safeNavigateTo, safeNavigateBack } = require('../../../utils/routerUtils');

Page({
  data: {
    // 统计数据
    totalCarouselCount: 12,
    activeCarouselCount: 8,
    inactiveCarouselCount: 4,
    mainCarouselCount: 5,
    activeMainCarouselCount: 3,
    relatedProductCount: 20,
    
    // 最近更新轮播图
    recentCarousels: [
      {
        _id: '1',
        title: '新品上市',
        imageUrl: '/images/placehold.png',
        type: 'main',
        isActive: true,
        updateTime: new Date().getTime()
      },
      {
        _id: '2',
        title: '限时优惠',
        imageUrl: '/images/placehold.png',
        type: 'main',
        isActive: true,
        updateTime: new Date().getTime() - 86400000
      },
      {
        _id: '3',
        title: '热销推荐',
        imageUrl: '/images/placehold.png',
        type: 'detail',
        productId: 'product_001',
        isActive: false,
        updateTime: new Date().getTime() - 172800000
      }
    ]
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: function (options) {
    console.log('轮播图管理入口概览页面加载');
    
    // 初始化数据
    this.loadCarouselStats();
    this.loadRecentCarousels();
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow: function () {
    console.log('轮播图管理入口概览页面显示');
    
    // 刷新数据
    this.loadCarouselStats();
    this.loadRecentCarousels();
  },

  /**
   * 返回上一页
   */
  goBack: function () {
    safeNavigateBack(1);
  },

  /**
   * 加载轮播图统计数据
   */
  loadCarouselStats: function () {
    try {
      // 模拟从服务器加载统计数据
      console.log('加载轮播图统计数据');
      
      // 在实际应用中，这里应该调用API获取真实数据
      // 现在使用模拟数据
      const totalCarouselCount = 12;
      const activeCarouselCount = 8;
      const inactiveCarouselCount = 4;
      const mainCarouselCount = 5;
      const activeMainCarouselCount = 3;
      const relatedProductCount = 20;
      
      this.setData({
        totalCarouselCount,
        activeCarouselCount,
        inactiveCarouselCount,
        mainCarouselCount,
        activeMainCarouselCount,
        relatedProductCount
      });
    } catch (error) {
      console.error('加载轮播图统计数据失败：', error);
      wx.showToast({
        title: '加载数据失败',
        icon: 'none'
      });
    }
  },

  /**
   * 加载最近更新的轮播图
   */
  loadRecentCarousels: function () {
    try {
      // 模拟从服务器加载最近更新的轮播图数据
      console.log('加载最近更新的轮播图数据');
      
      // 在实际应用中，这里应该调用API获取真实数据
      // 现在使用模拟数据
      const recentCarousels = [
        {
          _id: '1',
          title: '新品上市',
          imageUrl: '/images/placehold.png',
          type: 'main',
          isActive: true,
          updateTime: new Date().getTime()
        },
        {
          _id: '2',
          title: '限时优惠',
          imageUrl: '/images/placehold.png',
          type: 'main',
          isActive: true,
          updateTime: new Date().getTime() - 86400000
        },
        {
          _id: '3',
          title: '热销推荐',
          imageUrl: '/images/placehold.png',
          type: 'detail',
          productId: 'product_001',
          isActive: false,
          updateTime: new Date().getTime() - 172800000
        },
        {
          _id: '4',
          title: '品牌专区',
          imageUrl: '/images/placehold.png',
          type: 'main',
          isActive: true,
          updateTime: new Date().getTime() - 259200000
        },
        {
          _id: '5',
          title: '会员专享',
          imageUrl: '/images/placehold.png',
          type: 'main',
          isActive: false,
          updateTime: new Date().getTime() - 345600000
        }
      ];
      
      this.setData({
        recentCarousels
      });
    } catch (error) {
      console.error('加载最近更新的轮播图数据失败：', error);
      wx.showToast({
        title: '加载数据失败',
        icon: 'none'
      });
    }
  },

  /**
   * 跳转到主页轮播图列表
   */
  goToMainCarouselList: function () {
    try {
      safeNavigateTo('/pages/admin/carouselManagement/mainCarouselList');
    } catch (error) {
      console.error('跳转到主页轮播图列表失败：', error);
      wx.showToast({
        title: '跳转失败，请重试',
        icon: 'none'
      });
    }
  },

  /**
   * 跳转到详情页轮播图商品选择
   */
  goToProductSelect: function () {
    try {
      safeNavigateTo('/pages/admin/carouselManagement/productSelect');
    } catch (error) {
      console.error('跳转到商品选择页面失败：', error);
      wx.showToast({
        title: '跳转失败，请重试',
        icon: 'none'
      });
    }
  },

  /**
   * 新增主页轮播图
   */
  addMainCarousel: function () {
    try {
      safeNavigateTo('/pages/admin/carouselManagement/editMainCarousel');
    } catch (error) {
      console.error('跳转到新增主页轮播图页面失败：', error);
      wx.showToast({
        title: '跳转失败，请重试',
        icon: 'none'
      });
    }
  },

  /**
   * 跳转到编辑轮播图页面
   */
  goToEditCarousel: function (e) {
    const id = e.currentTarget.dataset.id;
    try {
      safeNavigateTo(`/pages/admin/carouselManagement/editMainCarousel?id=${id}`);
    } catch (error) {
      console.error('跳转到编辑轮播图页面失败：', error);
      wx.showToast({
        title: '跳转失败，请重试',
        icon: 'none'
      });
    }
  },

  /**
   * 跳转到查看全部轮播图页面
   */
  goToAllCarousels: function () {
    try {
      safeNavigateTo('/pages/admin/carouselManagement/allCarousels');
    } catch (error) {
      console.error('跳转到全部轮播图页面失败：', error);
      wx.showToast({
        title: '跳转失败，请重试',
        icon: 'none'
      });
    }
  },

  /**
   * 跳转到轮播图设置页面
   */
  goToCarouselSettings: function () {
    try {
      safeNavigateTo('/pages/admin/carouselManagement/settings');
    } catch (error) {
      console.error('跳转到轮播图设置页面失败：', error);
      wx.showToast({
        title: '跳转失败，请重试',
        icon: 'none'
      });
    }
  },

  /**
   * 格式化时间
   */
  formatTime: function (timestamp) {
    if (!timestamp) return '';
    
    const now = new Date();
    const updateDate = new Date(timestamp);
    const diffTime = now - updateDate;
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      return '今天';
    } else if (diffDays === 1) {
      return '昨天';
    } else if (diffDays < 7) {
      return `${diffDays}天前`;
    } else {
      return `${updateDate.getMonth() + 1}月${updateDate.getDate()}日`;
    }
  },

  /**
   * 阻止事件冒泡
   */
  stopPropagation: function (e) {
    // 阻止事件冒泡，避免触发父元素的点击事件
    e.stopPropagation();
  }
});