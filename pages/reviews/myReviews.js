// 我的评价列表页面逻辑
const { safeNavigateTo, safeSwitchTab } = require('../../utils/routerUtils');
const reviewEventManager = require('../../utils/reviewEventManager');

Page({
  data: {
    // 加载状态
    loading: false,
    // 当前筛选标签
    activeTab: 'all',
    // 评价数据
    allReviews: [],
    // 筛选后的评价列表
    reviews: [],
    // 数据版本号（用于检测变更）
    dataVersion: 0,
    // 最后检查时间
    lastCheckTime: 0
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: function (options) {
    // 注册实时事件监听器
    this.registerEventListeners();
    
    // 获取评价数据
    this.getReviewsList();
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow: function () {
    console.log('页面显示，开始强制刷新评价数据');
    
    // 自动切换到"已评价"标签，确保新评价能立即显示
    this.setData({
      activeTab: 'all'
    });

    // 检查数据版本，判断是否需要刷新
    const currentVersion = this.data.dataVersion || 0;
    const storageVersion = wx.getStorageSync('reviewsDataVersion') || 0;
    
    if (storageVersion > currentVersion) {
      console.log(`检测到数据更新: ${currentVersion} → ${storageVersion}`);
      this.setData({
        dataVersion: storageVersion,
        lastCheckTime: Date.now()
      });
      
      // 使用Promise化的刷新机制
      this.refreshReviewsData()
        .then(() => {
          console.log('数据更新刷新完成');
        })
        .catch(error => {
          console.error('数据更新刷新失败:', error);
          // 降级处理：使用基础刷新
          this.getReviewsList();
        });
    } else {
      console.log('数据未更新，使用常规刷新');
      // 常规三次刷新机制
      this.getReviewsList();
      
      setTimeout(() => {
        this.getReviewsList();
      }, 300);
      
      setTimeout(() => {
        this.getReviewsList();
      }, 800);
    }
  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide: function () {
    // 清理事件监听器，避免内存泄漏
    this.unregisterEventListeners();
  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload: function () {
    // 清理事件监听器，避免内存泄漏
    this.unregisterEventListeners();
  },

  /**
   * 获取评价列表
   */
  getReviewsList: function () {
    this.setData({
      loading: true
    });

    // 使用本地占位图片
    const placeholderImage = '/images/placehold.png';
    
    // 优先从本地存储获取用户的评价数据
    const userReviews = wx.getStorageSync('userReviews') || [];
    console.log('本地存储的用户评价:', userReviews);
    
    // 从本地存储获取商品评价状态
    const productReviews = wx.getStorageSync('productReviews') || {};
    console.log('本地存储的商品状态:', productReviews);

    // 构建显示数据，优先使用存储数据
    let displayReviews = [];

    // 1. 首先添加所有已存储的评价（最高优先级）
    userReviews.forEach(storedReview => {
      // 数据验证和类型转换 - 支持score和rating两种字段名，优先使用score
      const score = Number(storedReview.score || storedReview.rating) || 0;
      const isValidScore = score >= 0 && score <= 5;
      
      if (!isValidScore) {
        console.warn(`异常评分数据: ${storedReview.score || storedReview.rating}, 商品: ${storedReview.productName || storedReview.productId}`);
      }
      
      const reviewItem = {
        id: storedReview.id,
        orderId: storedReview.orderId || `order-${storedReview.id}`,
        productId: storedReview.productId,
        productName: storedReview.productName || '未知商品',
        productSpec: storedReview.productSpec || '',
        productPrice: Number(storedReview.productPrice) || 0,
        productImage: storedReview.productImage || placeholderImage,
        reviewed: Boolean(storedReview.reviewed),
        rating: isValidScore ? score : 0, // 确保评分在有效范围内，同时保持rating字段用于前端显示
        score: isValidScore ? score : 0, // 添加score字段
        reviewText: storedReview.reviewText || '',
        reviewImages: Array.isArray(storedReview.reviewImages) ? storedReview.reviewImages : [],
        reviewTime: storedReview.reviewTime || new Date().toISOString().replace('T', ' ').substring(0, 19),
        status: storedReview.status || 'normal',
        createTime: storedReview.createTime || new Date().toISOString(),
        updateTime: storedReview.updateTime || new Date().toISOString()
      };
      displayReviews.push(reviewItem);
      console.log(`添加存储的评价: ${reviewItem.productName} - ${reviewItem.score}分 [${reviewItem.reviewed ? '已评价' : '未评价'}]`);
      
      // 验证五星显示逻辑
      const starArray = [1, 2, 3, 4, 5];
      const activeStars = starArray.filter(star => star <= reviewItem.score).length;
      console.log(`五星显示验证: 应显示${activeStars}颗星，评分${reviewItem.score}分`);
    });

    // 2. 然后添加基础商品数据中未评价的商品（补充数据）
    const baseProducts = this.getBaseProducts(); // 分离基础数据获取
    baseProducts.forEach(product => {
      const existsInStorage = displayReviews.find(review => review.productId === product.productId);
      if (!existsInStorage) {
        // 只有未在存储中的商品才添加基础数据
        displayReviews.push({
          ...product,
          reviewed: productReviews[product.productId] || false
        });
        console.log(`添加基础商品: ${product.productName} - 未评价`);
      }
    });

    console.log('最终显示的评价数据:', displayReviews);

    // 确保数据更新完成后再筛选，避免时序问题
    this.setData({
      allReviews: displayReviews,
      loading: false
    }, () => {
      console.log('数据更新完成，开始筛选评价列表');
      // 在setData回调中执行筛选，确保数据已更新
      this.filterReviews();
    });
  },

  /**
   * 获取基础商品数据（分离出来便于维护）
   */
  getBaseProducts: function () {
    const placeholderImage = '/images/placehold.png';
    
    return [
      {
        id: 1,
        orderId: '20251201001',
        productId: 'p001',
        productName: 'Apple iPhone 15 Pro Max',
        productSpec: '256GB 钛金属',
        productPrice: 9999,
        productImage: placeholderImage,
        reviewed: false, // 默认未评价，由存储数据决定
        rating: 0,
        reviewText: '',
        reviewImages: [],
        reviewTime: '',
        status: 'normal',
        createTime: '2025-12-01 10:00:00',
        updateTime: '2025-12-01 10:00:00'
      },
      {
        id: 2,
        orderId: '20251202002',
        productId: 'p002',
        productName: 'AirPods Pro 2代',
        productSpec: 'M2芯片',
        productPrice: 1899,
        productImage: placeholderImage,
        reviewed: false, // 默认未评价
        rating: 0,
        reviewText: '',
        reviewImages: [],
        reviewTime: '',
        status: 'normal',
        createTime: '2025-12-02 15:30:00',
        updateTime: '2025-12-02 15:30:00'
      },
      {
        id: 3,
        orderId: '20251203003',
        productId: 'p003',
        productName: 'iPad Air 5',
        productSpec: '10.9英寸 M1芯片',
        productPrice: 4799,
        productImage: placeholderImage,
        reviewed: false,
        rating: 0,
        reviewText: '',
        reviewImages: [],
        reviewTime: '',
        status: 'normal',
        createTime: '2025-12-03 11:20:00',
        updateTime: '2025-12-03 11:20:00'
      },
      {
        id: 4,
        orderId: '20251204004',
        productId: 'p004',
        productName: 'MacBook Air M2',
        productSpec: '13.6英寸 8G+256G',
        productPrice: 7999,
        productImage: placeholderImage,
        reviewed: false,
        rating: 0,
        reviewText: '',
        reviewImages: [],
        reviewTime: '',
        status: 'normal',
        createTime: '2025-12-04 14:45:00',
        updateTime: '2025-12-04 14:45:00'
      }
    ];
  },

  /**
   * 筛选评价列表
   */
  filterReviews: function () {
    const activeTab = this.data.activeTab;
    const allReviews = this.data.allReviews;

    let filteredReviews = [];

    switch (activeTab) {
      case 'pending':
        // 未评价：显示未评价的商品
        filteredReviews = allReviews.filter(item => !item.reviewed);
        break;
      case 'all':
      default:
        // 已评价：显示已评价的商品
        filteredReviews = allReviews.filter(item => item.reviewed);
        break;
    }

    this.setData({
      reviews: filteredReviews
    });
  },

  /**
   * 切换筛选标签
   */
  switchTab: function (e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({
      activeTab: tab
    });
    // 筛选评价列表
    this.filterReviews();
  },

  /**
   * 跳转到商品详情页
   */
  goToProductDetail: function (e) {
    const productId = e.currentTarget.dataset.productId;
    safeNavigateTo(`/pages/productDetail/productDetail?id=${productId}`);
  },

  /**
   * 去评价
   */
  writeReview: function (e) {
    const id = e.currentTarget.dataset.id;
    safeNavigateTo(`/pages/reviews/writeReview?id=${id}`);
  },

  /**
   * 编辑评价
   */
  editReview: function (e) {
    const id = e.currentTarget.dataset.id;
    
    // 找到对应的评论数据
    const review = this.data.reviews.find(item => item.id === id) || this.data.allReviews.find(item => item.id === id);
    
    if (review) {
      // 将评论数据存入全局数据，统一字段名，确保评分字段为score
      const app = getApp();
      app.globalData.currentComment = {
        ...review,
        score: review.score || review.rating || 0, // 统一使用score字段，确保有默认值
        rating: undefined // 移除rating字段，避免混淆
      };
      console.log('编辑评论，存入全局数据:', app.globalData.currentComment);
      
      // 确保全局数据中的score字段有效
      if (app.globalData.currentComment.score === undefined || app.globalData.currentComment.score === null) {
        app.globalData.currentComment.score = 0;
      }
      
      // 跳转到编辑评论页面
      safeNavigateTo(`/pages/reviews/writeReview?id=${id}&edit=true`);
    } else {
      wx.showToast({
        title: '未找到评论数据',
        icon: 'none'
      });
    }
  },

  /**
   * 删除评价
   */
  deleteReview: function (e) {
    const id = e.currentTarget.dataset.id;
    const that = this;

    // 显示确认删除对话框
    wx.showModal({
      title: '删除评价',
      content: '确定要删除这条评价吗？',
      confirmText: '删除',
      confirmColor: '#FF4400',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          // 模拟删除评价
          that.deleteReviewApi(id);
        }
      }
    });
  },

  /**
   * 图片加载错误处理
   */
  onImageError: function(e) {
    const reviewId = e.currentTarget.dataset.reviewId;
    const imgIndex = e.currentTarget.dataset.imgIndex;
    
    // 更新数据，移除无效图片
    const allReviews = this.data.allReviews.map(review => {
      if (review.id === reviewId) {
        const updatedReviewImages = [...review.reviewImages];
        updatedReviewImages[imgIndex] = ''; // 将无效图片设为空字符串
        
        return {
          ...review,
          reviewImages: updatedReviewImages
        };
      }
      return review;
    });
    
    this.setData({
      allReviews
    });
    
    // 重新筛选评价列表
    this.filterReviews();
  },
  
  /**
   * 图片预览功能
   */
  previewImage: function(e) {
    const imgIndex = e.currentTarget.dataset.imgIndex;
    const imgList = e.currentTarget.dataset.imgList;
    
    // 过滤掉无效图片
    const validImgList = imgList.filter(img => img);
    
    if (validImgList.length > 0) {
      wx.previewImage({
        current: validImgList[imgIndex],
        urls: validImgList,
        success: function(res) {
          // 预览成功
        },
        fail: function(err) {
          console.error('预览图片失败:', err);
          wx.showToast({
            title: '预览图片失败',
            icon: 'none'
          });
        }
      });
    }
  },
  
  /**
   * 模拟删除评价API
   */
  deleteReviewApi: function (id) {
    this.setData({
      loading: true
    });

    // 模拟异步请求
    setTimeout(() => {
      // 更新本地数据
      let allReviews = this.data.allReviews.map(item => {
        if (item.id === id) {
          return {
            ...item,
            status: 'deleted'
          };
        }
        return item;
      });

      // 更新本地存储中的评价数据
      this.updateReviewInStorage(id, 'deleted');

      this.setData({
        allReviews,
        loading: false
      });

      // 筛选评价列表
      this.filterReviews();

      // 显示删除成功提示
      wx.showToast({
        title: '评价已删除',
        icon: 'success',
        duration: 2000
      });
    }, 1000);
  },
  
  /**
   * 更新本地存储中的评价数据
   */
  updateReviewInStorage: function(id, status) {
    // 从本地存储获取现有评价
    const existingReviews = wx.getStorageSync('userReviews') || [];
    
    // 更新评价状态
    const updatedReviews = existingReviews.map(review => {
      if (review.id === id) {
        return {
          ...review,
          status: status
        };
      }
      return review;
    });
    
    // 保存到本地存储
    wx.setStorageSync('userReviews', updatedReviews);
  },
  
  /**
   * 响应数据变更通知
   */
  onReviewsDataChanged: function(newVersion) {
    console.log(`收到数据变更通知: 版本${newVersion}`);
    
    this.setData({
      dataVersion: newVersion,
      lastCheckTime: Date.now()
    }, () => {
      // 立即刷新数据
      this.getReviewsList();
    });
  },
  
  /**
   * 强制刷新评价数据（供外部调用）
   */
  forceRefreshReviews: function() {
    console.log('收到强制刷新请求');
    
    // 更新版本号
    const newVersion = Date.now();
    this.setData({
      dataVersion: newVersion
    }, () => {
      // 强制刷新数据
      this.refreshReviewsData()
        .then(() => {
          console.log('强制刷新完成');
        })
        .catch(error => {
          console.error('强制刷新失败:', error);
          this.getReviewsList(); // 降级处理
        });
    });
  },
  
  /**
   * Promise化的数据刷新方法
   */
  refreshReviewsData: function() {
    return new Promise((resolve, reject) => {
      try {
        console.log('开始Promise化的数据刷新');
        
        // 立即执行第一次刷新
        this.getReviewsList();
        
        // 设置延迟刷新
        const refresh1 = setTimeout(() => {
          this.getReviewsList();
        }, 300);
        
        const refresh2 = setTimeout(() => {
          this.getReviewsList();
          
          // 所有刷新完成后清理并resolve
          clearTimeout(refresh1);
          clearTimeout(refresh2);
          resolve();
        }, 800);
        
      } catch (error) {
        console.error('Promise化刷新失败:', error);
        reject(error);
      }
    });
  },

  /**
   * 图片加载错误处理
   */
  onImageError: function(e) {
    const { type, index, reviewIndex } = e.currentTarget.dataset;
    console.warn(`图片加载失败: ${type}[${index}]`, e);
    
    // 根据图片类型设置默认图片
    const defaultImages = {
      'product': '/images/placehold.png',
      'review': '/images/placehold.png', 
      'avatar': '/images/default-avatar.png'
    };
    
    const defaultImage = defaultImages[type] || '/images/placehold.png';
    
    // 如果是评价图片中的错误，需要特殊处理
    if (type === 'review' && reviewIndex !== undefined) {
      const reviews = this.data.reviews;
      if (reviews[reviewIndex] && reviews[reviewIndex].images) {
        reviews[reviewIndex].images[index] = defaultImage;
        this.setData({
          reviews: reviews
        });
      }
    }
  },

  /**
   * 验证评分显示逻辑
   */
  validateRatingDisplay: function(review) {
    // 优先使用score字段，兼容rating字段
    const score = Number(review.score || review.rating) || 0;
    
    // 检查评分范围
    if (score < 0 || score > 5) {
      console.warn(`评分超出范围: ${score}, 商品: ${review.productName}`);
      return false;
    }
    
    // 确保评分是整数，避免小数评分导致显示问题
    const roundedScore = Math.round(score);
    
    // 计算应该显示的星数，确保5星能正确显示
    const activeStars = Math.min(Math.max(Math.round(roundedScore), 0), 5);
    console.log(`评分验证: ${review.productName} - ${score}分应显示${activeStars}颗星`);
    
    // 确保前端使用正确的score和rating字段，保持一致性
    if (review.rating !== roundedScore || review.score !== roundedScore) {
      console.log(`同步评分字段: rating=${review.rating}, score=${review.score} → ${roundedScore}`);
      review.rating = roundedScore;
      review.score = roundedScore;
    }
    
    return true;
  },

  /**
   * 注册事件监听器
   */
  registerEventListeners: function() {
    const pageId = 'myReviews';
    
    // 监听评分变更事件
    reviewEventManager.on('ratingChange', pageId, (eventData) => {
      console.log('[myReviews] 收到评分变更事件:', eventData);
      this.handleRatingChange(eventData);
    });
    
    // 监听评价更新事件
    reviewEventManager.on('reviewUpdate', pageId, (eventData) => {
      console.log('[myReviews] 收到评价更新事件:', eventData);
      this.handleReviewUpdate(eventData);
    });
    
    console.log(`[myReviews] 事件监听器注册完成: ${pageId}`);
  },

  /**
   * 移除事件监听器
   */
  unregisterEventListeners: function() {
    const pageId = 'myReviews';
    
    reviewEventManager.off('ratingChange', pageId);
    reviewEventManager.off('reviewUpdate', pageId);
    
    console.log(`[myReviews] 事件监听器移除完成: ${pageId}`);
  },

  /**
   * 处理评分变更事件
   */
  handleRatingChange: function(eventData) {
    const { id, rating, score, _event } = eventData;
    
    // 检查事件版本，避免处理过时的更新
    const currentVersion = this.data.dataVersion || 0;
    if (_event && _event.version <= currentVersion) {
      console.log(`[myReviews] 忽略过时事件: v${_event.version} <= v${currentVersion}`);
      return;
    }
    
    // 更新本地数据
    const allReviews = this.data.allReviews.map(review => {
      if (review.id === id) {
        const updatedReview = {
          ...review,
          rating: rating || score || 0,
          score: score || rating || 0,
          updateTime: new Date().toISOString()
        };
        
        console.log(`[myReviews] 更新评价评分: ${review.productName} -> ${updatedReview.score}分`);
        return updatedReview;
      }
      return review;
    });
    
    this.setData({
      allReviews,
      dataVersion: Date.now()
    });
    
    // 重新筛选评价列表
    this.filterReviews();
    
    // 更新本地存储
    this.updateLocalStorage();
    
    console.log(`[myReviews] 评分变更处理完成: ${id} -> ${rating || score}分`);
  },

  /**
   * 处理评价更新事件
   */
  handleReviewUpdate: function(eventData) {
    const { id, _event } = eventData;
    
    // 检查事件版本，避免处理过时的更新
    const currentVersion = this.data.dataVersion || 0;
    if (_event && _event.version <= currentVersion) {
      console.log(`[myReviews] 忽略过时事件: v${_event.version} <= v${currentVersion}`);
      return;
    }
    
    // 强制刷新数据，确保数据一致性
    console.log(`[myReviews] 强制刷新评价数据: ${id}`);
    this.getReviewsList();
    
    // 更新数据版本
    this.setData({
      dataVersion: Date.now()
    });
  },

  /**
   * 更新本地存储
   */
  updateLocalStorage: function() {
    try {
      // 更新本地存储的数据版本
      wx.setStorageSync('reviewsDataVersion', Date.now());
      
      // 更新用户评价数据
      const userReviews = this.data.allReviews
        .filter(review => review.reviewed)
        .map(review => ({
          id: review.id,
          orderId: review.orderId,
          productId: review.productId,
          productName: review.productName,
          productSpec: review.productSpec,
          productPrice: review.productPrice,
          productImage: review.productImage,
          reviewed: review.reviewed,
          rating: review.rating,
          score: review.score,
          reviewText: review.reviewText,
          reviewImages: review.reviewImages,
          reviewTime: review.reviewTime,
          status: review.status,
          createTime: review.createTime,
          updateTime: review.updateTime
        }));
      
      wx.setStorageSync('userReviews', userReviews);
      
      console.log('[myReviews] 本地存储更新完成');
    } catch (error) {
      console.error('[myReviews] 本地存储更新失败:', error);
    }
  },

  /**
   * 触发评分变更事件（供外部调用）
   */
  triggerRatingChange: function(reviewData) {
    reviewEventManager.triggerRatingChange(reviewData, 'myReviews');
  }
});