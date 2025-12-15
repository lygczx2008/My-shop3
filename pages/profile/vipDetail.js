// vipDetail.js - VIP详情页逻辑
Page({
  data: {
    // VIP相关数据
    vipInfo: {
      // 当前会员状态
      currentLevel: 1, // 1: 普通会员, 2: 银卡会员, 3: 金卡会员, 4: 钻石会员
      vipName: '普通会员',
      expireDate: '',
      isVip: false,
      
      // 会员等级说明
      levels: [
        { level: 1, name: '普通会员', desc: '注册即可享受的基础权益', icon: 'info' },
        { level: 2, name: '银卡会员', desc: '月度会员，享受银卡专属优惠', icon: 'success' },
        { level: 3, name: '金卡会员', desc: '季度会员，享受金卡专属优惠', icon: 'info' },
        { level: 4, name: '钻石会员', desc: '年度会员，享受钻石专属优惠', icon: 'success' }
      ],
      
      // VIP权益
      benefits: [
        { name: '购物折扣', desc: '银卡9.5折，金卡9折，钻石8.5折', icon: 'success' },
        { name: '专属优惠券', desc: '每月领取专属优惠券', icon: 'info' },
        { name: '免运费', desc: '钻石会员全场免运费', icon: 'location' },
        { name: '专属客服', desc: '优先接入专属客服', icon: 'success' },
        { name: '生日特权', desc: '生日当月享受双倍积分', icon: 'info' },
        { name: '专属活动', desc: '参加VIP专属活动', icon: 'success' },
        { name: '积分翻倍', desc: '购物积分翻倍', icon: 'info' },
        { name: '新品优先购', desc: '新品优先购买权', icon: 'success' }
      ],
      
      // 价格方案
      pricePlans: [
        { level: 2, name: '银卡会员', price: 19.9, duration: '1个月', originalPrice: 29.9, benefits: ['9.5折优惠', '每月20元优惠券', '专属客服'] },
        { level: 3, name: '金卡会员', price: 49.9, duration: '3个月', originalPrice: 89.9, benefits: ['9折优惠', '每月30元优惠券', '专属客服', '生日特权'] },
        { level: 4, name: '钻石会员', price: 149.9, duration: '12个月', originalPrice: 359.9, benefits: ['8.5折优惠', '每月50元优惠券', '全场免运费', '专属客服', '生日特权', '积分翻倍'] }
      ]
    }
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: function (options) {
    console.log('VIP详情页加载');
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow: function () {
    console.log('VIP详情页显示');
    
    // 获取VIP信息
    this.getVipInfo();
  },

  /**
   * 获取VIP信息
   */
  getVipInfo: function() {
    try {
      // 首先检查本地存储是否已有VIP信息
      const localVipInfo = wx.getStorageSync('vipInfo');
      if (localVipInfo) {
        // 本地已有VIP信息，直接使用
        this.setData({
          vipInfo: {
            ...this.data.vipInfo,
            ...localVipInfo
          }
        });
        return;
      }
      
      // 从本地存储获取用户信息
      const userInfo = wx.getStorageSync('userInfo');
      
      // 检查是否为本地临时用户或云开发不可用
      if (userInfo?.isLocalUser || !wx.cloud) {
        // 本地用户且无本地VIP信息，使用默认值
        return;
      }
      
      // 在线用户且无本地VIP信息，从后端获取VIP信息
      this.getVipInfoFromServer(userInfo);
    } catch (error) {
      console.error('获取VIP信息失败:', error);
      // 出错时使用本地存储
      this.getVipInfoFromLocal();
    }
  },
  
  /**
   * 从本地存储获取VIP信息
   */
  getVipInfoFromLocal: function() {
    try {
      const vipInfo = wx.getStorageSync('vipInfo');
      if (vipInfo) {
        this.setData({
          vipInfo: {
            ...this.data.vipInfo,
            ...vipInfo
          }
        });
      }
    } catch (error) {
      console.error('从本地获取VIP信息失败:', error);
    }
  },
  
  /**
   * 从后端服务器获取VIP信息
   */
  getVipInfoFromServer: function(userInfo) {
    try {
      const db = wx.cloud.database();
      const userId = userInfo.openId;
      
      // 从数据库获取用户VIP信息
      db.collection('users').where({
        openId: userId
      }).get().then(res => {
        if (res.data && res.data.length > 0) {
          const userData = res.data[0];
          const vipInfoFromServer = {
            currentLevel: userData.vipLevel || 1,
            vipName: this.getVipNameByLevel(userData.vipLevel || 1),
            expireDate: userData.vipExpireDate || '',
            isVip: userData.vipLevel > 1 && (!userData.vipExpireDate || new Date(userData.vipExpireDate) > new Date())
          };
          
          // 保存VIP信息到本地存储
          wx.setStorageSync('vipInfo', vipInfoFromServer);
          
          // 更新页面数据
          this.setData({
            vipInfo: {
              ...this.data.vipInfo,
              ...vipInfoFromServer
            }
          });
        }
      }).catch(err => {
        console.error('从数据库获取VIP信息失败:', err);
        // 捕获数据库集合不存在的错误
        if (err.errCode === -502005 || err.errMsg.includes('collection not exists')) {
          console.warn('数据库集合不存在，使用本地存储');
        }
        this.getVipInfoFromLocal();
      });
    } catch (error) {
      console.error('从服务器获取VIP信息异常:', error);
      // 异常时使用本地存储
      this.getVipInfoFromLocal();
    }
  },
  
  /**
   * 根据会员等级获取会员名称
   */
  getVipNameByLevel: function(level) {
    const levelMap = {
      1: '普通会员',
      2: '银卡会员',
      3: '金卡会员',
      4: '钻石会员'
    };
    return levelMap[level] || '普通会员';
  },

  /**
   * 返回上一页
   */
  navigateBack: function() {
    wx.navigateBack();
  },

  /**
   * 开通/续费VIP
   */
  openVip: function(e) {
    const level = e.currentTarget.dataset.level || 2;
    const vipInfo = this.data.vipInfo;
    const pricePlan = vipInfo.pricePlans.find(plan => plan.level === level);
    
    if (!pricePlan) {
      wx.showToast({
        title: '价格方案不存在',
        icon: 'none'
      });
      return;
    }
    
    // 显示确认购买对话框
    wx.showModal({
      title: '开通VIP',
      content: `确定要开通${pricePlan.name}吗？\n价格：¥${pricePlan.price}（原价¥${pricePlan.originalPrice}）\n有效期：${pricePlan.duration}`,
      confirmText: '确定',
      confirmColor: '#FF4400',
      success: (res) => {
        if (res.confirm) {
          this.doOpenVip(level, pricePlan);
        }
      }
    });
  },

  /**
   * 执行开通/续费VIP操作
   */
  doOpenVip: function(level, pricePlan) {
    try {
      wx.showLoading({
        title: '处理中...',
        mask: true
      });
      
      // 计算到期时间
      const now = new Date();
      let expireDate;
      if (pricePlan.duration.includes('1个月')) {
        expireDate = new Date(now.getFullYear(), now.getMonth() + 1, now.getDate());
      } else if (pricePlan.duration.includes('3个月')) {
        expireDate = new Date(now.getFullYear(), now.getMonth() + 3, now.getDate());
      } else if (pricePlan.duration.includes('12个月')) {
        expireDate = new Date(now.getFullYear() + 1, now.getMonth(), now.getDate());
      } else {
        expireDate = new Date(now.getFullYear(), now.getMonth() + 1, now.getDate());
      }
      
      const expireDateStr = expireDate.toISOString().split('T')[0];
      const vipName = pricePlan.name;
      const isVip = level > 1;
      
      const vipInfo = {
        currentLevel: level,
        vipName: vipName,
        expireDate: expireDateStr,
        isVip: isVip
      };
      
      // 从本地存储获取用户信息
      const userInfo = wx.getStorageSync('userInfo');
      
      // 检查是否为本地临时用户或云开发不可用
      if (userInfo?.isLocalUser || !wx.cloud) {
        // 本地用户，只保存到本地存储
        this.saveVipInfoLocally(vipInfo);
      } else {
        // 在线用户，同步到后端服务器
        this.saveVipInfoToServer(vipInfo, expireDateStr, userInfo);
      }
      
    } catch (error) {
      console.error('开通VIP失败:', error);
      wx.hideLoading();
      wx.showToast({
        title: '开通失败，请重试',
        icon: 'none'
      });
    }
  },
  
  /**
   * 本地保存VIP信息
   */
  saveVipInfoLocally: function(vipInfo) {
    try {
      // 保存VIP信息到本地存储
      wx.setStorageSync('vipInfo', vipInfo);
      
      // 更新页面数据
      this.setData({
        vipInfo: {
          ...this.data.vipInfo,
          ...vipInfo
        }
      });
      
      wx.hideLoading();
      wx.showToast({
        title: '开通成功',
        icon: 'success'
      });
      
      // 延迟返回上一页
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    } catch (error) {
      console.error('本地保存VIP信息失败:', error);
      wx.hideLoading();
      wx.showToast({
        title: '开通失败，请重试',
        icon: 'none'
      });
    }
  },
  
  /**
   * 将VIP信息同步到后端服务器
   */
  saveVipInfoToServer: function(vipInfo, expireDateStr, userInfo) {
    try {
      const db = wx.cloud.database();
      const userId = userInfo.openId;
      
      // 更新数据库中的用户VIP信息
      db.collection('users').where({
        openId: userId
      }).get().then(res => {
        if (res.data && res.data.length > 0) {
          // 更新现有用户
          db.collection('users').doc(res.data[0]._id).update({
            data: {
              vipLevel: vipInfo.currentLevel,
              vipExpireDate: expireDateStr,
              updateTime: db.serverDate()
            }
          }).then(() => {
            // 更新成功后保存到本地
            this.saveVipInfoLocally(vipInfo);
          }).catch(err => {
            console.error('更新数据库VIP信息失败:', err);
            // 捕获数据库集合不存在的错误
            if (err.errCode === -502005 || err.errMsg.includes('collection not exists')) {
              console.warn('数据库集合不存在，仅保存到本地');
              this.saveVipInfoLocally(vipInfo);
            } else {
              wx.hideLoading();
              wx.showToast({
                title: '开通失败，请重试',
                icon: 'none'
              });
            }
          });
        } else {
          // 创建新用户记录
          db.collection('users').add({
            data: {
              openId: userId,
              nickName: userInfo.nickName,
              avatarUrl: userInfo.avatarUrl,
              vipLevel: vipInfo.currentLevel,
              vipExpireDate: expireDateStr,
              totalOrders: 0,
              totalAmount: 0,
              createTime: db.serverDate(),
              updateTime: db.serverDate(),
              lastLoginTime: db.serverDate()
            }
          }).then(() => {
            // 创建成功后保存到本地
            this.saveVipInfoLocally(vipInfo);
          }).catch(err => {
            console.error('创建用户记录失败:', err);
            // 捕获数据库集合不存在的错误
            if (err.errCode === -502005 || err.errMsg.includes('collection not exists')) {
              console.warn('数据库集合不存在，仅保存到本地');
              this.saveVipInfoLocally(vipInfo);
            } else {
              wx.hideLoading();
              wx.showToast({
                title: '开通失败，请重试',
                icon: 'none'
              });
            }
          });
        }
      }).catch(err => {
        console.error('查询用户记录失败:', err);
        // 捕获数据库集合不存在的错误
        if (err.errCode === -502005 || err.errMsg.includes('collection not exists')) {
          console.warn('数据库集合不存在，仅保存到本地');
          this.saveVipInfoLocally(vipInfo);
        } else {
          wx.hideLoading();
          wx.showToast({
            title: '开通失败，请重试',
            icon: 'none'
          });
        }
      });
    } catch (error) {
      console.error('同步VIP信息到服务器失败:', error);
      // 异常时仅保存到本地
      this.saveVipInfoLocally(vipInfo);
    }
  }
});
