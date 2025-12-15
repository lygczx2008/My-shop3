// 编辑轮播图页面逻辑
const imageUtils = require('../../../utils/imageUtils');
const { safeNavigateBack } = require('../../../utils/routerUtils');

Page({
  data: {
    // 轮播图数据
    carousel: {
      title: '',
      description: '',
      imageUrl: '',
      isActive: true,
      order: 0,
      type: 'main'
    },
    // 是否为编辑模式
    isEdit: false,
    // 轮播图ID
    carouselId: ''
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    console.log('编辑轮播图页面加载，参数:', options);
    
    // 检查是否有传入的图片路径
    if (options && options.image) {
      const imagePath = decodeURIComponent(options.image);
      this.setData({
        'carousel.imageUrl': imagePath
      });
      
      // 自动验证图片比例
      this.validateCurrentImage(imagePath);
    }
    
    // 检查是否有ID参数，判断是编辑还是新增
    if (options && options.id) {
      this.setData({
        isEdit: true,
        carouselId: options.id
      });
      // 加载轮播图数据
      this.loadCarouselData(options.id);
    } else {
      this.setData({
        isEdit: false
      });
    }
  },

  /**
   * 加载轮播图数据
   */
  loadCarouselData(id) {
    console.log('加载轮播图数据，ID:', id);
    // 这里可以添加实际的数据加载逻辑，比如从数据库或云函数获取数据
    // 目前使用模拟数据
    wx.showLoading({
      title: '加载中...',
      mask: true
    });
    
    // 模拟异步加载
    setTimeout(() => {
      wx.hideLoading();
      // 模拟轮播图数据
      const mockCarousel = {
        _id: id,
        title: '限时特惠',
        description: '全场商品8折起，限时抢购中',
        imageUrl: '/images/placehold.png',
        isActive: true,
        order: 0,
        type: 'main',
        updateTime: new Date().toISOString()
      };
      
      this.setData({
        carousel: mockCarousel
      });
      console.log('轮播图数据加载完成');
    }, 500);
  },

  /**
   * 返回上一页
   */
  goBack() {
    safeNavigateBack(1);
  },

  /**
   * 保存轮播图
   */
  saveCarousel() {
    console.log('保存轮播图数据:', this.data.carousel);
    
    // 表单验证
    if (!this.data.carousel.title.trim()) {
      wx.showToast({
        title: '请输入轮播图标题',
        icon: 'none',
        duration: 2000
      });
      return;
    }
    
    if (!this.data.carousel.imageUrl || this.data.carousel.imageUrl === '') {
      wx.showToast({
        title: '请选择轮播图图片',
        icon: 'none',
        duration: 2000
      });
      return;
    }
    
    // 验证图片比例
    wx.showLoading({ title: '验证图片...', mask: true });
    
    imageUtils.validateBannerAspectRatio(this.data.carousel.imageUrl, (isValid, message) => {
      wx.hideLoading();
      
      if (isValid) {
        // 图片比例正确，继续保存
        this.performSave();
      } else {
        // 图片比例不正确，询问是否调整
        wx.showModal({
          title: '图片比例不符合要求',
          content: `${message}\n\n是否自动调整为2:1比例后保存？`,
          confirmText: '调整后保存',
          cancelText: '取消',
          success: (res) => {
            if (res.confirm) {
              // 自动调整图片后保存
              wx.showLoading({ title: '处理图片中...', mask: true });
              
              imageUtils.preprocessBannerImage(this.data.carousel.imageUrl, (success, processedPath, processMessage) => {
                wx.hideLoading();
                
                if (success) {
                  // 更新图片路径并保存
                  this.setData({
                    'carousel.imageUrl': processedPath
                  });
                  this.performSave();
                } else {
                  wx.showToast({
                    title: '图片处理失败',
                    icon: 'none',
                    duration: 2000
                  });
                }
              });
            }
          }
        });
      }
    });
  },

  /**
   * 执行保存操作
   */
  performSave() {
    wx.showLoading({
      title: '保存中...',
      mask: true
    });
    
    // 模拟保存操作
    setTimeout(() => {
      wx.hideLoading();
      
      wx.showToast({
        title: this.data.isEdit ? '轮播图更新成功' : '轮播图新增成功',
        icon: 'success',
        duration: 2000
      });
      
      // 返回上一页
      setTimeout(() => {
        wx.navigateBack({
          delta: 1
        });
      }, 2000);
      
      console.log('轮播图保存成功');
    }, 500);
  },

  /**
   * 标题变化事件
   */
  onTitleChange(e) {
    this.setData({
      'carousel.title': e.detail.value
    });
  },

  /**
   * 描述变化事件
   */
  onDescriptionChange(e) {
    this.setData({
      'carousel.description': e.detail.value
    });
  },

  /**
   * 选择图片
   */
  chooseImage() {
    console.log('选择图片');
    
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      crop: {
        quality: 90,
        aspectRatio: 2,
        aspectRatioPresets: [
          {
            width: 2,
            height: 1
          }
        ]
      },
      success: (res) => {
        console.log('选择图片成功:', res);
        if (res.tempFiles && res.tempFiles.length > 0) {
          const tempFilePath = res.tempFiles[0].tempFilePath;
          this.setData({
            'carousel.imageUrl': tempFilePath
          });
          
          // 验证图片比例
          this.validateCurrentImage(tempFilePath);
        }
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
   * 验证当前图片
   */
  validateCurrentImage(imagePath) {
    if (!imagePath) return;
    
    wx.showLoading({ title: '验证图片比例...', mask: true });
    
    imageUtils.validateBannerAspectRatio(imagePath, (isValid, message) => {
      wx.hideLoading();
      
      if (isValid) {
        wx.showToast({
          title: '图片比例正确',
          icon: 'success',
          duration: 1500
        });
      } else {
        wx.showModal({
          title: '图片比例提示',
          content: `${message}\n\n建议调整为2:1比例以获得最佳显示效果。`,
          showCancel: false,
          confirmText: '知道了'
        });
      }
    });
  },

  /**
   * 手动验证图片
   */
  manualValidateImage() {
    if (!this.data.carousel.imageUrl) {
      wx.showToast({
        title: '请先选择图片',
        icon: 'none',
        duration: 2000
      });
      return;
    }
    
    this.validateCurrentImage(this.data.carousel.imageUrl);
  },

  /**
   * 预览图片
   */
  previewImage() {
    if (this.data.carousel.imageUrl) {
      wx.previewImage({
        urls: [this.data.carousel.imageUrl],
        current: this.data.carousel.imageUrl,
        showmenu: true
      });
    }
  },

  /**
   * 排序变化事件
   */
  onOrderChange(e) {
    let order = parseInt(e.detail.value);
    // 确保输入为有效的正整数
    if (isNaN(order) || order < 1) {
      order = 1;
      wx.showToast({
        title: '排序序号必须为正整数',
        icon: 'none',
        duration: 1500
      });
    }
    this.setData({
      'carousel.order': order
    });
  },

  /**
   * 减少排序
   */
  decreaseOrder() {
    let order = this.data.carousel.order;
    if (order > 1) {
      order--;
      this.setData({
        'carousel.order': order
      });
      // 排序变更成功提示
      wx.showToast({
        title: '排序已调整',
        icon: 'success',
        duration: 1000
      });
    }
  },

  /**
   * 增加排序
   */
  increaseOrder() {
    let order = this.data.carousel.order;
    order++;
    this.setData({
      'carousel.order': order
    });
    // 排序变更成功提示
    wx.showToast({
      title: '排序已调整',
      icon: 'success',
      duration: 1000
    });
  },

  /**
   * 状态变化事件
   */
  onStatusChange(e) {
    this.setData({
      'carousel.isActive': e.detail.value
    });
  },

  /**
   * 图片加载错误处理
   */
  onImageError(e) {
    console.log('轮播图图片加载失败，使用深灰色替代图像');
    const { getDefaultImage } = require('../../../utils/imageUtils');
    this.setData({
      'carousel.imageUrl': getDefaultImage('banner')
    });
  }
});