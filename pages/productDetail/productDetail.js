// productDetail.js - 商品详情页逻辑
const { handleImagePath } = require('../../utils/imageUtils');

Page({
  data: {
    // 商品信息
    product: {
      id: '',
      name: '',
      description: '',
      price: 0,
      originalPrice: 0,
      discount: 0,
      images: [],
      detailImages: [],
      capacityOptions: [],
      interfaceOptions: [],
      features: [],
      brand: '',
      model: '',
      material: '',
      color: '',
      packageInfo: '',
      rating: 4.8,
      reviewCount: 0,
      sales: 0,
      stock: 0
    },
    
    // 选择的规格
    selectedCapacity: '',
    selectedInterface: '',
    quantity: 1,
    stock: 0,
    
    // 用户评价
    reviews: [],
    
    // 购物车数量
    cartCount: 0,
    
    // 轮播图相关
    currentSwiperIndex: 0,
    isImageLoading: true,
    
    // 默认图片
    defaultImage: ''
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: function (options) {
    console.log('商品详情页加载', options);
    
    // 初始化默认图片
    const { getDefaultImage } = require('../../utils/imageUtils');
    this.setData({
      defaultImage: getDefaultImage('product'),
      // 添加来源标识，用于控制按钮显示
      from: options.from || ''
    });
    
    const productId = options.id;
    if (!productId) {
      wx.showToast({
        title: '商品不存在',
        icon: 'none'
      });
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
      return;
    }
    
    this.setData({
      'product.id': productId
    });
    
    // 云开发环境已在app.js中初始化
    
    // 加载商品详情
    this.loadProductDetail();
    
    // 加载用户评价
    this.loadReviews();
    
    // 更新购物车数量
    this.updateCartCount();
  },

  /**
   * 页面显示时更新购物车数量
   */
  onShow: function() {
    this.updateCartCount();
  },
  
  /**
   * 图片加载失败处理函数
   * @param {Object} e 事件对象
   */
  onImageLoadError: function(e) {
    // 获取图片类型和索引
    const { type, index } = e.currentTarget.dataset;
    // 获取失败的图片URL
    const failedUrl = e.currentTarget.src;
    // 使用正确的默认图片
    const { getDefaultImage } = require('../../utils/imageUtils');
    const placeholderImg = getDefaultImage(type);
    
    console.log('🔴 图片加载失败详情：');
    console.log('   - 类型：', type);
    console.log('   - 索引：', index);
    console.log('   - 失败URL：', failedUrl);
    console.log('   - 事件对象：', e);
    
    // 检查是否为Steam URL
    if (failedUrl && /steamcommunity\.com|steampowered\.com|steamcdn\.akamaihd\.net|steamuserimages\.akamaihd\.net/i.test(failedUrl)) {
      console.log('   🚨 这是一个Steam URL，应该在数据处理阶段就被拦截！');
    }
    
    // 根据不同图片类型更新对应数据
    try {
      switch(type) {
        case 'product':
          // 更新商品主图
          const productImages = [...this.data.product.images];
          console.log('   🔄 正在替换商品主图，当前图片数组：', productImages);
          productImages[index] = placeholderImg;
          console.log('   ✅ 替换后图片数组：', productImages);
          this.setData({
            'product.images': productImages
          });
          break;
        case 'detail':
          // 更新商品详情图
          const detailImages = [...this.data.product.detailImages];
          console.log('   🔄 正在替换详情图，当前图片数组：', detailImages);
          detailImages[index] = placeholderImg;
          console.log('   ✅ 替换后图片数组：', detailImages);
          this.setData({
            'product.detailImages': detailImages
          });
          break;
        case 'avatar':
          // 更新用户头像
          const reviews = [...this.data.reviews];
          console.log('   🔄 正在替换用户头像，当前评论数组：', reviews);
          if (reviews[index]) {
            reviews[index].avatar = placeholderImg;
            console.log('   ✅ 替换后评论数组：', reviews);
            this.setData({
              reviews: reviews
            });
          }
          break;
        case 'review':
          // 更新评价图片
          const reviewIndex = e.currentTarget.dataset.reviewIndex || Math.floor(index / 3); // 假设每行3张图
          const reviewsWithImages = [...this.data.reviews];
          console.log('   🔄 正在替换评价图片，当前评论数组：', reviewsWithImages);
          if (reviewsWithImages[reviewIndex] && reviewsWithImages[reviewIndex].images) {
            const reviewImages = [...reviewsWithImages[reviewIndex].images];
            reviewImages[index % 3] = placeholderImg;
            reviewsWithImages[reviewIndex].images = reviewImages;
            console.log('   ✅ 替换后评论数组：', reviewsWithImages);
            this.setData({
              reviews: reviewsWithImages
            });
          }
          break;
        default:
          console.error('   ❌ 未知图片类型：', type);
      }
    } catch (error) {
      console.error('   💥 更新图片失败：', error);
    }
  },
  
  /**
   * 图片加载完成处理函数
   * @param {Object} e 事件对象
   */
  onImageLoad: function() {
    this.setData({
      isImageLoading: false
    });
  },
  
  /**
   * 轮播图切换事件处理函数
   * @param {Object} e 事件对象
   */
  onSwiperChange: function(e) {
    this.setData({
      currentSwiperIndex: e.detail.current
    });
  },
  
  /**
   * 上一张图片
   */
  prevImage: function() {
    const { currentSwiperIndex, product } = this.data;
    const totalImages = product.images.length;
    let newIndex = currentSwiperIndex - 1;
    
    if (newIndex < 0) {
      newIndex = totalImages - 1;
    }
    
    this.setData({
      currentSwiperIndex: newIndex
    });
  },
  
  /**
   * 下一张图片
   */
  nextImage: function() {
    const { currentSwiperIndex, product } = this.data;
    const totalImages = product.images.length;
    let newIndex = currentSwiperIndex + 1;
    
    if (newIndex >= totalImages) {
      newIndex = 0;
    }
    
    this.setData({
      currentSwiperIndex: newIndex
    });
  },

  /**
   * 加载商品详情
   */
  loadProductDetail: function() {
    const app = getApp();
    
    wx.showLoading({
      title: '加载中...'
    });
    
    // 检查云开发是否可用
    if (!wx.cloud || !app.globalData.cloudAvailable) {
      console.warn('云开发不可用，使用模拟数据');
      wx.hideLoading();
      // 使用图片工具函数处理所有图片路径
      const { handleImagePath } = require('../../utils/imageUtils');
      
      // 使用模拟数据 - 使用默认图片避免网络请求
        const mockProduct = {
          id: this.data.product.id,
          name: '商品名称',
          description: '商品描述信息',
          price: 99.99,
          originalPrice: 129.99,
          discount: 0.77,
          // 提供多张图片，符合电商平台标准
          images: [
            handleImagePath('/images/placehold.png', 'product'),
            handleImagePath('/images/placehold.png', 'product'),
            handleImagePath('/images/placehold.png', 'product'),
            handleImagePath('/images/placehold.png', 'product'),
            handleImagePath('/images/placehold.png', 'product')
          ],
          detailImages: [
            handleImagePath('/images/placehold.png', 'product'),
            handleImagePath('/images/placehold.png', 'product'),
            handleImagePath('/images/placehold.png', 'product')
          ],
          capacityOptions: ['标准版'],
          interfaceOptions: ['通用接口'],
          features: ['优质材料', '精工制作'],
          brand: '品牌名称',
          model: '型号',
          material: '材料',
          color: '颜色',
          packageInfo: '包装信息',
          rating: 4.8,
          reviewCount: 100,
          sales: 1000,
          stock: 999
        };
      
      this.setData({
        product: mockProduct,
        selectedCapacity: mockProduct.capacityOptions[0],
        selectedInterface: mockProduct.interfaceOptions[0],
        quantity: 1,
        stock: mockProduct.stock
      });
      
      wx.setNavigationBarTitle({
        title: mockProduct.name.length > 10 ? mockProduct.name.substring(0, 10) + '...' : mockProduct.name
      });
      return;
    }
    
    try {
      const db = wx.cloud.database();
      
      db.collection('products').doc(this.data.product.id).get().then(res => {
        console.log('商品详情：', res.data);
        
        const product = res.data;
        
        // 使用图片工具函数处理所有图片路径
        const { handleImagePath } = require('../../utils/imageUtils');
        
        // 处理商品主图
      if (product.images && Array.isArray(product.images)) {
        // 第一层过滤：直接处理每个图片URL
        product.images = product.images.map(img => {
          return handleImagePath(img, 'product');
        });
        
        // 第二层过滤：确保轮播图至少有5张图片
        const { getDefaultImage } = require('../../utils/imageUtils');
        const placeholderImage = getDefaultImage('product');
        while (product.images.length < 5) {
          product.images.push(placeholderImage);
        }
      } else {
        // 如果没有图片，添加5张默认图片
        const { getDefaultImage } = require('../../utils/imageUtils');
        const placeholderImage = getDefaultImage('product');
        product.images = [placeholderImage, placeholderImage, placeholderImage, placeholderImage, placeholderImage];
      }
      
      // 处理商品详情图
      if (product.detailImages && Array.isArray(product.detailImages)) {
        product.detailImages = product.detailImages.map(img => {
          return handleImagePath(img, 'product');
        });
      } else {
        product.detailImages = [];
      }
      
      // 第三层保障：最后再检查一次所有图片，确保没有漏网之鱼
      // 这是最后的防线，确保所有渲染的图片都是有效的
      const finalHandleImage = (img) => {
        // 直接检查是否为Steam URL，确保100%拦截
        if (typeof img === 'string' && /steamcommunity\.com|steampowered\.com|steamcdn\.akamaihd\.net|steamuserimages\.akamaihd\.net/i.test(img)) {
          console.log('最终检查：发现Steam URL，替换为默认图片:', img);
          return getDefaultImage('product');
        }
        // 再用常规验证确保其他无效URL也被拦截
        return handleImagePath(img, 'product');
      };
      
      // 重新处理所有图片，确保万无一失
      product.images = product.images.map(img => finalHandleImage(img));
      product.detailImages = product.detailImages.map(img => finalHandleImage(img));
        
        // 默认选择第一个规格
        const selectedCapacity = product.capacityOptions && product.capacityOptions.length > 0 
          ? (typeof product.capacityOptions[0] === 'string' ? product.capacityOptions[0] : product.capacityOptions[0].value) 
          : '';
        
        const selectedInterface = product.interfaceOptions && product.interfaceOptions.length > 0 
          ? product.interfaceOptions[0] 
          : '';
        
        this.setData({
          product: product,
          selectedCapacity: selectedCapacity,
          selectedInterface: selectedInterface,
          quantity: 1,
          stock: product.stock || 999
        });
        
        // 更新页面标题
        wx.setNavigationBarTitle({
          title: product.name.length > 10 ? product.name.substring(0, 10) + '...' : product.name
        });
        
        wx.hideLoading();
      }).catch(err => {
        wx.hideLoading();
        // 检查是否是数据库相关错误（集合不存在或文档不存在）
        if (err.errCode) {
          if (err.errCode === -502005) {
            console.log('商品集合不存在，使用模拟商品数据');
          } else if (err.errCode === -502007) {
            console.log('商品文档不存在，使用模拟商品数据');
          } else {
            console.error('加载商品详情失败：', err);
          }
        } else {
          // 处理其他类型的错误，比如网络错误或权限错误
          console.error('加载商品详情失败：', err);
        }
        // 使用模拟数据 - 包含无效图片路径用于测试占位图功能
        const mockProduct = {
          id: this.data.product.id,
          name: '商品名称',
          description: '商品描述信息',
          price: 99.99,
          originalPrice: 129.99,
          discount: 0.77,
          // 无效图片URL用于测试占位图功能，确保至少5张
          images: [
            handleImagePath('https://nonexistent-url.com/invalid-product.jpg', 'product'),
            handleImagePath('/images/placehold.png', 'product'),
            handleImagePath('/images/placehold.png', 'product'),
            handleImagePath('/images/placehold.png', 'product'),
            handleImagePath('/images/placehold.png', 'product')
          ],
          detailImages: [
            handleImagePath('https://nonexistent-url.com/invalid-detail.jpg', 'product')
          ],
          capacityOptions: ['标准版'],
          interfaceOptions: ['通用接口'],
          features: ['优质材料', '精工制作'],
          brand: '品牌名称',
          model: '型号',
          material: '材料',
          color: '颜色',
          packageInfo: '包装信息',
          rating: 4.8,
          reviewCount: 100,
          sales: 1000,
          stock: 999
        };
        
        this.setData({
          product: mockProduct,
          selectedCapacity: mockProduct.capacityOptions[0],
          selectedInterface: mockProduct.interfaceOptions[0],
          quantity: 1,
          stock: mockProduct.stock
        });
      });
    } catch (error) {
      wx.hideLoading();
      console.error('商品详情加载异常：', error);
    }
  },

  /**
   * 加载用户评价
   */
  loadReviews: function() {
    const app = getApp();
    
    // 检查云开发是否可用
    if (!wx.cloud || !app.globalData.cloudAvailable) {
      console.warn('云开发不可用，使用模拟评价数据');
      const { handleImagePath } = require('../../utils/imageUtils');
      this.setData({
        reviews: [
          {
            _id: '1',
            content: '商品质量很好，非常满意！强烈推荐！',
            createTime: new Date(),
            avatar: handleImagePath('/images/placehold.png', 'avatar'),
            userName: '张三',
            rating: 5,
            date: new Date().toLocaleDateString(),
            images: [handleImagePath('/images/placehold.png', 'review')]
          },
          {
            _id: '2', 
            content: '产品质量不错，使用体验很好，但包装有点简陋。',
            createTime: new Date(Date.now() - 86400000),
            avatar: handleImagePath('/images/placehold.png', 'avatar'),
            userName: '李四',
            rating: 4,
            date: new Date(Date.now() - 86400000).toLocaleDateString(),
            images: []
          },
          {
            _id: '3',
            content: '产品一般，功能够用，但做工有待提升。',
            createTime: new Date(Date.now() - 172800000),
            avatar: handleImagePath('/images/placehold.png', 'avatar'),
            userName: '王五',
            rating: 3,
            date: new Date(Date.now() - 172800000).toLocaleDateString(),
            images: []
          },
          {
            _id: '4',
            content: '产品质量一般，价格偏贵，不太推荐。',
            createTime: new Date(Date.now() - 259200000),
            avatar: handleImagePath('/images/placehold.png', 'avatar'),
            userName: '赵六',
            rating: 2,
            date: new Date(Date.now() - 259200000).toLocaleDateString(),
            images: []
          },
          {
            _id: '5',
            content: '产品质量很差，不建议购买，浪费钱。',
            createTime: new Date(Date.now() - 345600000),
            avatar: handleImagePath('/images/placehold.png', 'avatar'),
            userName: '孙七',
            rating: 1,
            date: new Date(Date.now() - 345600000).toLocaleDateString(),
            images: []
          },
          {
            _id: '6',
            content: '无评分评价，仅文字描述。',
            createTime: new Date(Date.now() - 432000000),
            avatar: handleImagePath('/images/placehold.png', 'avatar'),
            userName: '周八',
            rating: 0,
            date: new Date(Date.now() - 432000000).toLocaleDateString(),
            images: []
          }
        ]
      });
      return;
    }
    
    try {
      const db = wx.cloud.database();
      
      db.collection('reviews')
        .where({
          productId: this.data.product.id,
          isActive: true
        })
        .orderBy('createTime', 'desc')
        .limit(3)
        .get()
        .then(res => {
          console.log('用户评价：', res.data);
          
          // 处理评价中的头像路径
        const { handleImagePath } = require('../../utils/imageUtils');
        const safeReviews = res.data.map(review => {
          const safeReview = {
            ...review,
            // 将数据库字段映射为WXML期望的字段名
            avatar: handleImagePath(review.avatarUrl || review.avatar, 'avatar'),
            userName: review.nickName || review.userName || '匿名用户',
            date: review.createTime ? new Date(review.createTime).toLocaleDateString() : new Date().toLocaleDateString()
          };
          // 处理评价中的图片路径
          if (safeReview.images && Array.isArray(safeReview.images)) {
            safeReview.images = safeReview.images.map(img => {
              return handleImagePath(img, 'review');
            });
          } else {
            safeReview.images = [];
          }
          return safeReview;
        });
          
          this.setData({
            reviews: safeReviews
          });
        })
        .catch(err => {
          // 检查是否是集合不存在错误
          if (err.errCode && err.errCode === -502005) {
            console.log('评价集合不存在，使用模拟评价数据');
          } else {
            console.error('加载评价失败：', err);
          }
          // 使用模拟评价数据 - 使用本地占位图避免网络请求
          const { handleImagePath } = require('../../utils/imageUtils');
          this.setData({
            reviews: [{
              _id: '1',
              content: '商品质量很好，非常满意！',
              createTime: new Date(),
              // 使用本地占位图避免网络请求
              avatar: handleImagePath('/images/placehold.png', 'avatar'),
              userName: '用户123',
              rating: 5,
              date: new Date().toLocaleDateString(),
              // 使用本地占位图避免网络请求
              images: [handleImagePath('/images/placehold.png', 'review')]
            }]
          });
        });
    } catch (error) {
      console.error('评价加载异常：', error);
    }
  },

  /**
   * 选择容量
   */
  selectCapacity: function(e) {
    const value = e.currentTarget.dataset.value;
    const capacityOption = this.data.product.capacityOptions.find(item => 
      (typeof item === 'string' ? item : item.value) === value
    );
    
    let selectedCapacity = value;
    let priceAdjustment = 0;
    
    if (typeof capacityOption === 'object' && capacityOption.price) {
      priceAdjustment = parseFloat(capacityOption.price);
    }
    
    // 重新计算价格
    const basePrice = parseFloat(this.data.product.originalPrice || this.data.product.price);
    const newPrice = (basePrice + priceAdjustment).toFixed(2);
    
    this.setData({
      selectedCapacity: selectedCapacity,
      'product.price': newPrice
    });
  },

  /**
   * 选择接口
   */
  selectInterface: function(e) {
    const value = e.currentTarget.dataset.value;
    this.setData({
      selectedInterface: value
    });
  },

  /**
   * 增加数量
   */
  increaseQuantity: function() {
    const newQuantity = this.data.quantity + 1;
    if (newQuantity <= this.data.stock) {
      this.setData({
        quantity: newQuantity
      });
    } else {
      wx.showToast({
        title: '库存不足',
        icon: 'none'
      });
    }
  },

  /**
   * 减少数量
   */
  decreaseQuantity: function() {
    if (this.data.quantity > 1) {
      this.setData({
        quantity: this.data.quantity - 1
      });
    }
  },

  /**
   * 数量输入
   */
  onQuantityInput: function(e) {
    let quantity = parseInt(e.detail.value) || 1;
    
    if (quantity < 1) {
      quantity = 1;
    } else if (quantity > this.data.stock) {
      quantity = this.data.stock;
      wx.showToast({
        title: '库存不足',
        icon: 'none'
      });
    }
    
    this.setData({
      quantity: quantity
    });
  },

  /**
   * 预览商品图片
   */
  previewImage: function(e) {
    const urls = e.currentTarget.dataset.urls;
    const current = e.currentTarget.dataset.current;
    
    wx.previewImage({
      current: current,
      urls: urls
    });
  },

  /**
   * 预览评价图片
   */
  previewReviewImage: function(e) {
    const urls = e.currentTarget.dataset.urls;
    const current = e.currentTarget.dataset.current;
    
    wx.previewImage({
      current: current,
      urls: urls
    });
  },

  /**
   * 联系客服
   */
  contactService: function() {
    // 跳转到客服聊天页面
    wx.navigateTo({
      url: '/pages/chat/chat'
    }).catch(err => {
      console.error('跳转到客服聊天页面失败：', err);
      wx.showToast({
        title: '客服功能暂时不可用',
        icon: 'none'
      });
    });
  },

  /**
   * 跳转到购物车
   */
  goToCart: function() {
    wx.switchTab({
      url: '/pages/cart/cart'
    });
  },

  /**
   * 加入购物车
   */
  addToCart: function() {
    this.checkLogin().then(() => {
      this.doAddToCart();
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
   * 立即购买
   */
  buyNow: function() {
    this.checkLogin().then(() => {
      // 跳转到结算页，携带商品信息
      const { handleImagePath } = require('../../utils/imageUtils');
      const orderData = {
        products: [{
          productId: this.data.product.id,
          name: this.data.product.name,
          image: handleImagePath(this.data.product.images[0], 'product'),
          price: this.data.product.price,
          quantity: this.data.quantity,
          capacity: this.data.selectedCapacity,
          interface: this.data.selectedInterface
        }],
        totalAmount: (parseFloat(this.data.product.price) * this.data.quantity).toFixed(2)
      };
      
      wx.navigateTo({
        url: `/pages/checkout/checkout?data=${encodeURIComponent(JSON.stringify(orderData))}`
      });
    }).catch(() => {
      wx.showModal({
        title: '提示',
        content: '请先登录后再购买',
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
  doAddToCart: function() {
    const app = getApp();
    
    wx.showLoading({
      title: '添加中...'
    });
    
    // 检查云开发是否可用
    if (!wx.cloud || !app.globalData.cloudAvailable) {
      console.warn('云开发不可用，使用本地存储模拟购物车');
      this.addToLocalCart();
      return;
    }
    
    try {
        const db = wx.cloud.database();
        const { handleImagePath } = require('../../utils/imageUtils');
        const cartItem = {
          productId: this.data.product.id,
          name: this.data.product.name,
          image: handleImagePath(this.data.product.images[0], 'product'),
          price: this.data.product.price,
          capacity: this.data.selectedCapacity,
          interface: this.data.selectedInterface,
          quantity: this.data.quantity,
          selected: true,
          createTime: db.serverDate(),
          updateTime: db.serverDate()
        };
      
      // 检查购物车是否已存在相同规格的商品
      db.collection('cart').where({
        productId: this.data.product.id,
        capacity: this.data.selectedCapacity,
        interface: this.data.selectedInterface,
        userId: this.getUserId()
      }).get().then(res => {
        if (res.data.length > 0) {
          // 更新数量
          const existingItem = res.data[0];
          const newQuantity = existingItem.quantity + this.data.quantity;
          
          if (newQuantity > this.data.stock) {
            wx.hideLoading();
            wx.showToast({
              title: '库存不足',
              icon: 'none'
            });
            return;
          }
          
          return db.collection('cart').doc(existingItem._id).update({
            data: {
              quantity: newQuantity,
              updateTime: db.serverDate()
            }
          });
        } else {
          // 新增购物车项
          cartItem.userId = this.getUserId();
          return db.collection('cart').add({
            data: cartItem
          });
        }
      }).then(() => {
      wx.hideLoading();
      wx.showToast({
        title: '添加成功',
        icon: 'success'
      });
      
      // 更新购物车数量
      this.updateCartCount();
    }).catch(err => {
      wx.hideLoading();
      
      // 检查是否是集合不存在错误
      if (err.errCode && err.errCode === -502005) {
        console.log('购物车集合不存在，使用本地购物车');
        // 使用本地存储作为备选方案，不输出错误信息
        this.addToLocalCart();
      } else {
        // 其他错误才输出错误信息
        console.error('添加购物车失败：', err);
        wx.showToast({
          title: '添加失败，请稍后重试',
          icon: 'none'
        });
      }
    });
    } catch (error) {
      wx.hideLoading();
      console.error('添加购物车异常：', error);
      // 使用本地存储作为备选方案
      this.addToLocalCart();
    }
  },
  
  /**
   * 添加到本地购物车
   */
  addToLocalCart: function() {
    // 从本地存储获取购物车数据
    let cartItems = wx.getStorageSync('localCart') || [];
    
    // 检查是否已存在相同商品
    const existingItem = cartItems.find(item => 
      item.productId === this.data.product.id &&
      item.capacity === this.data.selectedCapacity &&
      item.interface === this.data.selectedInterface
    );
    
    if (existingItem) {
      // 已存在则增加数量
      existingItem.quantity += this.data.quantity;
      if (existingItem.quantity > this.data.stock) {
        existingItem.quantity = this.data.stock;
        wx.showToast({
          title: '库存不足，已添加最大数量',
          icon: 'none'
        });
        // 保存到本地存储
        wx.setStorageSync('localCart', cartItems);
        return;
      }
    } else {
      // 不存在则添加新项
      const { handleImagePath } = require('../../utils/imageUtils');
      cartItems.push({
        id: Date.now().toString(),
        productId: this.data.product.id,
        name: this.data.product.name,
        image: handleImagePath(this.data.product.images[0], 'product'),
        price: this.data.product.price,
        capacity: this.data.selectedCapacity,
        interface: this.data.selectedInterface,
        quantity: this.data.quantity,
        selected: true,
        createTime: new Date().toISOString()
      });
    }
    
    // 保存到本地存储
    wx.setStorageSync('localCart', cartItems);
    
    wx.showToast({
      title: '已加入购物车',
      icon: 'success'
    });
    
    // 更新本地购物车数量显示
    this.updateLocalCartCount();
  },
  
  /**
   * 更新本地购物车数量
   */
  updateLocalCartCount: function() {
    const localCart = wx.getStorageSync('localCart') || [];
    const totalCount = localCart.reduce((total, item) => total + item.quantity, 0);
    
    this.setData({
      cartCount: totalCount
    });
    
    // 更新底部导航购物车数量
    this.updateCartCount();
  },
  
  /**
   * 更新底部导航购物车数量
   */
  updateCartCount: function() {
    const localCart = wx.getStorageSync('localCart') || [];
    const totalCount = localCart.reduce((total, item) => total + item.quantity, 0);
    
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
   * 比较两个版本号的大小
   * @param {string} version1 版本号1
   * @param {string} version2 版本号2
   * @return {number} 1: version1 > version2; 0: version1 == version2; -1: version1 < version2
   */
  compareVersion: function(version1, version2) {
    const v1 = version1.split('.').map(Number);
    const v2 = version2.split('.').map(Number);
    
    for (let i = 0; i < Math.max(v1.length, v2.length); i++) {
      const num1 = v1[i] || 0;
      const num2 = v2[i] || 0;
      
      if (num1 > num2) return 1;
      if (num1 < num2) return -1;
    }
    
    return 0;
  },

  /**
   * 检查微信版本是否支持指定的分享类型
   * @param {string} shareType 分享类型: 'shareAppMessage' 或 'shareTimeline'
   * @return {boolean} 是否支持
   */
  checkShareSupport: function(shareType) {
    const systemInfo = wx.getSystemInfoSync();
    const wechatVersion = systemInfo.version;
    
    // 微信版本要求: shareAppMessage (基础分享) 支持所有版本
    // shareTimeline (朋友圈分享) 要求微信版本 >= 7.0.12
    if (shareType === 'shareTimeline') {
      return this.compareVersion(wechatVersion, '7.0.12') >= 0;
    }
    
    return true;
  },

  /**
   * 分享商品
   */
  shareProduct: function() {
    // 显示分享选择菜单
    wx.showActionSheet({
      itemList: ['分享给微信朋友', '分享到微信朋友圈'],
      success: (res) => {
        let shareType = '';
        let shareMenu = [];
        
        if (res.tapIndex === 0) {
          // 分享给微信朋友
          shareType = 'shareAppMessage';
          shareMenu = ['shareAppMessage'];
        } else if (res.tapIndex === 1) {
          // 分享到微信朋友圈
          shareType = 'shareTimeline';
          shareMenu = ['shareTimeline'];
        }
        
        // 检查微信版本是否支持当前分享类型
        if (!this.checkShareSupport(shareType)) {
          wx.showModal({
            title: '分享失败',
            content: `当前微信版本不支持${shareType === 'shareTimeline' ? '朋友圈' : '朋友'}分享功能，请升级微信至7.0.12或以上版本后重试。`,
            confirmText: '知道了',
            showCancel: false
          });
          return;
        }
        
        // 检查分享数据是否已加载完成
        if (!this.data.product || !this.data.product.id || !this.data.product.name) {
          wx.showModal({
            title: '分享失败',
            content: '商品数据正在加载中，请稍候重试。',
            confirmText: '知道了',
            showCancel: false
          });
          return;
        }
        
        // 检查当前环境是否支持showShareMenu API
        if (typeof wx.showShareMenu === 'function') {
          // 显示分享菜单
          wx.showShareMenu({
            withShareTicket: true,
            menus: shareMenu,
            success: () => {
              console.log('显示分享菜单成功', shareType);
              // 分享菜单显示成功，等待用户触发分享
            },
            fail: (err) => {
              console.error('显示分享菜单失败', err);
              let errorMsg = '分享功能暂不可用';
              
              // 根据错误码和错误信息提供更准确的提示
              if (err.errCode) {
                switch (err.errCode) {
                  case 110001:
                    errorMsg = '分享权限不足，请检查微信设置。';
                    break;
                  case 110002:
                    errorMsg = '当前环境不支持分享功能。';
                    break;
                  case 110003:
                    errorMsg = '分享功能已被禁用，请稍后重试。';
                    break;
                  case -1:
                    errorMsg = '分享失败，请稍后重试。';
                    break;
                  default:
                    errorMsg = `分享失败，错误码：${err.errCode}`;
                }
              } else if (err.errMsg) {
                if (err.errMsg.includes('permission')) {
                  errorMsg = '分享权限不足，请检查微信设置。';
                } else if (err.errMsg.includes('network')) {
                  errorMsg = '网络连接失败，请检查网络后重试。';
                } else if (err.errMsg.includes('SDK暂不支持此API')) {
                  errorMsg = '当前环境不支持分享菜单功能，请使用右上角分享。';
                }
              }
              
              wx.showModal({
                title: '分享提示',
                content: errorMsg,
                confirmText: '知道了',
                showCancel: false
              });
            }
          });
        } else {
          // 当前环境不支持showShareMenu API，提示用户使用右上角分享
          wx.showModal({
            title: '分享提示',
            content: '当前环境不支持分享菜单功能，请使用页面右上角的分享按钮进行分享。',
            confirmText: '知道了',
            showCancel: false
          });
        }
      },
      fail: (err) => {
        console.error('显示分享选择菜单失败', err);
        // 用户取消选择，不显示提示
        if (!err.errMsg || !err.errMsg.includes('cancel')) {
          wx.showModal({
            title: '分享失败',
            content: '无法显示分享选项，请稍后重试。',
            confirmText: '知道了',
            showCancel: false
          });
        }
      }
    });
  },

  /**
   * 用户点击右上角分享给朋友
   */
  onShareAppMessage: function() {
    // 验证分享图片URL的有效性
    const { isValidImageUrl, getDefaultImage } = require('../../utils/imageUtils');
    let shareImageUrl = this.data.product.images[0] || '';
    if (!isValidImageUrl(shareImageUrl)) {
      shareImageUrl = getDefaultImage('product');
    }
    
    // 确保分享标题不为空
    const shareTitle = this.data.product.name || '商品分享';
    
    return {
      title: shareTitle,
      path: `/pages/productDetail/productDetail?id=${this.data.product.id}`,
      imageUrl: shareImageUrl,
      success: (res) => {
        console.log('分享给朋友成功', res);
        // 分享成功提示，使用showToast提供反馈
        wx.showToast({
          title: '分享成功',
          icon: 'success',
          duration: 1500
        });
      },
      fail: (err) => {
        console.error('分享给朋友失败', err);
        // 分享失败不显示提示，避免打扰用户
      }
    };
  },
  
  /**
   * 用户点击右上角分享到朋友圈
   */
  onShareTimeline: function() {
    // 验证分享图片URL的有效性
    const { isValidImageUrl, getDefaultImage } = require('../../utils/imageUtils');
    let shareImageUrl = this.data.product.images[0] || '';
    if (!isValidImageUrl(shareImageUrl)) {
      shareImageUrl = getDefaultImage('product');
    }
    
    // 确保分享标题不为空
    const shareTitle = this.data.product.name || '商品分享';
    
    return {
      title: shareTitle,
      query: `id=${this.data.product.id}`,
      imageUrl: shareImageUrl,
      success: (res) => {
        console.log('分享到朋友圈成功', res);
        // 分享成功提示，使用showToast提供反馈
        wx.showToast({
          title: '分享成功',
          icon: 'success',
          duration: 1500
        });
      },
      fail: (err) => {
        console.error('分享到朋友圈失败', err);
        // 分享失败不显示提示，避免打扰用户
      }
    };
  },

  /**
   * 更新购物车数量
   */
  updateCartCount: function() {
    const app = getApp();
    
    // 检查云开发是否可用
    if (!wx.cloud || !app.globalData.cloudAvailable) {
      const localCart = wx.getStorageSync('localCart') || [];
      const totalCount = localCart.reduce((total, item) => total + item.quantity, 0);
      
      this.setData({
        cartCount: totalCount
      });
      
      // 更新底部导航购物车数量
      this.setTabBarCartCount(totalCount);
      return;
    }
    
    try {
      const db = wx.cloud.database();
      
      db.collection('cart').where({
        userId: this.getUserId()
      }).count().then(res => {
        this.setData({
          cartCount: res.total
        });
        
        // 更新底部导航购物车数量
        this.setTabBarCartCount(res.total);
      }).catch(err => {
        // 检查是否是集合不存在错误
        if (err.errCode && err.errCode === -502005) {
          console.log('购物车集合不存在，使用本地购物车数量');
        } else {
          console.error('获取购物车数量失败：', err);
        }
        // 尝试使用本地购物车数量作为备选
        const localCart = wx.getStorageSync('localCart') || [];
        const totalCount = localCart.reduce((total, item) => total + item.quantity, 0);
        
        this.setData({
          cartCount: totalCount
        });
        
        // 更新底部导航购物车数量
        this.setTabBarCartCount(totalCount);
      });
    } catch (error) {
      console.error('更新购物车数量异常：', error);
      const localCart = wx.getStorageSync('localCart') || [];
      const totalCount = localCart.reduce((total, item) => total + item.quantity, 0);
      
      this.setData({
        cartCount: totalCount
      });
      
      // 更新底部导航购物车数量
      this.setTabBarCartCount(totalCount);
    }
  },
  
  /**
   * 设置底部导航购物车数量
   */
  setTabBarCartCount: function(count) {
    // 商品详情页不是TabBar页面，不调用setTabBarBadge，避免错误
    console.log('商品详情页不设置TabBarBadge，避免非TabBar页面调用错误');
    return;
  },
  
  /**
   * 清理无效的购物车数据
   */
  cleanInvalidCartData: function() {
    console.log('=== 清理无效购物车数据开始 ===');
    
    const localCart = wx.getStorageSync('localCart') || [];
    
    // 过滤出有效的购物车数据
    const validCart = localCart.filter(item => {
      return item && 
             typeof item === 'object' && 
             typeof item.id === 'string' && 
             typeof item.productId === 'string' && 
             typeof item.name === 'string' && 
             typeof item.quantity === 'number' && 
             item.quantity > 0;
    });
    
    console.log(`清理前商品数量：${localCart.length}`);
    console.log(`清理后商品数量：${validCart.length}`);
    
    // 保存清理后的数据
    wx.setStorageSync('localCart', validCart);
    
    // 计算清理后的总数量
    const totalQuantity = validCart.reduce((total, item) => total + item.quantity, 0);
    console.log(`清理后总数量：${totalQuantity}`);
    
    console.log('=== 清理无效购物车数据结束 ===');
    
    return totalQuantity;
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
   * 页面滚动事件
   */
  onScroll: function(e) {
    // 可以在这里处理滚动相关的逻辑，比如显示/隐藏顶部导航栏
  },

  /**
   * 跳转到评价列表
   */
  goToReviews: function() {
    wx.navigateTo({
      url: `/pages/reviews/reviews?productId=${this.data.product.id}`
    });
  },

  /**
   * 返回订单支付页
   */
  backToPayPage: function() {
    wx.navigateBack({
      delta: 1 // 返回上一页
    });
  }
});