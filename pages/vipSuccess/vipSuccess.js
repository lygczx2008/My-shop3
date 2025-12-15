// VIP开通成功页面逻辑
Page({
  data: {
    vipPlan: null,
    expireDate: ''
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: function (options) {
    console.log('VIP成功页面加载');
    
    // 获取传入的套餐信息
    try {
      const planData = options.plan ? JSON.parse(decodeURIComponent(options.plan)) : null;
      
      if (planData) {
        // 计算到期时间
        const now = new Date();
        let expireDate;
        
        if (planData.duration === '月') {
          expireDate = new Date(now.getFullYear(), now.getMonth() + 1, now.getDate());
        } else if (planData.duration === '季度') {
          expireDate = new Date(now.getFullYear(), now.getMonth() + 3, now.getDate());
        } else if (planData.duration === '年') {
          expireDate = new Date(now.getFullYear() + 1, now.getMonth(), now.getDate());
        }
        
        const expireDateStr = expireDate.toLocaleDateString('zh-CN', {
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        });
        
        this.setData({
          vipPlan: planData,
          expireDate: expireDateStr
        });
        
        // 添加震动反馈
        try {
          wx.vibrateShort({
            type: 'medium'
          });
        } catch (e) {
          // 忽略震动错误
        }
        
        // 更新全局VIP信息
        this.updateGlobalVipInfo(planData, expireDate);
      } else {
        wx.showToast({
          title: '套餐信息错误',
          icon: 'none'
        });
        setTimeout(() => {
          wx.navigateBack();
        }, 2000);
      }
    } catch (error) {
      console.error('解析套餐信息失败：', error);
      wx.showToast({
        title: '数据解析失败',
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
    console.log('VIP成功页面显示');
  },

  /**
   * 更新全局VIP信息
   */
  updateGlobalVipInfo: function(plan, expireDate) {
    try {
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
      
      console.log('全局VIP信息已更新：', vipInfo);
    } catch (error) {
      console.error('更新全局VIP信息失败：', error);
    }
  },

  /**
   * 去购物
   */
  goToShopping: function() {
    // 添加震动反馈
    try {
      wx.vibrateShort({
        type: 'light'
      });
    } catch (e) {
      // 忽略震动反馈
    }
    
    // 跳转到首页
    wx.switchTab({
      url: '/pages/index/index'
    });
  },

  /**
   * 查看权益详情
   */
  viewBenefits: function() {
    // 添加震动反馈
    try {
      wx.vibrateShort({
        type: 'light'
      });
    } catch (e) {
      // 忽略震动反馈
    }
    
    // 显示权益详情弹窗
    wx.showModal({
      title: 'VIP专属权益',
      content: '1. 购物折扣：享受专属会员折扣\n2. 专属优惠券：每月领取专属优惠券\n3. 免运费特权：钻石会员全场免运费\n4. 专属客服：优先接入专属客服\n5. 生日特权：生日当月享受双倍积分',
      showCancel: false,
      confirmText: '我知道了',
      confirmColor: '#FF4400'
    });
  },

  /**
   * 页面分享
   */
  onShareAppMessage: function() {
    return {
      title: `我开通了${this.data.vipPlan ? this.data.vipPlan.name : 'VIP'}会员`,
      path: '/pages/vip/index',
      imageUrl: '/images/vip-success-share.jpg'
    };
  },

  /**
   * 页面返回
   */
  onUnload: function() {
    console.log('VIP成功页面卸载');
  }
});