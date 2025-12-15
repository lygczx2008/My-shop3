// VIP支付页面逻辑
Page({
  data: {
    orderData: null,
    selectedMethod: 'wechat', // 默认选择微信支付
    agreedVip: false,
    agreedPrivacy: false,
    processing: false,
    canPay: false
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: function (options) {
    console.log('VIP支付页面加载');
    
    // 获取传入的订单数据
    try {
      const data = options.data ? JSON.parse(decodeURIComponent(options.data)) : null;
      
      if (data) {
        this.setData({
          orderData: data,
          selectedMethod: 'wechat'
        });
        
        // 检查支付方式可用性
        this.checkPaymentMethods();
      } else {
        wx.showToast({
          title: '订单数据错误',
          icon: 'none'
        });
        setTimeout(() => {
          wx.navigateBack();
        }, 2000);
      }
    } catch (error) {
      console.error('解析订单数据失败：', error);
      wx.showToast({
        title: '数据解析错误',
        icon: 'none'
      });
      setTimeout(() => {
        wx.navigateBack();
      }, 2000);
    }
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow: function () {
    console.log('VIP支付页面显示');
  },

  /**
   * 检查支付方式可用性
   */
  checkPaymentMethods: function() {
    // 检查微信支付是否可用
    wx.getSystemInfo({
      success: (res) => {
        console.log('系统信息：', res);
        
        // 根据平台调整支付方式
        if (res.platform === 'devtools') {
          // 开发工具环境，模拟支付
          this.setData({
            selectedMethod: 'wechat'
          });
        }
      }
    });
  },

  /**
   * 选择支付方式
   */
  selectPaymentMethod: function(e) {
    const method = e.currentTarget.dataset.method;
    
    // 添加震动反馈
    try {
      wx.vibrateShort({
        type: 'light'
      });
    } catch (e) {
      // 忽略震动错误
    }
    
    this.setData({
      selectedMethod: method
    });
  },

  /**
   * 切换协议同意状态
   */
  toggleAgreement: function(e) {
    const type = e.currentTarget.dataset.type;
    
    if (type === 'vip') {
      this.setData({
        agreedVip: !this.data.agreedVip
      });
    } else if (type === 'privacy') {
      this.setData({
        agreedPrivacy: !this.data.agreedPrivacy
      });
    }
    
    // 检查是否可以支付
    this.checkCanPay();
  },

  /**
   * 检查是否可以支付
   */
  checkCanPay: function() {
    const canPay = this.data.agreedVip && 
                   this.data.agreedPrivacy && 
                   this.data.orderData && 
                   !this.data.processing;
    
    this.setData({
      canPay: canPay
    });
  },

  /**
   * 返回上一页
   */
  goBack: function() {
    if (this.data.processing) {
      return;
    }
    
    wx.navigateBack();
  },

  /**
   * 确认支付
   */
  confirmPayment: function() {
    if (!this.data.canPay || this.data.processing) {
      return;
    }
    
    // 显示确认对话框
    wx.showModal({
      title: '确认支付',
      content: `确认支付 ${this.data.orderData.vipPlan.name} 吗？\n\n金额：¥${this.data.orderData.totalAmount}\n支付方式：${this.data.selectedMethod === 'wechat' ? '微信支付' : '支付宝'}`,
      confirmText: '确认支付',
      confirmColor: '#FF4400',
      success: (res) => {
        if (res.confirm) {
          this.doPayment();
        }
      }
    });
  },

  /**
   * 执行支付
   */
  doPayment: function() {
    this.setData({
      processing: true
    });
    
    // 显示加载状态
    wx.showLoading({
      title: '正在发起支付...',
      mask: true
    });
    
    // 根据选择的支付方式进行支付
    if (this.data.selectedMethod === 'wechat') {
      this.doWechatPay();
    } else if (this.data.selectedMethod === 'alipay') {
      this.doAlipay();
    } else {
      wx.hideLoading();
      this.setData({
        processing: false
      });
      wx.showToast({
        title: '请选择支付方式',
        icon: 'none'
      });
    }
  },

  /**
   * 微信支付
   */
  doWechatPay: function() {
    console.log('发起微信支付');
    
    // 模拟微信支付参数
    const paymentParams = {
      timeStamp: Math.floor(Date.now() / 1000).toString(),
      nonceStr: Math.random().toString(36).substr(2, 15),
      package: 'prepay_id=' + Math.random().toString(36).substr(2, 15),
      signType: 'MD5',
      paySign: Math.random().toString(36).substr(2, 15)
    };
    
    // 模拟支付请求延迟
    setTimeout(() => {
      wx.hideLoading();
      
      // 检查是否为开发环境
      wx.getSystemInfo({
        success: (res) => {
          if (res.platform === 'devtools') {
            // 开发工具环境，模拟支付成功
            this.simulatePaymentSuccess();
          } else {
            // 真实环境，调用微信支付API
            this.callWechatPay(paymentParams);
          }
        }
      });
    }, 1000);
  },

  /**
   * 调用微信支付API
   */
  callWechatPay: function(paymentParams) {
    wx.requestPayment({
      ...paymentParams,
      success: (res) => {
        console.log('微信支付成功：', res);
        this.handlePaymentSuccess();
      },
      fail: (err) => {
        console.error('微信支付失败：', err);
        this.handlePaymentFail(err);
      }
    });
  },

  /**
   * 支付宝支付
   */
  doAlipay: function() {
    console.log('发起支付宝支付');
    
    // 模拟支付宝支付参数
    const alipayParams = {
      orderStr: JSON.stringify({
        out_trade_no: 'vip_' + Date.now(),
        total_amount: this.data.orderData.totalAmount,
        subject: this.data.orderData.vipPlan.name
      })
    };
    
    setTimeout(() => {
      wx.hideLoading();
      
      wx.getSystemInfo({
        success: (res) => {
          if (res.platform === 'devtools') {
            // 开发工具环境，模拟支付成功
            this.simulatePaymentSuccess();
          } else {
            // 真实环境的支付宝支付逻辑
            // 注意：小程序中支付宝支付需要特殊处理，这里仅作示例
            this.simulatePaymentSuccess();
          }
        }
      });
    }, 1000);
  },

  /**
   * 模拟支付成功
   */
  simulatePaymentSuccess: function() {
    this.setData({
      processing: false
    });
    
    // 更新VIP信息
    this.updateVipInfo();
    
    // 跳转到成功页面
    wx.redirectTo({
      url: `/pages/vipSuccess/vipSuccess?plan=${encodeURIComponent(JSON.stringify(this.data.orderData.vipPlan))}`
    });
  },

  /**
   * 处理支付成功
   */
  handlePaymentSuccess: function() {
    this.setData({
      processing: false
    });
    
    // 更新VIP信息
    this.updateVipInfo();
    
    // 显示成功提示
    wx.showToast({
      title: '支付成功',
      icon: 'success',
      duration: 2000
    });
    
    // 延迟跳转
    setTimeout(() => {
      wx.redirectTo({
        url: `/pages/vipSuccess/vipSuccess?plan=${encodeURIComponent(JSON.stringify(this.data.orderData.vipPlan))}`
      });
    }, 1500);
  },

  /**
   * 处理支付失败
   */
  handlePaymentFail: function(err) {
    this.setData({
      processing: false
    });
    
    wx.hideLoading();
    
    // 根据错误类型显示不同提示
    let errorMsg = '支付失败，请重试';
    if (err.errMsg) {
      if (err.errMsg.includes('cancel')) {
        errorMsg = '支付已取消';
      } else if (err.errMsg.includes('fail')) {
        errorMsg = '支付失败，请检查支付设置';
      }
    }
    
    wx.showModal({
      title: '支付失败',
      content: errorMsg + '\n\n如遇问题，请联系客服',
      confirmText: '确定',
      showCancel: false
    });
  },

  /**
   * 更新VIP信息
   */
  updateVipInfo: function() {
    try {
      const plan = this.data.orderData.vipPlan;
      const now = new Date();
      
      // 计算到期时间
      let expireDate;
      if (plan.duration === '月') {
        expireDate = new Date(now.getFullYear(), now.getMonth() + 1, now.getDate());
      } else if (plan.duration === '季度') {
        expireDate = new Date(now.getFullYear(), now.getMonth() + 3, now.getDate());
      } else if (plan.duration === '年') {
        expireDate = new Date(now.getFullYear() + 1, now.getMonth(), now.getDate());
      }
      
      const vipInfo = {
        currentLevel: plan.level,
        vipName: plan.name,
        expireDate: expireDate.toISOString().split('T')[0],
        isVip: true,
        plan: plan
      };
      
      // 保存VIP信息
      wx.setStorageSync('vipInfo', vipInfo);
      
      console.log('VIP信息已更新：', vipInfo);
    } catch (error) {
      console.error('更新VIP信息失败：', error);
    }
  },

  /**
   * 页面分享
   */
  onShareAppMessage: function() {
    return {
      title: '开通VIP享受专属优惠',
      path: '/pages/vip/index',
      imageUrl: '/images/vip-share.jpg'
    };
  }
});