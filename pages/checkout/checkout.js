// checkout.js - 结算页面逻辑
const { handleImagePath, handleImagesInArray } = require('../../utils/imageUtils');
const { safeNavigateTo, safeNavigateBack } = require('../../utils/routerUtils');

Page({
  data: {
    // 订单数据
    orderData: {
      products: [],
      totalAmount: '0.00'
    },
    
    // 收货地址
    address: null,
    
    // 支付方式
    paymentMethod: 'wechat', // 默认选择微信支付
    
    // 运费
    shippingFee: 0,
    
    // 优惠金额
    discountAmount: 0,
    
    // 实付金额
    actualAmount: '0.00',
    
    // 预计送达时间
    estimatedDelivery: '',
    
    // 订单备注
    remark: '',
    
    // 协议同意状态
    agreed: false,
    showAgreementModal: false,
    agreementType: '', // purchase, privacy
    
    // 提交状态
    canSubmit: false,
    submitting: false,
    
    // 加载状态
    loading: true,
    showSkeleton: true,
    
    // 空状态
    isEmpty: false
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: function (options) {
    console.log('结算页面加载', options);
    
    // 显示骨架屏
    this.setData({
      showSkeleton: true,
      loading: true
    });
    
    // 模拟数据加载延迟，用于展示骨架屏效果
    setTimeout(() => {
      // 获取订单数据
      if (options.fromOrder === 'true' && options.orderId) {
        // 从订单页面跳转过来，从全局数据获取
        this.loadOrderFromGlobalData(options.orderId);
      } else if (options.data) {
        // 从URL参数获取订单数据（备用方案）
        this.loadOrderFromUrlData(options.data);
      } else {
        // 没有订单数据，显示空状态
        this.setData({
          isEmpty: true,
          loading: false,
          showSkeleton: false
        });
      }
    }, 800);
  },

  /**
   * 从全局数据加载订单
   */
  loadOrderFromGlobalData: function(orderId) {
    try {
      console.log('从全局数据加载订单:', orderId);
      
      const app = getApp();
      const globalOrder = app.globalData.currentOrder;
      
      if (globalOrder && globalOrder.orderId === orderId) {
        let orderData = globalOrder.orderData;
        
        // 处理商品图片，确保使用有效的图片URL
        orderData.products = handleImagesInArray(orderData.products, 'image', 'product');
        
        // 适配订单数据格式
        let formattedOrderData = {};
        
        if (orderData.products && orderData.actualAmount) {
          // 从订单列表传递的订单数据格式
          // 计算商品总价
          const totalAmount = orderData.products.reduce((sum, product) => {
            return sum + (parseFloat(product.price || 0) * parseInt(product.quantity || 1));
          }, 0);
          
          formattedOrderData = {
            products: orderData.products,
            totalAmount: totalAmount.toFixed(2),
            actualAmount: orderData.actualAmount,
            orderNo: orderData.orderNo,
            createTime: orderData.createTime
          };
        } else {
          throw new Error('无效的订单数据格式');
        }
        
        console.log('订单数据处理完成:', formattedOrderData);
        
        this.setData({
          orderData: formattedOrderData,
          isEmpty: formattedOrderData.products.length === 0,
          loading: false,
          showSkeleton: false
        });
        
        // 清理全局数据
        app.globalData.currentOrder = null;
        
      } else {
        throw new Error('全局数据中未找到订单信息');
      }
      
    } catch (error) {
      console.error('从全局数据加载订单失败:', error);
      this.handleLoadError('订单数据加载失败');
    }
  },

  /**
   * 从URL参数加载订单数据
   */
  loadOrderFromUrlData: function(data) {
    try {
      console.log('从URL参数加载订单数据');
      
      const orderData = JSON.parse(decodeURIComponent(data));
      
      // 处理商品图片，确保使用有效的图片URL
      orderData.products = handleImagesInArray(orderData.products, 'image', 'product');
      
      // 适配不同的订单数据格式
      let formattedOrderData = {};
      
      if (orderData.products && orderData.actualAmount) {
        // 从订单列表传递的订单数据格式
        // 计算商品总价
        const totalAmount = orderData.products.reduce((sum, product) => {
          return sum + (parseFloat(product.price || 0) * parseInt(product.quantity || 1));
        }, 0);
        
        formattedOrderData = {
          products: orderData.products,
          totalAmount: totalAmount.toFixed(2),
          actualAmount: orderData.actualAmount
        };
      } else if (orderData.products && orderData.totalAmount) {
        // 从购物车传递的订单数据格式
        formattedOrderData = {
          products: orderData.products,
          totalAmount: orderData.totalAmount
        };
      } else {
        throw new Error('无效的订单数据格式');
      }
      
      this.setData({
        orderData: formattedOrderData,
        isEmpty: formattedOrderData.products.length === 0,
        loading: false,
        showSkeleton: false
      });
      
    } catch (error) {
      console.error('从URL参数加载订单失败:', error);
      this.handleLoadError('订单数据解析失败');
    }
  },

  /**
          });
          
          // 计算运费和总金额
          this.calculateAmounts();
          
          // 计算预计送达时间
          this.calculateEstimatedDelivery();
          
        } catch (error) {
          console.error('解析订单数据失败：', error);
          wx.showToast({
            title: '数据错误',
            icon: 'none'
          });
          setTimeout(() => {
            wx.navigateBack();
          }, 1500);
        }
      } else {
        wx.showToast({
          title: '订单数据缺失',
          icon: 'none'
        });
        setTimeout(() => {
          wx.navigateBack();
        }, 1500);
      }
      
      // 云开发环境已在app.js中初始化
      
      // 获取默认地址
      this.loadDefaultAddress();
      
      // 确保所有商品图片都是有效的，彻底清除Steam URL
        this.ensureValidProductImages();
        
        // 隐藏骨架屏
        this.setData({
          showSkeleton: false,
          loading: false
        });
      }, 1000);
  },

  /**
   * 计算运费和总金额
   */
  calculateAmounts: function() {
    const totalAmount = parseFloat(this.data.orderData.totalAmount) || 0;
    const shippingFee = this.calculateShippingFee(totalAmount);
    const actualAmount = totalAmount + shippingFee;
    
    this.setData({
      shippingFee: shippingFee,
      actualAmount: actualAmount.toFixed(2),
      canSubmit: this.checkCanSubmit()
    });
  },

  /**
   * 计算运费
   */
  calculateShippingFee: function(totalAmount) {
    // 满99元包邮
    const freeShippingAmount = 99;
    const defaultShippingFee = 10;
    
    return totalAmount >= freeShippingAmount ? 0 : defaultShippingFee;
  },

  /**
   * 计算预计送达时间
   */
  calculateEstimatedDelivery: function() {
    const now = new Date();
    const deliveryDate = new Date(now);
    deliveryDate.setDate(now.getDate() + 3); // 预计3天后送达
    
    const month = deliveryDate.getMonth() + 1;
    const day = deliveryDate.getDate();
    
    this.setData({
      estimatedDelivery: `${month}月${day}日前`
    });
  },

  /**
   * 加载默认收货地址
   */
  loadDefaultAddress: function() {
    const app = getApp();
    
    try {
      // 首先尝试从本地存储加载，作为主要解决方案
      this.loadLocalDefaultAddress();
      
      // 只在调试模式下尝试使用云开发，减少生产环境错误日志
      const isDebugMode = wx.getStorageSync('isDebugMode') || false;
      if (isDebugMode && wx.cloud && app.globalData.cloudAvailable) {
        console.log('调试模式：尝试从云数据库加载默认地址');
        const db = wx.cloud.database();
        
        db.collection('addresses')
          .where({
            userId: this.getUserId(),
            isDefault: true
          })
          .get()
          .then(res => {
            if (res.data.length > 0) {
              this.setData({
                address: res.data[0],
                canSubmit: this.checkCanSubmit()
              });
              console.log('调试模式：从云数据库加载默认地址成功');
            }
          })
          .catch(err => {
            // 调试模式下只输出简单的错误信息，不输出完整堆栈
            if (err.errCode && err.errCode === -502005) {
              console.log('调试模式：地址集合不存在');
            } else {
              console.log('调试模式：从云数据库加载默认地址失败');
            }
          });
      }
    } catch (error) {
      console.log('加载默认地址异常，使用本地存储');
      // 确保最终使用本地存储作为备选
      this.loadLocalDefaultAddress();
    }
  },
  
  /**
   * 从本地存储加载默认收货地址
   */
  loadLocalDefaultAddress: function() {
    const addresses = wx.getStorageSync('addresses') || [];
    const defaultAddress = addresses.find(addr => addr.isDefault);
    
    if (defaultAddress) {
      // 统一地址字段名
      const normalizedAddress = this.normalizeAddress(defaultAddress);
      this.setData({
        address: normalizedAddress,
        canSubmit: this.checkCanSubmit()
      });
    }
  },

  /**
   * 选择收货地址 - 点击地址内容区域触发
   */
  selectAddress: function() {
    safeNavigateTo('/pages/address/addressList?mode=select')
      .catch(err => {
        console.error('跳转地址选择页面失败:', err);
        wx.showToast({
          title: '页面跳转失败，请重试',
          icon: 'none',
          duration: 2000
        });
      });
  },

  /**
   * 编辑收货地址 - 仅点击编辑按钮触发，跳转到收货地址列表页面
   */
  editAddress: function() {
    safeNavigateTo('/pages/address/addressList?mode=select')
      .catch(err => {
        console.error('跳转收货地址列表页面失败:', err);
        wx.showToast({
          title: '页面跳转失败，请重试',
          icon: 'none',
          duration: 2000
        });
      });
  },

  /**
   * 跳转地址编辑页面 - 与原有编辑逻辑一致
   */
  toEditAddress: function() {
    safeNavigateTo('/pages/address/addressList?mode=select')
      .catch(err => {
        console.error('跳转地址编辑页面失败:', err);
        wx.showToast({
          title: '页面跳转失败，请重试',
          icon: 'none',
          duration: 2000
        });
      });
  },

  /**
   * 选择支付方式
   */
  selectPaymentMethod: function(e) {
    const method = e.currentTarget.dataset.method;
    console.log('选择支付方式:', method);
    
    this.setData({
      paymentMethod: method
    });
  },

  /**
   * 处理微信支付
   */
  processWechatPayment: function() {
    if (!this.checkCanSubmit()) {
      wx.showToast({
        title: '请完善订单信息',
        icon: 'none',
        duration: 2000
      });
      return;
    }
    
    // 显示加载状态
    wx.showLoading({
      title: '正在准备支付...',
      mask: true
    });
    
    try {
      // 创建订单数据
      const orderData = this.createOrderData();
      
      // 模拟跳转到支付页面
      setTimeout(() => {
        wx.hideLoading();
        
        // 跳转到支付处理页面
        safeNavigateTo(`/pages/vipPayment/vipPayment?type=order&data=${encodeURIComponent(JSON.stringify(orderData))}`)
          .catch(err => {
            console.error('跳转支付页面失败:', err);
            wx.showToast({
              title: '支付页面跳转失败，请重试',
              icon: 'none',
              duration: 2000
            });
          });
      }, 1500);
      
    } catch (error) {
      wx.hideLoading();
      console.error('处理微信支付失败:', error);
      wx.showToast({
        title: '支付处理失败，请重试',
        icon: 'none',
        duration: 2000
      });
    }
  },

  /**
   * 创建订单数据
   */
  createOrderData: function() {
    return {
      orderId: 'ORDER_' + Date.now(),
      products: this.data.orderData.products,
      totalAmount: this.data.orderData.totalAmount,
      shippingFee: this.data.shippingFee,
      actualAmount: this.data.actualAmount,
      address: this.data.address,
      paymentMethod: this.data.paymentMethod,
      remark: this.data.remark,
      timestamp: new Date().toISOString()
    };
  },

  /**
   * 备注输入
   */
  onRemarkInput: function(e) {
    this.setData({
      remark: e.detail.value
    });
  },

  /**
   * 协议同意状态改变
   */
  onAgreementChange: function(e) {
    this.setData({
      agreed: e.detail.value.length > 0,
      canSubmit: this.checkCanSubmit()
    });
  },

  /**
   * 详细验证订单信息
   */
  detailedValidation: function() {
    // 验证商品列表
    if (!this.data.orderData.products || this.data.orderData.products.length === 0) {
      return { isValid: false, message: '购物车为空，请先添加商品' };
    }
    
    // 验证地址完整性
    const addressValid = this.validateAddress(this.data.address);
    if (!addressValid.isValid) {
      return { isValid: false, message: addressValid.message };
    }
    
    // 验证支付方式
    if (!this.data.paymentMethod) {
      return { isValid: false, message: '请选择支付方式' };
    }
    
    // 验证金额
    const actualAmount = parseFloat(this.data.actualAmount) || 0;
    if (actualAmount <= 0) {
      return { isValid: false, message: '订单金额异常' };
    }
    
    // 验证协议同意
    if (!this.data.agreed) {
      return { isValid: false, message: '请阅读并同意购买须知和隐私政策' };
    }
    
    return { isValid: true, message: '验证通过' };
  },

  /**
   * 检查是否可以提交订单
   */
  checkCanSubmit: function() {
    // 简化验证，用于界面状态更新
    const addressValid = this.validateAddress(this.data.address);
    
    return addressValid.isValid && 
           this.data.agreed && 
           this.data.orderData.products.length > 0 &&
           this.data.paymentMethod;
  },

  /**
   * 显示购买须知
   */
  showAgreement: function() {
    this.setData({
      showAgreementModal: true,
      agreementType: 'purchase'
    });
  },

  /**
   * 显示隐私政策
   */
  showPrivacy: function() {
    this.setData({
      showAgreementModal: true,
      agreementType: 'privacy'
    });
  },

  /**
   * 隐藏协议弹窗
   */
  hideAgreementModal: function() {
    this.setData({
      showAgreementModal: false
    });
  },

  /**
   * 处理加载错误
   */
  handleLoadError: function(message) {
    console.error('结算页面加载错误:', message);
    
    wx.hideLoading();
    
    this.setData({
      loading: false,
      showSkeleton: false
    });
    
    wx.showModal({
      title: '加载失败',
      content: `${message}\n\n请检查网络连接后重试`,
      showCancel: false,
      confirmText: '返回',
      success: () => {
        wx.navigateBack();
      }
    });
  },

  /**
   * 阻止事件冒泡
   */
  stopPropagation: function() {
    // 阻止事件冒泡
  },

  /**
   * 提交订单
   */
  submitOrder: function() {
    // 详细验证订单信息
    const validationResult = this.detailedValidation();
    if (!validationResult.isValid) {
      this.showValidationError(validationResult.message);
      return;
    }
    
    if (this.data.submitting) {
      this.showToast('正在处理中，请稍候...', 'loading');
      return;
    }

    // 显示支付确认对话框
    this.showPaymentConfirmation();
  },

  /**
   * 显示验证错误
   */
  showValidationError: function(message) {
    wx.showModal({
      title: '信息确认',
      content: message,
      showCancel: false,
      confirmText: '知道了',
      confirmColor: '#FF4400'
    });
  },

  /**
   * 显示支付确认对话框
   */
  showPaymentConfirmation: function() {
    const { paymentMethod, actualAmount, address } = this.data;
    
    const paymentMethodName = paymentMethod === 'wechat' ? '微信支付' : '支付宝';
    const confirmMessage = `确认使用${paymentMethodName}支付 ¥${actualAmount}？\n\n收货人：${address.name}\n电话：${address.phone}\n地址：${address.province}${address.city}${address.district}${address.address}`;
    
    wx.showModal({
      title: '支付确认',
      content: confirmMessage,
      confirmText: '确认支付',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          this.processPayment();
        }
      }
    });
  },

  /**
   * 处理支付
   */
  processPayment: async function() {
    this.setData({ submitting: true });
    
    try {
      // 1. 生成支付安全令牌
      const securityToken = await this.generatePaymentSecurityToken();
      
      // 2. 显示支付进度
      this.showPaymentProgress();
      
      // 3. 根据支付方式调用相应处理
      if (this.data.paymentMethod === 'wechat') {
        await this.handleWechatPaymentWithSecurity(securityToken);
      } else if (this.data.paymentMethod === 'alipay') {
        await this.handleAlipayPaymentWithSecurity(securityToken);
      }
      
    } catch (error) {
      console.error('支付处理失败:', error);
      this.handlePaymentError(error);
    } finally {
      this.setData({ submitting: false });
    }
  },

  /**
   * 生成支付安全令牌
   */
  generatePaymentSecurityToken: async function() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'paymentSecurity',
        data: {
          action: 'generatePaymentToken',
          data: {
            orderId: this.data.orderId || 'temp_' + Date.now(),
            orderNo: this.data.orderNo || 'ORDER_' + Date.now(),
            amount: this.data.actualAmount,
            paymentMethod: this.data.paymentMethod,
            userId: this.getUserId()
          }
        }
      });
      
      if (result.result.code === 'SUCCESS') {
        return result.result.data.token;
      } else {
        throw new Error(result.result.message);
      }
    } catch (error) {
      console.error('生成支付令牌失败:', error);
      throw error;
    }
  },

  /**
   * 显示支付进度
   */
  showPaymentProgress: function() {
    wx.showLoading({
      title: '正在准备支付...',
      mask: true
    });

    // 模拟进度更新
    let progress = 0;
    const progressInterval = setInterval(() => {
      progress += 20;
      if (progress >= 100) {
        clearInterval(progressInterval);
        wx.hideLoading();
        return;
      }
      
      wx.showLoading({
        title: `正在准备支付... ${progress}%`,
        mask: true
      });
    }, 500);
  },

  /**
   * 处理微信支付（带安全验证）
   */
  handleWechatPaymentWithSecurity: async function(securityToken) {
    try {
      // 1. 安全验证
      const validationResult = await wx.cloud.callFunction({
        name: 'paymentSecurity',
        data: {
          action: 'validatePayment',
          data: {
            orderId: this.data.orderId || 'temp_' + Date.now(),
            orderNo: this.data.orderNo || 'ORDER_' + Date.now(),
            amount: this.data.actualAmount,
            paymentMethod: 'wechat',
            paymentToken: securityToken
          }
        }
      });

      if (validationResult.result.code !== 'SUCCESS') {
        throw new Error(validationResult.result.message);
      }

      // 2. 调用微信支付
      await this.processWechatPayment();

    } catch (error) {
      throw error;
    }
  },

  /**
   * 处理支付宝支付（带安全验证）
   */
  handleAlipayPaymentWithSecurity: async function(securityToken) {
    try {
      // 1. 安全验证
      const validationResult = await wx.cloud.callFunction({
        name: 'paymentSecurity',
        data: {
          action: 'validatePayment',
          data: {
            orderId: this.data.orderId || 'temp_' + Date.now(),
            orderNo: this.data.orderNo || 'ORDER_' + Date.now(),
            amount: this.data.actualAmount,
            paymentMethod: 'alipay',
            paymentToken: securityToken
          }
        }
      });

      if (validationResult.result.code !== 'SUCCESS') {
        throw new Error(validationResult.result.message);
      }

      // 2. 调用支付宝支付
      await this.requestAlipayPayment({
        orderNo: this.data.orderNo || 'ORDER_' + Date.now(),
        paymentUrl: 'https://example.com/payment',
        type: 'h5'
      }, this.data.orderId || 'temp_' + Date.now());

    } catch (error) {
      throw error;
    }
  },

  /**
   * 处理支付错误
   */
  handlePaymentError: function(error) {
    wx.hideLoading();
    
    // 根据错误类型显示不同的提示
    let errorMessage = '支付失败，请重试';
    
    if (error.message.includes('网络')) {
      errorMessage = '网络连接异常，请检查网络后重试';
    } else if (error.message.includes('安全')) {
      errorMessage = '支付安全验证失败，请稍后重试';
    } else if (error.message.includes('重复')) {
      errorMessage = '检测到重复支付，请避免重复操作';
    }

    wx.showModal({
      title: '支付失败',
      content: errorMessage + '\n\n错误详情：' + error.message,
      showCancel: false,
      confirmText: '知道了',
      confirmColor: '#FF4400'
    });

    // 记录错误
    this.logPaymentError(error);
  },

  /**
   * 记录支付错误
   */
  logPaymentError: async function(error) {
    try {
      await wx.cloud.callFunction({
        name: 'paymentErrorHandler',
        data: {
          action: 'logError',
          data: {
            orderId: this.data.orderId,
            errorType: 'payment_error',
            errorMessage: error.message,
            paymentData: {
              paymentMethod: this.data.paymentMethod,
              amount: this.data.actualAmount,
              timestamp: Date.now()
            }
          }
        }
      });
    } catch (logError) {
      console.error('记录支付错误失败:', logError);
    }
  },

  /**
   * 显示Toast提示
   */
  showToast: function(message, type = 'none') {
    if (type === 'loading') {
      wx.showLoading({
        title: message,
        mask: true
      });
    } else {
      wx.showToast({
        title: message,
        icon: type,
        duration: 2000
      });
    }
  },

  /**
   * 显示支付成功反馈
   */
  showPaymentSuccessFeedback: function() {
    wx.showToast({
      title: '支付成功',
      icon: 'success',
      duration: 2000
    });

    // 震动反馈
    wx.vibrateShort({
      type: 'medium'
    });

    // 播放成功音效（如果需要）
    // this.playSuccessSound();
  },

  /**
   * 显示支付选项引导
   */
  showPaymentMethodGuide: function() {
    if (this.data.hasShownPaymentGuide) {
      return;
    }

    const guide = {
      title: '支付方式选择',
      content: '• 微信支付：快速便捷，支持小程序内支付\n• 支付宝：安全可靠，支持多种支付方式',
      showCancel: true,
      cancelText: '不再提示',
      confirmText: '知道了'
    };

    wx.showModal(guide);

    // 标记已显示过引导
    this.setData({ hasShownPaymentGuide: true });
    wx.setStorageSync('hasShownPaymentGuide', true);
  },

  /**
   * 调起微信支付（增强版）
   */
  requestPayment: function(paymentParams, orderId, paymentType = 'wechat') {
    // 1. 显示支付开始提示
    this.showPaymentStartAnimation();
    
    // 2. 启动支付超时检测
    const paymentTimeout = setTimeout(() => {
      this.handlePaymentTimeout(orderId);
    }, 300000); // 5分钟超时

    wx.requestPayment({
      timeStamp: paymentParams.timeStamp,
      nonceStr: paymentParams.nonceStr,
      package: paymentParams.package,
      signType: paymentParams.signType,
      paySign: paymentParams.paySign,
      success: async () => {
        clearTimeout(paymentTimeout);
        console.log('支付成功，订单号：', orderId);
        
        // 1. 显示支付成功动画
        this.showPaymentSuccessAnimation();
        
        // 2. 记录支付成功
        await this.logPaymentStatus(orderId, 'success', '支付成功');
        
        // 3. 启动支付状态确认
        await this.startPaymentStatusConfirmation(orderId);
        
        // 4. 延迟跳转
        setTimeout(() => {
          wx.redirectTo({
            url: `/pages/paymentResult/paymentResult?orderId=${orderId}&status=success`
          });
        }, 2000);
      },
      fail: (err) => {
        clearTimeout(paymentTimeout);
        console.error('支付失败：', err);
        
        // 1. 根据错误类型处理
        const errorInfo = this.analyzePaymentError(err);
        
        // 2. 显示相应的错误处理
        this.handlePaymentErrorByType(errorInfo, orderId);
        
        // 3. 记录错误
        this.logPaymentStatus(orderId, 'fail', err.errMsg);
      },
      complete: () => {
        this.setData({ submitting: false });
      }
    });
  },

  /**
   * 显示支付开始动画
   */
  showPaymentStartAnimation: function() {
    wx.showLoading({
      title: '正在调起支付...',
      mask: true
    });

    // 添加轻微震动提示
    wx.vibrateShort({
      type: 'light'
    });
  },

  /**
   * 显示支付成功动画
   */
  showPaymentSuccessAnimation: function() {
    wx.hideLoading();
    
    // 1. 成功提示
    wx.showToast({
      title: '支付成功',
      icon: 'success',
      duration: 1500
    });

    // 2. 震动反馈
    wx.vibrateShort({
      type: 'medium'
    });

    // 3. 可选：播放成功音效
    // this.playPaymentSuccessSound();
  },

  /**
   * 分析支付错误
   */
  analyzePaymentError: function(error) {
    const errorMsg = error.errMsg;
    
    let errorType = 'unknown';
    let userMessage = '支付失败，请重试';
    let canRetry = true;

    if (errorMsg.includes('cancel')) {
      errorType = 'user_cancel';
      userMessage = '支付已取消';
      canRetry = true;
    } else if (errorMsg.includes('fail payment')) {
      errorType = 'payment_failed';
      userMessage = '支付失败，请检查支付账户余额';
      canRetry = true;
    } else if (errorMsg.includes('network')) {
      errorType = 'network_error';
      userMessage = '网络连接异常，请检查网络后重试';
      canRetry = true;
    } else if (errorMsg.includes('timeout')) {
      errorType = 'timeout';
      userMessage = '支付超时，请重试';
      canRetry = true;
    } else if (errorMsg.includes('invalid')) {
      errorType = 'invalid_parameter';
      userMessage = '支付参数无效，请重新下单';
      canRetry = false;
    }

    return {
      type: errorType,
      message: userMessage,
      canRetry: canRetry,
      originalError: error
    };
  },

  /**
   * 根据错误类型处理
   */
  handlePaymentErrorByType: function(errorInfo, orderId) {
    const { type, message, canRetry } = errorInfo;

    wx.hideLoading();

    if (type === 'user_cancel') {
      // 用户取消，简单提示
      wx.showToast({
        title: message,
        icon: 'none',
        duration: 2000
      });
    } else {
      // 其他错误，显示详细信息和操作选项
      let modalContent = message;
      
      if (canRetry) {
        modalContent += '\n\n是否重新支付？';
        
        wx.showModal({
          title: '支付失败',
          content: modalContent,
          confirmText: '重新支付',
          cancelText: '查看订单',
          success: (res) => {
            if (res.confirm) {
              // 重新支付
              setTimeout(() => {
                this.submitOrder();
              }, 1000);
            } else {
              // 查看订单详情
              wx.redirectTo({
                url: `/pages/paymentResult/paymentResult?orderId=${orderId}&status=fail&error=${encodeURIComponent(message)}`
              });
            }
          }
        });
      } else {
        // 不能重试的错误
        wx.showModal({
          title: '支付失败',
          content: modalContent,
          showCancel: false,
          confirmText: '查看订单',
          success: () => {
            wx.redirectTo({
              url: `/pages/paymentResult/paymentResult?orderId=${orderId}&status=fail&error=${encodeURIComponent(message)}`
            });
          }
        });
      }
    }
  },

  /**
   * 处理支付超时
   */
  handlePaymentTimeout: function(orderId) {
    wx.hideLoading();
    
    wx.showModal({
      title: '支付超时',
      content: '支付请求超时，请检查网络连接后重试\n\n如已扣款，系统将自动到账',
      confirmText: '重试支付',
      cancelText: '查看订单',
      success: (res) => {
        if (res.confirm) {
          this.submitOrder();
        } else {
          wx.redirectTo({
            url: `/pages/paymentResult/paymentResult?orderId=${orderId}&status=timeout`
          });
        }
      }
    });

    // 记录超时事件
    this.logPaymentStatus(orderId, 'timeout', '支付超时');
  },

  /**
   * 启动支付状态确认
   */
  startPaymentStatusConfirmation: async function(orderId) {
    try {
      // 调用云函数启动状态监控
      await wx.cloud.callFunction({
        name: 'paymentSync',
        data: {
          action: 'startMonitoring',
          data: {
            orderId: orderId,
            paymentMethod: this.data.paymentMethod
          }
        }
      });
    } catch (error) {
      console.error('启动支付状态监控失败:', error);
    }
  },

  /**
   * 调起支付宝支付
   */
  requestAlipayPayment: function(paymentParams, orderId) {
    // 在微信小程序中，支付宝支付需要跳转到H5页面或使用小程序跳转
    // 这里使用模拟的方式，实际项目中需要根据支付宝小程序的API来处理
    
    const paymentMethod = paymentParams.type || 'h5'; // h5, mini, native
    
    if (paymentMethod === 'mini') {
      // 支付宝小程序支付
      wx.navigateToMiniProgram({
        appId: paymentParams.alipayAppId || '2021001172654234',
        path: paymentParams.path || `/pages/payment/index?orderNo=${paymentParams.orderNo}`,
        extraData: paymentParams.extraData || {},
        success: (res) => {
          console.log('跳转支付宝小程序成功');
          this.startAlipayStatusMonitor(orderId);
        },
        fail: (err) => {
          console.error('跳转支付宝小程序失败：', err);
          this.handleAlipayPaymentError(orderId, err);
        }
      });
    } else {
      // H5支付 - 使用web-view组件
      const paymentUrl = paymentParams.paymentUrl || `https://openapi.alipay.com/gateway.do?${paymentParams.queryString}`;
      
      wx.showModal({
        title: '支付提示',
        content: '将跳转到支付宝页面完成支付',
        confirmText: '去支付',
        cancelText: '取消',
        success: (res) => {
          if (res.confirm) {
            // 复制支付链接或显示web-view
            this.showAlipayPaymentOptions(paymentUrl, orderId);
          } else {
            this.setData({ submitting: false });
          }
        }
      });
    }
  },

  /**
   * 显示支付宝支付选项
   */
  showAlipayPaymentOptions: function(paymentUrl, orderId) {
    wx.showActionSheet({
      itemList: ['复制支付链接', '在浏览器中打开', '查看支付二维码'],
      success: (res) => {
        switch (res.tapIndex) {
          case 0:
            // 复制链接
            wx.setClipboardData({
              data: paymentUrl,
              success: () => {
                wx.showToast({
                  title: '支付链接已复制',
                  icon: 'success'
                });
                this.startAlipayStatusMonitor(orderId);
              }
            });
            break;
          case 1:
            // 在浏览器中打开（在微信中无法直接打开）
            wx.showToast({
              title: '请在浏览器中手动打开链接',
              icon: 'none',
              duration: 3000
            });
            wx.setClipboardData({
              data: paymentUrl,
              success: () => {
                wx.showToast({
                  title: '支付链接已复制到剪贴板',
                  icon: 'success'
                });
              }
            });
            this.startAlipayStatusMonitor(orderId);
            break;
          case 2:
            // 显示二维码（需要生成二维码图片）
            this.showAlipayQRCode(paymentUrl, orderId);
            break;
        }
      },
      fail: () => {
        this.setData({ submitting: false });
      }
    });
  },

  /**
   * 显示支付宝支付二维码
   */
  showAlipayQRCode: function(paymentUrl, orderId) {
    // 这里应该调用后端生成二维码，现在使用模拟
    const qrCodeUrl = `/pages/paymentQRCode/paymentQRCode?url=${encodeURIComponent(paymentUrl)}&orderId=${orderId}`;
    
    wx.navigateTo({
      url: qrCodeUrl
    });
    
    // 启动状态监控
    this.startAlipayStatusMonitor(orderId);
  },

  /**
   * 启动支付宝支付状态监控
   */
  startAlipayStatusMonitor: function(orderId) {
    // 每3秒检查一次支付状态，最多检查5分钟
    let checkCount = 0;
    const maxCheckCount = 100; // 5分钟
    
    const checkStatus = () => {
      if (checkCount >= maxCheckCount) {
        this.stopAlipayStatusMonitor();
        return;
      }
      
      const db = wx.cloud.database();
      db.collection('orders').doc(orderId).get({
        success: (res) => {
          checkCount++;
          
          if (res.data && res.data.status === 'paid') {
            this.stopAlipayStatusMonitor();
            wx.redirectTo({
              url: `/pages/paymentResult/paymentResult?orderId=${orderId}&status=success`
            });
          }
        },
        fail: () => {
          checkCount++;
        }
      });
    };
    
    this.alipayStatusTimer = setInterval(checkStatus, 3000);
    
    // 5分钟后自动停止监控
    this.alipayStatusTimeout = setTimeout(() => {
      this.stopAlipayStatusMonitor();
    }, 300000);
  },

  /**
   * 停止支付宝支付状态监控
   */
  stopAlipayStatusMonitor: function() {
    if (this.alipayStatusTimer) {
      clearInterval(this.alipayStatusTimer);
      this.alipayStatusTimer = null;
    }
    
    if (this.alipayStatusTimeout) {
      clearTimeout(this.alipayStatusTimeout);
      this.alipayStatusTimeout = null;
    }
  },

  /**
   * 处理支付宝支付错误
   */
  handleAlipayPaymentError: function(orderId, error) {
    const errorMsg = '支付宝支付失败，请重试';
    
    wx.showModal({
      title: '支付结果',
      content: errorMsg,
      showCancel: false,
      confirmText: '确定',
      success: (res) => {
        if (res.confirm) {
          wx.redirectTo({
            url: `/pages/paymentResult/paymentResult?orderId=${orderId}&status=fail&error=${encodeURIComponent(errorMsg)}`
          });
        }
      }
    });
    
    // 记录支付失败日志
    this.logPaymentStatus(orderId, 'fail', error.errMsg || '支付宝支付失败');
    
    this.setData({ submitting: false });
  },

  /**
   * 记录支付状态日志
   */
  logPaymentStatus: function(orderId, status, message) {
    try {
      const app = getApp();
      if (wx.cloud && app.globalData.cloudAvailable) {
        const db = wx.cloud.database();
        
        db.collection('paymentLogs').add({
          data: {
            orderId: orderId,
            status: status,
            message: message,
            createTime: new Date(),
            userId: this.getUserId()
          }
        }).catch(err => {
          console.error('记录支付日志失败：', err);
        });
      }
    } catch (error) {
      console.error('记录支付日志异常：', error);
    }
  },

  /**
   * 跳转到订单详情页
   */
  goToOrderDetail: function(orderId) {
    wx.redirectTo({
      url: `/pages/orders/orderDetail?id=${orderId}`
    });
  },

  /**
   * 清空购物车中的相关商品
   */
  clearCartItems: function() {
    const db = wx.cloud.database();
    const productIds = this.data.orderData.products.map(p => p.productId);
    
    if (productIds.length === 0) return;
    
    db.collection('cart')
      .where({
        userId: this.getUserId(),
        productId: db.command.in(productIds)
      })
      .remove()
      .catch(err => {
        console.error('清理购物车失败：', err);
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
   * 页面显示时重新加载地址（从地址选择页面返回）
   */
  onShow: function() {
    console.log('结算页面显示，检查地址状态');
    
    // 优先检查是否有从地址选择页面返回的地址
    this.checkSelectedAddress();
    
    // 如果没有地址，重新加载默认地址
    if (!this.data.address) {
      console.log('当前没有地址，加载默认地址');
      this.loadDefaultAddress();
    }
    
    // 重新计算可提交状态
    this.setData({
      canSubmit: this.checkCanSubmit()
    });
  },

  /**
   * 统一地址字段名，确保格式一致
   * @param {Object} address 原始地址对象
   * @return {Object} 标准化后的地址对象
   */
  normalizeAddress: function(address) {
    if (!address || typeof address !== 'object') {
      return null;
    }
    
    // 统一字段名，处理不同来源的地址数据
    const normalized = {
      // 基础信息
      id: address.id || address._id || '',
      userId: address.userId || address.openId || '',
      
      // 联系人信息
      name: address.name || address.consignee || '',
      phone: address.phone || '',
      
      // 地址信息
      province: address.province || '',
      city: address.city || '',
      district: address.district || '',
      address: address.address || address.street || '',
      
      // 其他信息
      postalCode: address.postalCode || '',
      isDefault: address.isDefault || false,
      createTime: address.createTime || new Date().toISOString()
    };
    
    return normalized;
  },

  /**
   * 验证地址完整性
   * @param {Object} address 地址对象
   * @return {Object} 验证结果 {isValid: boolean, message: string}
   */
  validateAddress: function(address) {
    if (!address) {
      return { isValid: false, message: '请选择收货地址', type: 'missing_address' };
    }
    
    // 验证联系人信息 - 支持多种字段名
    const name = address.name || address.consignee || '';
    if (!name || !name.trim()) {
      return { isValid: false, message: '请填写收件人姓名', type: 'missing_name' };
    }
    
    // 验证手机号
    if (!address.phone) {
      return { isValid: false, message: '请填写联系电话', type: 'missing_phone' };
    }
    
    // 增强的手机号格式验证
    const phoneRegex = /^1[3-9]\d{9}$/;
    const cleanPhone = address.phone.replace(/\s|-/g, ''); // 移除空格和横线
    if (!phoneRegex.test(cleanPhone)) {
      return { isValid: false, message: '请填写正确的11位手机号', type: 'invalid_phone' };
    }
    
    // 验证地址信息
    if (!address.province || !address.city || !address.district) {
      return { isValid: false, message: '请选择完整的省市区地址', type: 'missing_region' };
    }
    
    // 验证详细地址 - 支持多种字段名
    const detailAddress = address.address || address.street || '';
    if (!detailAddress || !detailAddress.trim()) {
      return { isValid: false, message: '请填写详细街道地址', type: 'missing_detail' };
    }
    
    return { isValid: true, message: '地址信息完整', type: 'valid' };
  },

  /**
   * 检查选择的地址
   */
  checkSelectedAddress: function() {
    try {
      // 从存储中获取选择的地址
      const selectedAddress = wx.getStorageSync('selectedAddress');
      if (selectedAddress) {
        console.log('检测到选择的地址:', selectedAddress);
        
        // 统一地址字段名，确保结算页面能正确使用
        const normalizedAddress = this.normalizeAddress(selectedAddress);
        
        // 验证地址完整性
        const addressValidation = this.validateAddress(normalizedAddress);
        if (!addressValidation.isValid) {
          console.warn('选择的地址信息不完整:', addressValidation.message);
          wx.showToast({
            title: addressValidation.message,
            icon: 'none',
            duration: 2000
          });
          
          // 清除无效地址
          wx.removeStorageSync('selectedAddress');
          return;
        }
        
        this.setData({
          address: normalizedAddress,
          canSubmit: this.checkCanSubmit()
        });
        
        console.log('地址已成功设置到结算页面:', normalizedAddress);
        
        // 清除临时存储
        wx.removeStorageSync('selectedAddress');
        
        // 显示地址选择成功反馈
        wx.showToast({
          title: '收货地址已更新',
          icon: 'success',
          duration: 1500
        });
      }
    } catch (error) {
      console.error('检查选择地址失败:', error);
      wx.showToast({
        title: '地址数据异常',
        icon: 'none'
      });
    }
  },

  /**
   * 从地址选择页面返回时调用，接收选中的地址
   */
  onAddressSelected: function(address) {
    if (address) {
      this.setData({
        address: address,
        canSubmit: this.checkCanSubmit()
      });
    }
  },

  /**
   * 跳转到首页
   */
  goToHome: function() {
    wx.switchTab({
      url: '/pages/index/index'
    });
  },

  /**
   * 商品图片加载失败处理
   */
  onProductImageError: function(e) {
    const index = e.currentTarget.dataset.index;
    const products = [...this.data.orderData.products];
    if (products[index]) {
      const { getDefaultImage } = require('../../utils/imageUtils');
      products[index].image = getDefaultImage('product');
      this.setData({
        'orderData.products': products
      });
    }
  },
  
  /**
   * 确保所有商品图片都是有效的，彻底清除Steam URL
   */
  ensureValidProductImages: function() {
    const { handleImagesInArray } = require('../../utils/imageUtils');
    const products = handleImagesInArray(this.data.orderData.products, 'image', 'product');
    this.setData({
      'orderData.products': products
    });
  },

  /**
   * 跳转到商品详情页
   */
  goToProductDetail: function(e) {
    const productId = e.currentTarget.dataset.productId;
    
    if (productId) {
      // 使用wx.navigateTo保留支付页，传递goodsId和来源标识from=payPage
      wx.navigateTo({
        url: `/pages/productDetail/productDetail?id=${productId}&from=payPage`
      });
    }
  }
});