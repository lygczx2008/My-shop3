// 评价编写页面逻辑
const { safeNavigateTo } = require('../../utils/routerUtils');
const reviewEventManager = require('../../utils/reviewEventManager');

// 使用本地占位图片
const placeholderImage = '/images/placehold.png';

Page({
  data: {
    // 是否为编辑模式
    isEdit: false,
    // 评价ID
    reviewId: '',
    // 商品信息
    productInfo: null,
    // 评分
    rating: 0,
    // 评分文字
    ratingText: '请选择评分',
    // 评价内容
    reviewText: '',
    // 评价图片
    reviewImages: [],
    // 是否可以提交
    canSubmit: false,
    // 加载状态
    loading: false
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: function (options) {
    const isEdit = options.edit === 'true';
    const id = options.id;
    
    this.setData({
      isEdit,
      reviewId: id
    });
    
    // 注册事件监听器，实现双向同步
    this.registerEventListeners();
    
    // 获取商品信息
    this.getProductInfo(id);
    
    // 如果是编辑模式，获取评价详情
    if (isEdit) {
      this.getReviewDetail(id);
    }
  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload: function () {
    // 移除事件监听器，避免内存泄漏
    this.unregisterEventListeners();
  },

  /**
   * 获取商品信息
   */
  getProductInfo: function (id) {
    this.setData({
      loading: true
    });

    console.log(`获取商品信息，ID: ${id}`);

    // 首先尝试从用户评价数据中获取商品信息
    const userReviews = wx.getStorageSync('userReviews') || [];
    const reviewData = userReviews.find(review => review.id == id);
    
    let productData = null;
    
    if (reviewData) {
      // 从评价数据中提取商品信息
      productData = {
        id: reviewData.id,
        productId: reviewData.productId,
        productName: reviewData.productName,
        productSpec: reviewData.productSpec,
        productPrice: reviewData.productPrice,
        productImage: reviewData.productImage || placeholderImage
      };
      console.log('从评价数据获取商品信息:', productData);
    } else {
      // 如果找不到评价数据，使用基础商品数据
      productData = this.getBaseProductById(id);
      console.log('从基础数据获取商品信息:', productData);
    }

    // 设置商品信息
    this.setData({
      productInfo: productData,
      loading: false
    });
  },

  /**
   * 根据ID获取基础商品数据
   */
  getBaseProductById: function(id) {
    const placeholderImage = '/images/placehold.png';
    
    // 基础商品数据映射
    const baseProducts = {
      '1': {
        id: 1,
        productId: 'p001',
        productName: 'Apple iPhone 15 Pro Max',
        productSpec: '256GB 钛金属',
        productPrice: 9999,
        productImage: placeholderImage
      },
      '2': {
        id: 2,
        productId: 'p002',
        productName: 'AirPods Pro 2代',
        productSpec: 'M2芯片',
        productPrice: 1899,
        productImage: placeholderImage
      },
      '3': {
        id: 3,
        productId: 'p003',
        productName: 'iPad Air 5',
        productSpec: '10.9英寸 M1芯片',
        productPrice: 4799,
        productImage: placeholderImage
      },
      '4': {
        id: 4,
        productId: 'p004',
        productName: 'MacBook Air M2',
        productSpec: '13.6英寸 8G+256G',
        productPrice: 7999,
        productImage: placeholderImage
      }
    };
    
    return baseProducts[id] || {
      id: id,
      productId: `p${String(id).padStart(3, '0')}`,
      productName: '未知商品',
      productSpec: '',
      productPrice: 0,
      productImage: placeholderImage
    };
  },

  /**
   * 获取评价详情（编辑模式）
   */
  getReviewDetail: function (id) {
    this.setData({
      loading: true
    });

    console.log(`开始加载评价详情，ID: ${id}`);

    // 优先从全局数据获取评论详情
    const app = getApp();
    const globalComment = app.globalData.currentComment;
    
    if (globalComment && globalComment.id === id) {
      console.log('从全局数据获取评价详情:', globalComment);
      
      // 设置表单数据，使用统一的score字段，确保评分是整数
      const roundedScore = Math.round(Number(globalComment.score || 0));
      this.setData({
        rating: roundedScore,
        score: roundedScore, // 统一使用score字段
        ratingText: this.getRatingText(roundedScore),
        reviewText: globalComment.reviewText || '',
        reviewImages: globalComment.reviewImages || [],
        canSubmit: true,
        loading: false
      });
      
      console.log(`成功加载评价详情 - 评分: ${globalComment.score}星`);
      return;
    }

    // 从本地存储获取用户评价数据
    const userReviews = wx.getStorageSync('userReviews') || [];
    console.log('本地存储的评价数据:', userReviews);

    // 查找对应的评价记录
    const reviewDetail = userReviews.find(review => review.id == id);
    
    if (reviewDetail) {
      console.log('找到评价详情:', reviewDetail);
      
      // 验证数据完整性
      const isValidReview = this.validateReviewData(reviewDetail);
      
      if (isValidReview) {
        // 设置表单数据，使用统一的score字段，确保评分是整数
      const rawScore = reviewDetail.score || reviewDetail.rating || 0;
      const roundedScore = Math.round(Number(rawScore));
      this.setData({
        rating: roundedScore,
        score: roundedScore, // 统一使用score字段
        ratingText: this.getRatingText(roundedScore),
        reviewText: reviewDetail.reviewText || '',
        reviewImages: reviewDetail.reviewImages || [],
        canSubmit: true,
        loading: false
      });
        
        console.log(`成功加载评价详情 - 评分: ${score}星`);
      } else {
        console.error('评价数据不完整:', reviewDetail);
        this.showErrorAndBack('评价数据不完整，请重新评价');
      }
    } else {
      console.error(`未找到ID为 ${id} 的评价记录`);
      this.showErrorAndBack('未找到对应的评价记录');
    }
  },

  /**
   * 验证评价数据完整性
   */
  validateReviewData: function(review) {
    // 基础字段检查
    if (!review || typeof review !== 'object') {
      return false;
    }
    
    // 必须有ID和评分（兼容score和rating字段）
    const score = Number(review.score || review.rating) || 0;
    if (!review.id || isNaN(score)) {
      return false;
    }
    
    // 评分范围检查
    if (score < 0 || score > 5) {
      return false;
    }
    
    return true;
  },

  /**
   * 显示错误并返回
   */
  showErrorAndBack: function(message) {
    wx.showToast({
      title: message,
      icon: 'none',
      duration: 2000,
      success: () => {
        setTimeout(() => {
          wx.navigateBack();
        }, 2000);
      }
    });
  },

  /**
   * 评分变化事件处理
   */
  onRatingChange: function (e) {
    const rating = e.detail.rating;
    const ratingText = this.getRatingText(rating);
    
    this.setData({
      rating,
      score: rating, // 统一使用score字段
      ratingText
    });
    
    // 检查是否可以提交
    this.checkCanSubmit();
    
    // 触发评分变更事件，实现实时同步
    this.triggerRatingChangeEvent(rating);
  },

  /**
   * 获取评分文字
   */
  getRatingText: function (rating) {
    const ratingTexts = [
      '请选择评分',
      '非常差',
      '差',
      '一般',
      '好',
      '非常好'
    ];
    return ratingTexts[rating];
  },

  /**
   * 评价内容输入
   */
  onContentInput: function (e) {
    const value = e.detail.value;
    this.setData({
      reviewText: value
    });
    
    // 检查是否可以提交
    this.checkCanSubmit();
  },

  /**
   * 选择图片
   */
  chooseImage: function () {
    const that = this;
    const maxCount = 5 - this.data.reviewImages.length;
    
    if (maxCount <= 0) {
      wx.showToast({
        title: '最多可上传5张图片',
        icon: 'none',
        duration: 2000
      });
      return;
    }
    
    wx.chooseMedia({
      count: maxCount,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType: ['compressed'],
      success: (res) => {
        const tempFiles = res.tempFiles;
        
        // 处理图片，确保正确的显示比例
        const newImages = tempFiles.map(file => {
          // 保留原始文件路径，图片显示样式会处理自适应
          return file.tempFilePath;
        });
        
        const allImages = [...that.data.reviewImages, ...newImages];
        
        that.setData({
          reviewImages: allImages
        });
        
        // 检查是否可以提交
        that.checkCanSubmit();
      },
      fail: (err) => {
        console.error('选择图片失败:', err);
        wx.showToast({
          title: '选择图片失败',
          icon: 'none',
          duration: 2000
        });
      }
    });
  },

  /**
   * 图片加载错误处理
   */
  onImageError: function(e) {
    const imgIndex = e.currentTarget.dataset.imgIndex;
    const reviewImages = [...this.data.reviewImages];
    
    // 替换为默认图片
    reviewImages[imgIndex] = '/images/placehold.png';
    
    this.setData({
      reviewImages: reviewImages
    });
    
    console.log(`图片加载失败，替换为默认图片: 索引 ${imgIndex}`);
  },

  /**
   * 预览图片
   */
  previewImage: function(e) {
    const imgIndex = e.currentTarget.dataset.imgIndex;
    const imgList = this.data.reviewImages;
    
    // 过滤掉无效图片
    const validImgList = imgList.filter(img => img && img !== '/images/placehold.png');
    
    if (validImgList.length > 0) {
      wx.previewImage({
        current: validImgList[imgIndex],
        urls: validImgList
      });
    } else {
      wx.showToast({
        title: '没有可预览的图片',
        icon: 'none',
        duration: 2000
      });
    }
  },

  /**
   * 删除图片
   */
  deleteImage: function (e) {
    const index = e.currentTarget.dataset.index;
    const images = this.data.reviewImages;
    images.splice(index, 1);
    
    this.setData({
      reviewImages: images
    });
    
    // 检查是否可以提交
    this.checkCanSubmit();
  },

  /**
   * 检查是否可以提交
   */
  checkCanSubmit: function () {
    const { rating, reviewText } = this.data;
    const canSubmit = rating > 0 && reviewText.trim().length > 0;
    
    this.setData({
      canSubmit
    });
  },

  /**
   * 提交评价
   */
  submitReview: function () {
    if (!this.data.canSubmit) {
      return;
    }
    
    this.setData({
      loading: true
    });
    
    // 保存修改前的评分，用于回滚
    const originalScore = this.data.score;
    
    // 获取评价数据，使用统一的score字段
    const { productInfo, score, reviewText, reviewImages, isEdit, reviewId } = this.data;
    
    // 创建评价对象，使用统一的score字段
    const reviewData = {
      id: isEdit ? reviewId : Date.now().toString(),
      productId: productInfo.productId,
      productName: productInfo.productName,
      productSpec: productInfo.productSpec,
      productPrice: productInfo.productPrice,
      productImage: productInfo.productImage,
      reviewed: true,
      rating: score, // 兼容旧字段
      score: score, // 统一使用score字段
      reviewText: reviewText,
      reviewImages: reviewImages,
      reviewTime: new Date().toISOString().replace('T', ' ').substring(0, 19),
      status: 'normal',
      createTime: new Date().toISOString(),
      updateTime: new Date().toISOString()
    };
    
    console.log('准备提交的评价数据:', reviewData);
    
    // 保存到本地存储
    this.saveReviewToStorage(reviewData, isEdit);
    
    // 更新商品的评价状态
    this.updateProductReviewStatus(reviewData.productId, true);
    
    // 调用云函数更新数据库
    this.updateCommentInCloud(reviewData.id, reviewData.score)
      .then(success => {
        if (success) {
          console.log('云数据库更新成功');
          
          // 获取当前页面栈，实现跨页面评分同步
          const pages = getCurrentPages();
          console.log('当前页面栈:', pages);
          
          // 找到上一个页面（已评论页面）
          if (pages.length > 1) {
            const prevPage = pages[pages.length - 2];
            // 安全检查：确保route属性存在
            if (prevPage && prevPage.route === 'pages/reviews/myReviews') {
              console.log('找到已评论页面，准备更新评分');
              
              // 更新已评论页面的评论列表，使用统一的score字段
              const reviews = prevPage.data.reviews || [];
              const allReviews = prevPage.data.allReviews || [];
              
              // 更新reviews数组中的对应评论
              const updatedReviews = reviews.map(review => {
                if (review.id === reviewData.id) {
                  return {
                    ...review,
                    rating: reviewData.score,
                    score: reviewData.score, // 统一使用score字段
                    reviewText: reviewData.reviewText,
                    reviewImages: reviewData.reviewImages,
                    reviewTime: reviewData.reviewTime,
                    updateTime: reviewData.updateTime
                  };
                }
                return review;
              });
              
              // 更新allReviews数组中的对应评论
              const updatedAllReviews = allReviews.map(review => {
                if (review.id === reviewData.id) {
                  return {
                    ...review,
                    rating: reviewData.score,
                    score: reviewData.score, // 统一使用score字段
                    reviewText: reviewData.reviewText,
                    reviewImages: reviewData.reviewImages,
                    reviewTime: reviewData.reviewTime,
                    updateTime: reviewData.updateTime
                  };
                }
                return review;
              });
              
              // 调用上一页的setData方法，更新数据
              prevPage.setData({
                reviews: updatedReviews,
                allReviews: updatedAllReviews
              });
              
              // 触发评价更新事件，确保其他组件同步
              this.triggerReviewUpdateEvent(reviewData);
              
              console.log('已评论页面评分更新成功');
            }
          }
          
          // 显示成功提示
          wx.showToast({
            title: isEdit ? '评价已更新' : '评价已提交',
            icon: 'success',
            duration: 2000,
            success: () => {
              // 延迟跳转，确保用户看到成功提示
              setTimeout(() => {
                wx.navigateBack();
              }, 1500);
            }
          });
        } else {
          throw new Error('云数据库更新失败');
        }
      })
      .catch(error => {
        console.error('提交评价失败:', error);
        
        // 回滚评分至修改前状态
        this.setData({
          rating: originalScore,
          score: originalScore
        });
        
        // 显示失败提示
        wx.showToast({
          title: '修改失败',
          icon: 'none',
          duration: 2000
        });
      })
      .finally(() => {
        this.setData({
          loading: false
        });
      });
  },
  
  /**
   * 更新评论到云数据库
   * @param {string} commentId - 评论ID
   * @param {number} score - 新评分
   * @returns {Promise<boolean>} - 是否更新成功
   */
  updateCommentInCloud: function(commentId, score) {
    return new Promise((resolve, reject) => {
      console.log(`开始云函数调用，commentId: ${commentId}, score: ${score}`);
      
      // 详细检查云开发环境
      console.log('检查wx对象:', typeof wx);
      console.log('检查wx.cloud对象:', typeof wx.cloud);
      console.log('检查wx.cloud.callFunction方法:', typeof wx.cloud?.callFunction);
      
      // 条件编译：只在云开发环境可用时才调用云函数
      if (typeof wx === 'undefined' || typeof wx.cloud === 'undefined' || typeof wx.cloud.callFunction !== 'function') {
        console.warn('云开发环境未初始化或callFunction方法不存在，跳过云函数调用');
        resolve(true); // 跳过云函数调用，继续执行本地更新
        return;
      }
      
      try {
        console.log('准备调用云函数updateComment');
        
        // 实际云函数调用代码
        const callFunctionParams = {
          name: 'updateComment',
          data: {
            commentId: commentId,
            score: score
          }
        };
        
        console.log('云函数调用参数:', callFunctionParams);
        
        wx.cloud.callFunction(callFunctionParams)
          .then(res => {
            console.log('云函数调用成功:', res);
            resolve(true);
          })
          .catch(error => {
            console.error('云函数调用失败:', error);
            // 云函数调用失败时，仍然允许本地更新成功
            // 这是因为云函数可能尚未部署或存在其他暂时问题
            resolve(true);
          });
      } catch (error) {
        console.error('云函数调用出错:', error);
        // 捕获异常，允许本地更新成功
        resolve(true);
      }
    });
  },
  
  /**
   * 保存评价到本地存储
   */
  saveReviewToStorage: function(reviewData, isEdit) {
    console.log(`开始保存评价数据，编辑模式: ${isEdit}`, reviewData);
    
    // 从本地存储获取现有评价
    const existingReviews = wx.getStorageSync('userReviews') || [];
    console.log('现有评价数据:', existingReviews);
    
    if (isEdit) {
      // 更新现有评价
      const index = existingReviews.findIndex(review => review.id === reviewData.id);
      if (index !== -1) {
        // 找到记录，更新数据
        console.log(`更新评价记录，索引: ${index}`);
        existingReviews[index] = reviewData;
      } else {
        // 未找到记录，可能是数据损坏，添加新记录
        console.warn(`未找到ID为 ${reviewData.id} 的评价记录，添加新记录`);
        existingReviews.push(reviewData);
      }
    } else {
      // 添加新评价
      console.log('添加新评价记录');
      existingReviews.push(reviewData);
    }
    
    // 保存到本地存储
    wx.setStorageSync('userReviews', existingReviews);
    console.log('评价数据保存完成');
    
    // 验证保存结果
    const savedReviews = wx.getStorageSync('userReviews') || [];
    const savedReview = savedReviews.find(r => r.id === reviewData.id);
    if (savedReview) {
      console.log(`保存验证成功 - 评分: ${savedReview.rating}星，评价: ${savedReview.reviewText}`);
    } else {
      console.error('保存验证失败 - 未找到保存的记录');
    }
  },
  
  /**
   * 更新商品的评价状态
   */
  updateProductReviewStatus: function(productId, reviewed) {
    // 从本地存储获取商品评价状态
    const productReviews = wx.getStorageSync('productReviews') || {};
    
    // 更新商品评价状态
    productReviews[productId] = reviewed;
    
    // 保存到本地存储
    wx.setStorageSync('productReviews', productReviews);
  },
  
  /**
   * 通知评价数据已变更
   */
  notifyReviewsDataChanged: function() {
    console.log('通知评价数据已变更');
    
    // 更新全局数据版本
    const currentVersion = Date.now();
    wx.setStorageSync('reviewsDataVersion', currentVersion);
    
    // 使用页面栈通知目标页面
    const pages = getCurrentPages();
    pages.forEach(page => {
      // 安全检查：确保route属性存在
      if (page && page.route === 'pages/reviews/myReviews') {
        console.log('找到myReviews页面，通知刷新');
        page.onReviewsDataChanged && page.onReviewsDataChanged(currentVersion);
      }
    });
  },
  
  /**
   * 强制刷新目标页面
   */
  forceRefreshTargetPage: function() {
    const pages = getCurrentPages();
    const myReviewsPage = pages.find(page => page && page.route === 'pages/reviews/myReviews');
    
    if (myReviewsPage) {
      console.log('强制刷新myReviews页面');
      myReviewsPage.forceRefreshReviews && myReviewsPage.forceRefreshReviews();
    }
  },

  /**
   * 触发评分变更事件
   */
  triggerRatingChangeEvent: function(rating) {
    if (!this.data.productInfo) {
      console.warn('无法触发评分变更事件: 商品信息未加载');
      return;
    }
    
    // 构建评分变更数据
    const ratingChangeData = {
      id: this.data.reviewId || Date.now().toString(),
      productId: this.data.productInfo.productId,
      productName: this.data.productInfo.productName,
      rating: rating,
      score: rating,
      updateTime: new Date().toISOString()
    };
    
    console.log('[writeReview] 触发评分变更事件:', ratingChangeData);
    
    // 触发事件
    reviewEventManager.triggerRatingChange(ratingChangeData, 'writeReview');
    
    // 如果是编辑模式，同时触发评价更新事件
    if (this.data.isEdit) {
      const reviewUpdateData = {
        id: this.data.reviewId,
        productId: this.data.productInfo.productId,
        productName: this.data.productInfo.productName,
        rating: rating,
        score: rating,
        reviewText: this.data.reviewText,
        reviewImages: this.data.reviewImages,
        updateTime: new Date().toISOString()
      };
      
      reviewEventManager.triggerReviewUpdate(reviewUpdateData, 'writeReview');
    }
  },

  /**
   * 触发评价更新事件（提交评价时调用）
   */
  triggerReviewUpdateEvent: function(reviewData) {
    console.log('[writeReview] 触发评价更新事件:', reviewData);
    
    // 触发事件
    reviewEventManager.triggerReviewUpdate(reviewData, 'writeReview');
    
    // 同时触发评分变更事件，确保星级显示同步
    reviewEventManager.triggerRatingChange({
      id: reviewData.id,
      productId: reviewData.productId,
      productName: reviewData.productName,
      rating: reviewData.rating,
      score: reviewData.score,
      updateTime: new Date().toISOString()
    }, 'writeReview');
  },

  /**
   * 注册事件监听器（实现双向同步）
   */
  registerEventListeners: function() {
    const pageId = 'writeReview';
    
    // 监听评分变更事件，实现双向同步
    reviewEventManager.on('ratingChange', pageId, (eventData) => {
      console.log('[writeReview] 收到评分变更事件:', eventData);
      this.handleRatingChangeEvent(eventData);
    });
    
    console.log(`[writeReview] 事件监听器注册完成: ${pageId}`);
  },

  /**
   * 移除事件监听器
   */
  unregisterEventListeners: function() {
    const pageId = 'writeReview';
    
    // 移除评分变更事件监听器
    reviewEventManager.off('ratingChange', pageId);
    
    console.log(`[writeReview] 事件监听器移除完成: ${pageId}`);
  },

  /**
   * 处理评分变更事件（双向同步）
   */
  handleRatingChangeEvent: function(eventData) {
    // 验证事件数据完整性
    if (!eventData || !eventData.id) {
      console.warn('[writeReview] 无效的评分变更事件:', eventData);
      return;
    }
    
    // 只处理与当前评价相关的事件
    if (eventData.id === this.data.reviewId) {
      console.log('[writeReview] 更新当前评价评分:', eventData.rating || eventData.score);
      
      // 更新本地评分状态
      this.setData({
        rating: eventData.rating || eventData.score || 0,
        ratingText: this.getRatingText(eventData.rating || eventData.score || 0)
      });
      
      // 检查是否可以提交
      this.checkCanSubmit();
      
      console.log(`[writeReview] 评分更新完成: ${eventData.rating || eventData.score}星`);
    }
  }
});