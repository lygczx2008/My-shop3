// VIP开通页面逻辑
const { safeNavigateTo, safeNavigateBack } = require('../../utils/routerUtils');

Page({
  data: {
    // VIP相关数据
    vipPlans: [
      { id: 1, name: '银卡会员', price: 19.9, duration: '月', originalPrice: 29.9, level: 2, discount: '9.5折' },
      { id: 2, name: '金卡会员', price: 49.9, duration: '季度', originalPrice: 89.9, level: 3, discount: '9折' },
      { id: 3, name: '钻石会员', price: 149.9, duration: '年', originalPrice: 359.9, level: 4, discount: '8.5折' }
    ],
    selectedPlan: 2, // 默认选择金卡会员（推荐）
    loading: false,
    isProcessing: false
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: function (options) {
    console.log('VIP页面加载成功');
    
    // 如果有传入的套餐ID，自动选择
    if (options.planId) {
      this.setData({
        selectedPlan: parseInt(options.planId)
      });
    }
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow: function () {
    console.log('VIP页面显示');
    
    // 检查用户登录状态
    const userInfo = wx.getStorageSync('userInfo');
    if (!userInfo) {
      this.showLoginModal();
    }
  },

  /**
   * 选择套餐
   */
  selectPlan: function(e) {
    const planId = e.currentTarget.dataset.planId;
    
    // 添加震动反馈
    try {
      wx.vibrateShort({
        type: 'light'
      });
    } catch (e) {
      // 忽略震动错误
    }
    
    this.setData({
      selectedPlan: planId
    });
  },

  /**
   * 立即开通按钮点击事件
   */
  buyVip: function(e) {
    // 阻止事件冒泡（如果事件对象有此方法）
    if (e && typeof e.stopPropagation === 'function') {
      e.stopPropagation();
    }
    
    // 检查是否正在处理中
    if (this.data.isProcessing) {
      wx.showToast({
        title: '请稍候，正在处理中...',
        icon: 'none'
      });
      return;
    }
    
    // 获取套餐信息
    const planData = e.currentTarget.dataset.plan;
    let plan;
    
    if (typeof planData === 'string') {
      // 从字符串解析对象
      plan = this.data.vipPlans.find(p => p.id === parseInt(e.currentTarget.dataset.planId));
    } else {
      plan = planData;
    }
    
    if (!plan) {
      wx.showToast({
        title: '套餐信息错误',
        icon: 'none'
      });
      return;
    }
    
    // 检查用户登录状态
    const userInfo = wx.getStorageSync('userInfo');
    if (!userInfo) {
      this.showLoginModal();
      return;
    }
    
    // 显示确认弹窗
    this.showConfirmDialog(plan);
  },

  /**
   * 显示确认对话框
   */
  showConfirmDialog: function(plan) {
    wx.showModal({
      title: '确认开通VIP',
      content: `${plan.name}\n\n💰 价格：¥${plan.price} (原价¥${plan.originalPrice})\n⏰ 有效期：1${plan.duration}\n💎 专属折扣：${plan.discount}\n\n确认开通吗？`,
      confirmText: '立即开通',
      confirmColor: '#FF4400',
      cancelText: '再想想',
      success: (res) => {
        if (res.confirm) {
          this.doBuyVip(plan);
        }
      }
    });
  },

  /**
   * 显示登录提示
   */
  showLoginModal: function() {
    wx.showModal({
      title: '登录提示',
      content: '请先登录后再开通VIP会员',
      confirmText: '去登录',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          safeNavigateBack();
        }
      }
    });
  },

  /**
   * 执行开通VIP操作
   */
  doBuyVip: function(plan) {
    this.setData({
      isProcessing: true,
      loading: true
    });
    
    // 显示加载状态
    wx.showLoading({
      title: '正在处理...',
      mask: true
    });
    
    // 准备支付数据
    const orderData = {
      type: 'vip',
      vipPlan: {
        id: plan.id,
        name: plan.name,
        price: plan.price,
        originalPrice: plan.originalPrice,
        duration: plan.duration,
        level: plan.level,
        discount: plan.discount
      },
      totalAmount: plan.price,
      createTime: new Date().toISOString()
    };
    
    // 模拟网络请求延迟
    setTimeout(() => {
      // 隐藏加载
      wx.hideLoading();
      
      try {
        // 跳转到支付页面
        safeNavigateTo(`/pages/vipPayment/vipPayment?data=${encodeURIComponent(JSON.stringify(orderData))}`)
          .then(() => {
            console.log('成功跳转到支付页面');
            this.setData({
              loading: false,
              isProcessing: false
            });
          })
          .catch((err) => {
            console.error('跳转支付页面失败：', err);
            this.setData({
              loading: false,
              isProcessing: false
            });
            
            // 错误处理
            if (err.errMsg && err.errMsg.includes('page is not found')) {
              // 支付页面不存在，使用本地模拟支付
              this.simulatePaymentSuccess(plan);
            } else {
              wx.showToast({
                title: '跳转失败，请重试',
                icon: 'none'
              });
            }
          });
      } catch (error) {
        console.error('支付跳转异常：', error);
        this.setData({
          loading: false,
          isProcessing: false
        });
        // 降级处理
        this.simulatePaymentSuccess(plan);
      }
    }, 500);
  },

  /**
   * 模拟支付成功（降级方案）
   */
  simulatePaymentSuccess: function(plan) {
    // 模拟支付处理
    wx.showModal({
      title: '支付模拟',
      content: '演示模式：模拟支付成功\n\n您已成功开通' + plan.name,
      showCancel: false,
      confirmText: '确定',
      success: () => {
        // 更新VIP信息
        this.updateVipInfo(plan);
        
        // 跳转成功页面
        wx.redirectTo({
          url: '/pages/vipSuccess/vipSuccess?plan=' + encodeURIComponent(JSON.stringify(plan))
        }).catch(() => {
          // 如果成功页面不存在，直接返回
          wx.showToast({
            title: '开通成功！',
            icon: 'success',
            duration: 2000
          });
          setTimeout(() => {
            safeNavigateBack();
          }, 2000);
        });
      }
    });
  },

  /**
   * 更新VIP信息
   */
  updateVipInfo: function(plan) {
    try {
      // 计算到期时间
      const now = new Date();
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
      
      // 保存到本地存储
      wx.setStorageSync('vipInfo', vipInfo);
      
      // 通知其他页面更新
      const pages = getCurrentPages();
      if (pages.length > 1) {
        const prevPage = pages[pages.length - 2];
        if (prevPage && prevPage.route === 'pages/profile/profile') {
          prevPage.getVipInfo && prevPage.getVipInfo();
        }
      }
      
    } catch (error) {
      console.error('更新VIP信息失败：', error);
    }
  },

  /**
   * 页面分享
   */
  onShareAppMessage: function() {
    return {
      title: '开通VIP享受更多优惠',
      path: '/pages/vip/index',
      imageUrl: '/images/vip-banner.jpg'
    };
  }
});