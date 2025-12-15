// orders.js - 订单列表页逻辑
const { safeNavigateTo, safeSwitchTab } = require('../../utils/routerUtils');
Page({
  data: {
    // 当前选中的标签
    currentTab: 'all',
    
    // 订单列表
    orders: [],
    
    // 状态统计
    statusCounts: {
      all: 0,
      pending: 0,
      paid: 0,
      shipped: 0,
      completed: 0
    },
    
    // 取消订单相关
    showCancelModal: false,
    cancelOrderId: null,
    cancelReasons: [
      '不想要了',
      '买错了',
      '信息填写错误',
      '其他原因'
    ],
    selectedReason: '',
    customReason: '',
    
    // 分页相关
    page: 1,
    pageSize: 10,
    hasMore: true,
    loading: false
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: function (options) {
    console.log('订单列表页加载', options);
    
    // 获取传入的标签参数
    if (options.tab) {
      this.setData({
        currentTab: options.tab
      });
    }
    
    // 云开发环境已在app.js中初始化
    
    // 加载订单数据
    this.loadOrders();
    
    // 加载状态统计
    this.loadStatusCounts();
  },

  /**
   * 页面显示时刷新数据
   */
  onShow: function () {
    // 从其他页面返回时刷新数据
    this.loadOrders();
    this.loadStatusCounts();
  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh: function () {
    this.setData({
      orders: [],
      page: 1,
      hasMore: true
    });
    
    this.loadOrders().then(() => {
      this.loadStatusCounts();
      wx.stopPullDownRefresh();
    });
  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom: function () {
    if (this.data.hasMore && !this.data.loading) {
      this.loadOrders();
    }
  },

  /**
   * 切换标签
   */
  switchTab: function(e) {
    const tab = e.currentTarget.dataset.tab;
    if (tab === this.data.currentTab) return;
    
    this.setData({
      currentTab: tab,
      orders: [],
      page: 1,
      hasMore: true
    });
    
    this.loadOrders();
  },

  /**
   * 加载订单列表
   */
  loadOrders: function() {
    if (this.data.loading) return Promise.resolve();
    
    this.setData({ loading: true });
    
    // 直接使用模拟数据，避免数据库调用和错误日志
    // 数据库集合不存在时，优先使用模拟数据
    this.loadMockOrders();
    
    return Promise.resolve();
  },

  /**
   * 加载模拟订单数据
   */
  loadMockOrders: function() {
    const now = new Date().getTime();
    // 创建不同状态的模拟订单，包含所有状态：pending、paid、shipped、completed、cancelled
    const mockOrders = [
      {
        _id: 'mock_1',
        orderNo: 'ORD20241207123456',
        status: 'pending',
        actualAmount: 299.00,
        createTime: now,
        products: [
          {
            productId: 'p001',
            name: '高速U盘',
            image: '/images/placehold.png',
            price: 299.00,
            quantity: 1,
            capacity: '128GB',
            interface: 'USB 3.0'
          }
        ]
      },
      {
        _id: 'mock_2',
        orderNo: 'ORD20241206112233',
        status: 'paid',
        actualAmount: 1899.00,
        createTime: now - 86400000, // 一天前
        products: [
          {
            productId: 'p002',
            name: 'AirPods Pro 2代',
            image: '/images/placehold.png',
            price: 1899.00,
            quantity: 1,
            color: '白色',
            version: '国行'
          }
        ]
      },
      {
        _id: 'mock_3',
        orderNo: 'ORD20241205098765',
        status: 'shipped',
        actualAmount: 4799.00,
        createTime: now - 172800000, // 两天前
        products: [
          {
            productId: 'p003',
            name: 'iPad Air 5',
            image: '/images/placehold.png',
            price: 4799.00,
            quantity: 1,
            color: '深空灰',
            storage: '256GB'
          }
        ]
      },
      {
        _id: 'mock_4',
        orderNo: 'ORD20241204054321',
        status: 'completed',
        actualAmount: 7999.00,
        createTime: now - 259200000, // 三天前
        products: [
          {
            productId: 'p004',
            name: 'MacBook Air M2',
            image: '/images/placehold.png',
            price: 7999.00,
            quantity: 1,
            color: '星光色',
            config: '8G+256G'
          }
        ]
      },
      {
        _id: 'mock_5',
        orderNo: 'ORD20241203098765',
        status: 'cancelled',
        actualAmount: 1299.00,
        createTime: now - 345600000, // 四天前
        products: [
          {
            productId: 'p005',
            name: 'Apple Watch Series 9',
            image: '/images/placehold.png',
            price: 1299.00,
            quantity: 1,
            color: '深空黑',
            size: '45mm'
          }
        ]
      }
    ];
    
    // 从本地存储中恢复订单的buttonStatus
    const ordersWithButtonStatus = mockOrders.map(order => {
      const buttonStatus = wx.getStorageSync(`order_${order._id}_buttonStatus`);
      return {
        ...order,
        buttonStatus: buttonStatus || ''
      };
    });
    
    // 根据当前标签筛选模拟订单
    const filteredOrders = this.data.currentTab === 'all' 
      ? ordersWithButtonStatus 
      : ordersWithButtonStatus.filter(order => order.status === this.data.currentTab);
    
    this.setData({
      orders: filteredOrders,
      hasMore: false,
      loading: false
    });
  },

  /**
   * 加载状态统计
   */
  loadStatusCounts: function() {
    const app = getApp();
    
    // 检查云开发是否可用
    if (!wx.cloud || !app.globalData.cloudAvailable) {
      // 使用与模拟数据一致的默认统计值
      this.setData({
        statusCounts: {
          all: 5,
          pending: 1,
          paid: 1,
          shipped: 1,
          completed: 1,
          cancelled: 1
        }
      });
      return;
    }
    
    // 直接使用模拟数据，避免不必要的数据库调用和错误日志
    // 数据库集合不存在时，使用模拟数据作为备用方案
    this.setData({
      statusCounts: {
        all: 5,
        pending: 1,
        paid: 1,
        shipped: 1,
        completed: 1,
        cancelled: 1
      }
    });
  },

  /**
   * 获取订单数量
   */
  getOrderCount: function(db, status) {
    return new Promise((resolve) => {
      let query = db.collection('orders');
      
      if (status !== 'all') {
        query = query.where({
          status: status
        });
      }
      
      query.count().then(res => {
        resolve(res.total);
      }).catch(err => {
        console.error(`获取${status}订单数量失败：`, err);
        
        // 数据库集合不存在时，返回模拟数据的对应状态数量
        const mockCounts = {
          all: 5,
          pending: 1,
          paid: 1,
          shipped: 1,
          completed: 1
        };
        
        resolve(mockCounts[status] || 0);
      });
    });
  },

  /**
   * 获取状态文本
   */
  getStatusText: function(status) {
    const statusMap = {
      'pending': '待支付',
      'paid': '待发货',
      'shipped': '待收货',
      'completed': '已完成',
      'cancelled': '已取消'
    };
    
    return statusMap[status] || '未知状态';
  },

  /**
   * 格式化时间
   */
  formatTime: function(timestamp) {
    if (!timestamp) return '';
    
    const date = new Date(timestamp);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    
    return `${year}-${month}-${day} ${hours}:${minutes}`;
  },

  /**
   * 获取空状态文本
   */
  getEmptyText: function() {
    const textMap = {
      'all': '暂无订单',
      'pending': '暂无待支付订单',
      'paid': '暂无待发货订单',
      'shipped': '暂无待收货订单',
      'completed': '暂无已完成订单'
    };
    
    return textMap[this.data.currentTab] || '暂无订单';
  },

  /**
   * 获取空状态按钮文本
   */
  getEmptyButtonText: function() {
    return this.data.currentTab === 'all' ? '去逛逛' : '查看其他订单';
  },

  /**
   * 跳转到订单详情
   */
  goToDetail: function(e) {
    const orderId = e.currentTarget.dataset.id;
    
    // 订单详情页面不存在，显示提示
    wx.showToast({
      title: '订单详情功能暂未开放',
      icon: 'none',
      duration: 2000
    });
  },

  /**
   * 格式化订单数据
   */
  formatOrderData: function(order) {
    if (!order.paymentTime) {
      order.paymentTime = null;
    }
    
    return order;
  },

  /**
   * 取消订单
   */
  cancelOrder: function(e) {
    const orderId = e.currentTarget.dataset.id;
    this.setData({
      showCancelModal: true,
      cancelOrderId: orderId,
      selectedReason: '',
      customReason: ''
    });
  },

  /**
   * 隐藏取消订单弹窗
   */
  hideCancelModal: function() {
    this.setData({
      showCancelModal: false,
      cancelOrderId: null,
      selectedReason: '',
      customReason: ''
    });
  },

  /**
   * 选择取消原因
   */
  selectReason: function(e) {
    const reason = e.currentTarget.dataset.reason;
    this.setData({
      selectedReason: reason
    });
  },

  /**
   * 自定义原因输入
   */
  onCustomReasonInput: function(e) {
    this.setData({
      customReason: e.detail.value
    });
  },

  /**
   * 确认取消订单
   */
  confirmCancel: function() {
    if (!this.data.selectedReason && !this.data.customReason) {
      wx.showToast({
        title: '请选择取消原因',
        icon: 'none'
      });
      return;
    }
    
    const reason = this.data.customReason || this.data.selectedReason;
    
    wx.showLoading({
      title: '取消中...'
    });
    
    try {
      // 模拟取消订单成功，避免依赖云函数
      setTimeout(() => {
        wx.hideLoading();
        
        // 显示取消成功提示
        wx.showToast({
          title: '订单已取消',
          icon: 'success'
        });
        
        // 关闭弹窗
        this.hideCancelModal();
        
        // 刷新订单列表
        this.loadOrders();
        this.loadStatusCounts();
      }, 1000);
    } catch (error) {
      wx.hideLoading();
      console.error('取消订单失败：', error);
      wx.showToast({
        title: '取消失败，请稍后重试',
        icon: 'none'
      });
    }
  },

  /**
   * 支付订单
   */
  payOrder: function(e) {
    console.log('点击立即支付按钮');
    
    const orderId = e.currentTarget.dataset.id;
    console.log('支付订单ID:', orderId);
    
    // 显示加载状态
    wx.showLoading({
      title: '准备支付...',
      mask: true
    });
    
    // 找到对应的订单数据
    const order = this.data.orders.find(item => item._id === orderId);
    
    if (order) {
      console.log('找到订单数据:', order);
      
      // 方案1：使用全局数据传递订单信息（推荐）
      try {
        const app = getApp();
        app.globalData.currentOrder = {
          orderId: orderId,
          orderData: order
        };
        console.log('订单数据已存入全局变量');
        
        // 简化URL，只传递必要的参数
        safeNavigateTo(`/pages/checkout/checkout?orderId=${orderId}&fromOrder=true`)
          .then(() => {
            console.log('成功跳转到结算页面');
            wx.hideLoading();
          })
          .catch((error) => {
            console.error('跳转结算页面失败:', error);
            wx.hideLoading();
            wx.showToast({
              title: '页面跳转失败',
              icon: 'none',
              duration: 2000
            });
          });
        
      } catch (error) {
        console.error('设置全局数据失败：', error);
        this.handlePaymentError('数据准备失败', error);
      }
      
      // 方案2：URL传递（作为备用方案）
      // try {
      //   const orderDataStr = encodeURIComponent(JSON.stringify(order));
      //   console.log('准备跳转URL长度:', orderDataStr.length);
      //   
      //   if (orderDataStr.length > 2000) {
      //     console.warn('订单数据过长，可能导致跳转失败');
      //     throw new Error('订单数据过长');
      //   }
      //   
      //   wx.navigateTo({
      //     url: `/pages/checkout/checkout?orderId=${orderId}&data=${orderDataStr}`
      //   }).catch((error) => {
      //     console.error('跳转结算页面失败:', error);
      //     throw error;
      //   });
      //   
      // } catch (error) {
      //   console.error('解析订单数据失败：', error);
      //   this.handlePaymentError('数据解析失败', error);
      // }
      
    } else {
      console.error('未找到对应的订单数据，orderId:', orderId);
      wx.hideLoading();
      wx.showToast({
        title: '未找到订单数据',
        icon: 'none',
        duration: 2000
      });
    }
  },

  /**
   * 统一处理支付错误
   */
  handlePaymentError: function(message, error) {
    console.error('支付错误:', message, error);
    
    wx.hideLoading();
    
    // 根据错误类型显示不同的提示
    let errorMessage = '支付失败，请重试';
    
    if (message.includes('数据')) {
      errorMessage = '订单数据错误，请重试';
    } else if (message.includes('网络')) {
      errorMessage = '网络连接异常，请检查网络';
    } else if (message.includes('页面')) {
      errorMessage = '页面跳转失败，请重试';
    }
    
    wx.showModal({
      title: '支付失败',
      content: `${errorMessage}\n\n错误详情：${error.message || error}`,
      showCancel: false,
      confirmText: '知道了',
      success: () => {
        console.log('用户确认错误提示');
      }
    });
  },

  /**
   * 查看物流
   */
  viewLogistics: function(e) {
    // 物流页面不存在，显示提示
    wx.showToast({
      title: '物流查询功能暂未开放',
      icon: 'none',
      duration: 2000
    });
  },

  /**
   * 确认收货
   */
  confirmReceive: function(e) {
    const orderId = e.currentTarget.dataset.id;
    
    wx.showModal({
      title: '确认收货',
      content: '确认已收到商品吗？',
      success: (res) => {
        if (res.confirm) {
          this.doConfirmReceive(orderId);
        }
      }
    });
  },

  /**
   * 执行确认收货
   */
  doConfirmReceive: function(orderId) {
    wx.showLoading({
      title: '处理中...'
    });
    
    try {
      // 模拟确认收货成功，避免依赖云函数
      setTimeout(() => {
        wx.hideLoading();
        
        wx.showToast({
          title: '确认收货成功',
          icon: 'success'
        });
        
        // 更新订单的buttonStatus为'toReview'
        const orders = this.data.orders;
        const updatedOrders = orders.map(order => {
          if (order._id === orderId) {
            return {
              ...order,
              buttonStatus: 'toReview' // 添加临时状态，表示可以去评价
            };
          }
          return order;
        });
        
        this.setData({
          orders: updatedOrders
        });
        
        // 保存到本地存储，确保状态持久化
        wx.setStorageSync(`order_${orderId}_buttonStatus`, 'toReview');
        
      }, 1000);
    } catch (error) {
      wx.hideLoading();
      console.error('确认收货失败：', error);
      wx.showToast({
        title: '确认收货失败，请稍后重试',
        icon: 'none'
      });
    }
  },
  
  /**
   * 跳转到评价页面
   */
  goToReview: function(e) {
    const orderId = e.currentTarget.dataset.id;
    const order = e.currentTarget.dataset.order;
    
    try {
      // 验证订单状态有效性
      if (order && (order.status === 'shipped' || order.status === 'completed') || order.buttonStatus === 'toReview') {
        // 跳转到评价页面
        safeNavigateTo(`/pages/reviews/writeReview?orderId=${orderId}&edit=false`);
      } else {
        wx.showToast({
          title: '订单状态异常，无法评价',
          icon: 'none'
        });
        // 刷新订单数据
        this.loadOrders();
      }
    } catch (error) {
      console.error('跳转评价页面失败：', error);
      wx.showToast({
        title: '跳转失败，请稍后重试',
        icon: 'none'
      });
    }
  },

  /**
   * 评价订单
   */
  reviewOrder: function(e) {
    const orderId = e.currentTarget.dataset.id;
    safeNavigateTo(`/pages/reviews/writeReview?orderId=${orderId}`);
  },

  /**
   * 删除订单
   */
  deleteOrder: function(e) {
    const orderId = e.currentTarget.dataset.id;
    
    wx.showModal({
      title: '删除订单',
      content: '确定要删除该订单吗？删除后无法恢复',
      success: (res) => {
        if (res.confirm) {
          this.doDeleteOrder(orderId);
        }
      }
    });
  },

  /**
   * 执行删除订单
   */
  doDeleteOrder: function(orderId) {
    wx.showLoading({
      title: '删除中...'
    });
    
    try {
      // 模拟删除订单成功，避免依赖云函数
      setTimeout(() => {
        wx.hideLoading();
        wx.showToast({
          title: '删除成功',
          icon: 'success'
        });
        
        // 刷新订单列表
        this.loadOrders();
        this.loadStatusCounts();
      }, 1000);
    } catch (error) {
      wx.hideLoading();
      console.error('删除订单失败：', error);
      wx.showToast({
        title: '删除失败，请稍后重试',
        icon: 'none'
      });
    }
  },

  /**
   * 联系客服
   */
  contactService: function() {
    console.log('联系客服按钮被点击');
    
    // 显示加载状态，提升用户体验
    wx.showLoading({
      title: '正在跳转...',
      mask: true
    });
    
    // 跳转到客服聊天页面，传递上下文信息
    const url = `/pages/chat/chat?source=orders&sourceType=contact_service&timestamp=${Date.now()}`;
    
    // 使用safeNavigateTo处理页面跳转，利用其防抖和重试机制
    safeNavigateTo(url)
      .then((res) => {
        console.log('成功跳转到客服聊天页面:', res);
        wx.hideLoading();
      })
      .catch((err) => {
        console.error('跳转到客服聊天页面失败：', err);
        wx.hideLoading();
        
        let errorMsg = '客服功能暂时不可用';
        if (err.errMsg.includes('page is not found')) {
          errorMsg = '客服页面不存在';
        } else if (err.errMsg.includes('can not navigateTo a tabbar page')) {
          errorMsg = '无法跳转到tabbar页面';
        }
        
        wx.showToast({
          title: errorMsg,
          icon: 'none'
        });
      });
  },

  /**
   * 去逛逛
   */
  goShopping: function() {
    safeSwitchTab('/pages/index/index');
  },

  /**
   * 阻止事件冒泡
   */
  stopPropagation: function() {
    // 阻止事件冒泡
  },

  /**
   * 跳转到商品详情页 - 增强版
   */
  goToProductDetail: function(e) {
    // 获取商品数据
    const productId = e.currentTarget.dataset.productId;
    const orderId = e.currentTarget.dataset.orderId;
    const productInfo = e.currentTarget.dataset.productInfo;
    
    if (!productId) {
      wx.showToast({
        title: '商品信息错误',
        icon: 'error',
        duration: 2000
      });
      return;
    }
    
    // 记录用户行为（可选）
    this.logProductClick(productId, orderId, productInfo);
    
    // 显示加载状态
    wx.showLoading({
      title: '加载中...',
      mask: true
    });
    
    try {
      // 构建完整的商品详情页URL，包含更多参数
      const detailUrl = `/pages/productDetail/productDetail?id=${productId}&source=order&orderId=${orderId}`;
      
      // 实现页面跳转功能，确保参数传递正确，使用safeNavigateTo处理webview丢失问题
      safeNavigateTo(detailUrl, {
        success: () => {
          console.log('跳转到商品详情页成功，商品ID:', productId);
          
          // 触发震动反馈（移动端）
          if (wx.vibrateShort) {
            wx.vibrateShort({
              type: 'light'
            });
          }
          wx.hideLoading();
        },
        fail: (error) => {
          console.error('跳转到商品详情页失败:', error);
          wx.hideLoading();
          
          let errorMsg = '跳转失败，请重试';
          if (error.errMsg.includes('navigateTo:fail can not navigateTo a tabbar page')) {
            errorMsg = '无法跳转到tabbar页面';
          } else if (error.errMsg.includes('navigateTo:fail page "' + detailUrl + '" is not found')) {
            errorMsg = '商品详情页不存在';
          }
          
          wx.showToast({
            title: errorMsg,
            icon: 'none',
            duration: 2000
          });
        }
      });
    } catch (error) {
      console.error('跳转到商品详情页发生异常:', error);
      wx.hideLoading();
      wx.showToast({
        title: '操作异常，请重试',
        icon: 'none',
        duration: 2000
      });
    }
  },

  /**
   * 获取用户ID
   */
  getUserId: function() {
    const userInfo = wx.getStorageSync('userInfo');
    return userInfo ? userInfo.openId : 'anonymous';
  },

  /**
   * 添加点击视觉反馈
   */
  addClickFeedback: function(element) {
    try {
      // 在小程序中使用setData来控制样式
      const dataset = element.dataset;
      const orders = this.data.orders;
      
      // 更新对应商品的点击状态
      const updatedOrders = orders.map(order => {
        const updatedProducts = order.products.map(product => {
          if (product.productId === dataset.productId) {
            return {
              ...product,
              clicked: true
            };
          }
          return product;
        });
        return {
          ...order,
          products: updatedProducts
        };
      });
      
      this.setData({
        orders: updatedOrders
      });
      
      // 重置点击状态 - 缩短时间，确保在跳转前完成
      setTimeout(() => {
        const resetOrders = this.data.orders.map(order => {
          const resetProducts = order.products.map(product => {
            if (product.productId === dataset.productId) {
              return {
                ...product,
                clicked: false
              };
            }
            return product;
          });
          return {
            ...order,
            products: resetProducts
          };
        });
        
        this.setData({
          orders: resetOrders
        });
      }, 150);
      
    } catch (error) {
      console.error('添加点击反馈失败:', error);
    }
  },

  /**
   * 记录商品点击行为
   */
  logProductClick: function(productId, orderId, productInfo) {
    try {
      // 记录用户行为数据，用于后续分析
      const clickData = {
        productId: productId,
        orderId: orderId,
        productName: productInfo.name || '',
        productPrice: productInfo.price || '',
        clickTime: new Date().toISOString(),
        source: 'order_page'
      };
      
      console.log('商品点击记录:', clickData);
      
    } catch (error) {
      console.error('记录商品点击失败:', error);
    }
  }
});