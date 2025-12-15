// profile.js - 个人中心页逻辑
const { smartNavigate, safeNavigateTo, safeSwitchTab, safeNavigateBack } = require('../../utils/routerUtils');

Page({
  data: {
    // 用户信息
    userInfo: null,
    userId: '',
    
    // 管理员状态
    isAdmin: false,
    
    // 订单统计
    orderStats: {
      pending: 0,
      paid: 0,
      shipped: 0,
      completed: 0
    },
    
    // VIP相关数据
    vipInfo: {
      // 当前会员状态
      currentLevel: 1, // 1: 普通会员, 2: 银卡会员, 3: 金卡会员, 4: 钻石会员
      vipName: '普通会员',
      expireDate: '',
      isVip: false,
      
      // 会员等级说明
      levels: [
        { level: 1, name: '普通会员', desc: '注册即可享受的基础权益' },
        { level: 2, name: '银卡会员', desc: '月度会员，享受银卡专属优惠' },
        { level: 3, name: '金卡会员', desc: '季度会员，享受金卡专属优惠' },
        { level: 4, name: '钻石会员', desc: '年度会员，享受钻石专属优惠' }
      ],
      
      // VIP权益
      benefits: [
        { name: '购物折扣', desc: '银卡9.5折，金卡9折，钻石8.5折', icon: 'success' },
        { name: '专属优惠券', desc: '每月领取专属优惠券', icon: 'info' },
        { name: '免运费', desc: '钻石会员全场免运费', icon: 'location' },
        { name: '专属客服', desc: '优先接入专属客服', icon: 'success' },
        { name: '生日特权', desc: '生日当月享受双倍积分', icon: 'info' }
      ],
      
      // 价格方案
      pricePlans: [
        { level: 2, name: '银卡会员', price: 19.9, duration: '1个月', originalPrice: 29.9 },
        { level: 3, name: '金卡会员', price: 49.9, duration: '3个月', originalPrice: 89.9 },
        { level: 4, name: '钻石会员', price: 149.9, duration: '12个月', originalPrice: 359.9 }
      ]
    }
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: function (options) {
    console.log('个人中心页加载');
    
    // 云开发环境已在app.js中初始化
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow: async function () {
    console.log('个人中心页显示');
    
    // 强制检查登录状态，确保用户信息有效
    this.validateLoginStatus();
    
    // 获取用户信息
    this.getUserInfo();
    
    // 加载订单统计
    this.loadOrderStats();
    
    // 检查用户是否为管理员
    await this.checkAdminStatus();
  },
  
  /**
   * 验证登录状态，确保用户信息有效
   */
  validateLoginStatus: function() {
    const userInfo = wx.getStorageSync('userInfo');
    
    // 检查用户信息的有效性，确保包含必要的字段
    const isValidUserInfo = userInfo && userInfo.openId && userInfo.nickName;
    
    // 如果用户信息无效，清除本地存储和全局状态
    if (!isValidUserInfo) {
      wx.removeStorageSync('userInfo');
      wx.removeStorageSync('vipInfo');
      
      // 更新全局状态
      const app = getApp();
      app.clearUserInfo();
    }
  },

  /**
   * 获取用户信息
   */
  getUserInfo: function() {
    const app = getApp();
    const userInfo = wx.getStorageSync('userInfo');
    
    // 检查用户信息的有效性，确保包含必要的字段
    const isValidUserInfo = userInfo && userInfo.openId && userInfo.nickName;
    
    if (isValidUserInfo) {
      // 确保头像URL有效
      if (userInfo.avatarUrl && userInfo.avatarUrl.includes('/images/default-avatar.png')) {
        // 使用app中的默认头像
        userInfo.avatarUrl = app.getDefaultImage('avatar');
      }
      
      this.setData({
        userInfo: userInfo,
        userId: userInfo.openId ? userInfo.openId.substring(0, 8) : ''
      });
      
      // 获取VIP信息
      this.getVipInfo();
    } else {
      this.setData({
        userInfo: null,
        userId: ''
      });
    }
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
      
      // 检查是否为本地临时用户或云开发不可用
      if (this.data.userInfo?.isLocalUser || !wx.cloud) {
        // 本地用户且无本地VIP信息，使用默认值
        this.setDefaultVipInfo();
        return;
      }
      
      // 在线用户且无本地VIP信息，从后端获取VIP信息
      this.getVipInfoFromServer();
    } catch (error) {
      console.error('获取VIP信息失败:', error);
      // 出错时使用本地存储或默认值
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
      } else {
        this.setDefaultVipInfo();
      }
    } catch (error) {
      console.error('从本地获取VIP信息失败:', error);
      this.setDefaultVipInfo();
    }
  },
  
  /**
   * 从后端服务器获取VIP信息
   */
  getVipInfoFromServer: function() {
    try {
      const db = wx.cloud.database();
      const userId = this.data.userInfo.openId;
      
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
        } else {
          // 没有找到用户记录，使用默认VIP信息
          this.setDefaultVipInfo();
        }
      }).catch(err => {
        // 捕获数据库集合不存在的错误，使用本地存储或默认值
        if (err.errCode === -502005 || err.errMsg.includes('collection not exists')) {
          console.warn('数据库集合不存在，使用本地存储或默认值');
        } else {
          console.error('从数据库获取VIP信息失败:', err);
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
   * 设置默认VIP信息
   */
  setDefaultVipInfo: function() {
    const defaultVipInfo = {
      currentLevel: 1,
      vipName: '普通会员',
      expireDate: '',
      isVip: false
    };
    this.setData({
      vipInfo: {
        ...this.data.vipInfo,
        ...defaultVipInfo
      }
    });
  },
  
  /**
   * 跳转到VIP详情页
   */
  goToVipDetail: function() {
    try {
      safeNavigateTo('vipDetail').catch(err => {
        console.error('跳转VIP详情页失败:', err);
        // 检查是否是因为页面不存在
        if (err.errMsg && err.errMsg.includes('page is not found')) {
          wx.showToast({
            title: 'VIP页面正在建设中，敬请期待',
            icon: 'none',
            duration: 2000
          });
        } else {
          wx.showToast({
            title: '跳转失败，请重试',
            icon: 'none',
            duration: 2000
          });
        }
      });
    } catch (error) {
      console.error('跳转VIP详情页异常:', error);
      wx.showToast({
        title: '跳转失败，请重试',
        icon: 'none',
        duration: 2000
      });
    }
  },
  
  /**
   * 开通/续费VIP
   */
  openVip: function(e) {
    if (!this.data.userInfo) {
      this.showLoginTip();
      return;
    }
    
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
      
      // 检查是否为本地临时用户或云开发不可用
      if (this.data.userInfo?.isLocalUser || !wx.cloud) {
        // 本地用户，只保存到本地存储
        this.saveVipInfoLocally(vipInfo);
      } else {
        // 在线用户，同步到后端服务器
        this.saveVipInfoToServer(vipInfo, expireDateStr);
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
  saveVipInfoToServer: function(vipInfo, expireDateStr) {
    try {
      const db = wx.cloud.database();
      const userId = this.data.userInfo.openId;
      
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
              nickName: this.data.userInfo.nickName,
              avatarUrl: this.data.userInfo.avatarUrl,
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
  },

  /**
   * 处理登录按钮点击事件
   */
  onLoginClick: function() {
    console.log('登录按钮点击');
    
    // 显示加载提示
    wx.showLoading({
      title: '登录中...',
      mask: true
    });
    
    // 无论云开发是否可用，都使用本地模拟登录确保可靠性
    setTimeout(() => {
      const app = getApp();
      
      // 隐藏加载提示
      wx.hideLoading();
      
      // 显示登录成功提示
      wx.showToast({
        title: '登录成功',
        icon: 'success',
        duration: 1500
      });
      
      // 使用随机生成的模拟数据，确保每次登录ID唯一
      const mockUserInfo = {
        nickName: '微信用户',
        avatarUrl: app.getDefaultImage('avatar'),
        openId: 'mock_openid_' + Math.random().toString(36).substr(2, 9),
        unionid: '',
        gender: 0,
        city: '',
        province: '',
        country: '',
        language: 'zh_CN'
      };
      
      // 保存用户信息到全局和本地存储
      app.setUserInfo(mockUserInfo);
      
      // 更新页面数据
      this.setData({
        userInfo: mockUserInfo,
        userId: mockUserInfo.openId.substring(0, 8)
      });
    }, 500);
  },

  /**
   * 获取用户OpenID
   */
  getUserOpenId: function(userInfo) {
    const app = getApp();
    
    // 在没有云开发或云开发不可用的情况下，直接使用本地登录
    console.warn('当前环境不支持云开发或云开发不可用，使用本地登录方式');
    this.handleLoginWithoutCloud(userInfo);
    return;
    
    // 以下是云函数调用逻辑，目前暂时禁用，直接使用本地登录
    /*
    // 检查是否支持云开发或云开发是否可用
    if (!wx.cloud || !app.globalData.cloudAvailable) {
      console.warn('当前环境不支持云开发或云开发不可用');
      this.handleLoginWithoutCloud(userInfo);
      return;
    }
    
    // 使用async/await方式调用云函数，提高可读性和错误处理
    const callCloudFunction = async () => {
      try {
        console.log('开始调用云函数login');
        
        // 直接使用对象字面量调用，避免参数传递问题
        console.log('调用wx.cloud.callFunction({ name: "login", data: {} })');
        
        const res = await wx.cloud.callFunction({
          name: 'login',
          data: {}
        });
        
        console.log('云函数调用结果：', res);
        
        // 更灵活地从返回结果中提取openid
        const openId = res.result?.openid || res.result?.data?.openId || res.result?.OPENID || res.result?.openId;
        
        if (!openId) {
          console.error('获取OpenID失败：未返回openid', res);
          this.handleLoginWithoutCloud(userInfo);
          return;
        }
        
        const completeUserInfo = {
          ...userInfo,
          openId: openId,
          createTime: new Date()
        };
        
        // 保存到本地存储
        wx.setStorageSync('userInfo', completeUserInfo);
        
        // 更新页面状态
        this.setData({
          userInfo: completeUserInfo,
          userId: openId.substring(0, 8)
        });
        
        // 更新全局用户信息
        if (app.setUserInfo) {
          app.setUserInfo(completeUserInfo);
        }
        
        // 保存到数据库
        this.saveUserInfoToDb(completeUserInfo);
        
        wx.showToast({
          title: '登录成功',
          icon: 'success'
        });
        
      } catch (err) {
        console.error('获取OpenID失败：', err);
        
        // 检查错误类型，提供更友好的提示
        let errorMsg = '登录成功但无法连接云端';
        if (err.errCode === -501000) {
          errorMsg = '云函数调用失败，请检查网络或稍后重试';
        } else if (err.errCode === -502000) {
          errorMsg = '云函数不存在或未部署';
        } else if (err.errMsg && err.errMsg.includes('FunctionName parameter could not be found')) {
          errorMsg = '云函数调用失败：FunctionName参数错误';
          console.error('云函数调用失败：FunctionName参数错误，请检查云函数名称是否正确');
        }
        
        wx.showToast({
          title: errorMsg,
          icon: 'none',
          duration: 2000
        });
        
        // 在没有云开发的情况下仍然允许用户使用基本功能
        this.handleLoginWithoutCloud(userInfo);
      }
    };
    
    callCloudFunction();
    */
  },
  
  /**
   * 在没有云开发的情况下处理登录
   */
  handleLoginWithoutCloud: function(userInfo) {
    const app = getApp();
    // 为用户生成一个临时ID
    const tempId = 'temp_' + new Date().getTime();
    
    // 确保头像URL有效
    if (userInfo.avatarUrl && userInfo.avatarUrl.includes('/images/')) {
      userInfo.avatarUrl = app.getDefaultImage('avatar');
    }
    
    const tempUserInfo = {
      ...userInfo,
      openId: tempId,
      isLocalUser: true,
      createTime: new Date()
    };
    
    // 保存到本地存储
    wx.setStorageSync('userInfo', tempUserInfo);
    
    // 更新页面状态
    this.setData({
      userInfo: tempUserInfo,
      userId: tempId.substring(0, 8)
    });
  },

  /**
   * 保存用户信息到数据库
   */
  saveUserInfoToDb: function(userInfo) {
  },
  
  /**
   * 检查用户是否为管理员
   */
  async checkAdminStatus() {
    try {
      // 动态导入管理员验证工具
      const { checkAdminAuth } = require('../../utils/adminAuth');
      const authResult = await checkAdminAuth();
      
      this.setData({
        isAdmin: authResult.isAdmin
      });
      
      console.log('管理员状态检查完成：', authResult.isAdmin ? '是管理员' : '不是管理员');
    } catch (error) {
      console.error('检查管理员状态失败：', error);
      this.setData({
        isAdmin: false
      });
    }
  },
  
  /**
   * 跳转到商品管理主页
   */
  goToAdminIndex() {
    try {
      wx.navigateTo({
        url: '/pages/admin/index/index'
      });
    } catch (error) {
      console.error('跳转商品管理主页失败：', error);
      wx.showToast({
        title: '跳转失败，请重试',
        icon: 'none'
      });
    }
  },
  
  /**
   * 跳转到轮播图管理页面
   */
  goToCarouselManagement() {
    try {
      wx.navigateTo({
        url: '/pages/admin/carouselManagement/carouselManagement'
      });
    } catch (error) {
      console.error('跳转轮播图管理页面失败：', error);
      wx.showToast({
        title: '跳转失败，请重试',
        icon: 'none'
      });
    }
  },

  /**
   * 跳转到主页轮播图列表
   */
  goToMainCarouselList() {
    try {
      wx.navigateTo({
        url: '/pages/admin/carouselManagement/mainCarouselList'
      });
    } catch (error) {
      console.error('跳转主页轮播图列表失败：', error);
      wx.showToast({
        title: '跳转失败，请重试',
        icon: 'none'
      });
    }
  },

  /**
   * 新增轮播图
   */
  addMainCarousel() {
    try {
      wx.navigateTo({
        url: '/pages/admin/carouselManagement/editMainCarousel'
      });
    } catch (error) {
      console.error('新增轮播图失败：', error);
      wx.showToast({
        title: '跳转失败，请重试',
        icon: 'none'
      });
    }
  },

  /**
   * 跳转到商品选择页面
   */
  goToProductSelect() {
    try {
      wx.navigateTo({
        url: '/pages/admin/carouselManagement/productSelect'
      });
    } catch (error) {
      console.error('跳转商品选择页面失败：', error);
      wx.showToast({
        title: '跳转失败，请重试',
        icon: 'none'
      });
    }
  },

  /**
   * 阻止事件冒泡
   */
  stopPropagation(e) {
    e.stopPropagation();
  },

  /**
   * 加载订单统计
   */
  loadOrderStats: function() {
    if (!this.data.userInfo) {
      return;
    }
    
    // 检查是否为本地临时用户或云开发不可用
    const app = getApp();
    if (this.data.userInfo.isLocalUser || !wx.cloud || !app.globalData.cloudAvailable) {
      // 本地用户或云开发不可用，显示0订单
      this.setData({
        orderStats: {
          pending: 0,
          paid: 0,
          shipped: 0,
          completed: 0
        }
      });
      return;
    }
    
    try {
      const db = wx.cloud.database();
      const userId = this.data.userInfo.openId;
      
      Promise.all([
        this.getOrderCount(db, userId, 'pending'),
        this.getOrderCount(db, userId, 'paid'),
        this.getOrderCount(db, userId, 'shipped'),
        this.getOrderCount(db, userId, 'completed')
      ]).then(counts => {
        this.setData({
          orderStats: {
            pending: counts[0],
            paid: counts[1],
            shipped: counts[2],
            completed: counts[3]
          }
        });
      }).catch(err => {
        console.error('加载订单统计失败：', err);
        // 出错时显示0订单
        this.setData({
          orderStats: {
            pending: 0,
            paid: 0,
            shipped: 0,
            completed: 0
          }
        });
      });
    } catch (error) {
      console.error('加载订单统计异常：', error);
      // 异常时显示0订单
      this.setData({
        orderStats: {
          pending: 0,
          paid: 0,
          shipped: 0,
          completed: 0
        }
      });
    }
  },

  /**
   * 获取订单数量
   */
  getOrderCount: function(db, userId, status) {
    return new Promise((resolve) => {
      try {
        db.collection('orders')
          .where({
            userId: userId,
            status: status
          })
          .count()
          .then(res => {
            resolve(res.total);
          })
          .catch(err => {
            // 数据库集合不存在或其他错误时返回0订单，避免控制台输出大量错误信息
            resolve(0);
          });
      } catch (error) {
        // 异常情况下也返回0
        resolve(0);
      }
    });
  },

  /**
   * 跳转到个人资料页
   */
  goToProfile: function() {
    if (!this.data.userInfo) {
      this.showLoginTip();
      return;
    }
    
    safeNavigateTo('/pages/profile/profileEdit');
  },

  /**
   * 跳转到订单页
   */
  goToOrders: function(e) {
    const tab = e.currentTarget.dataset.tab || 'all';
    safeNavigateTo(`/pages/orders/orders?tab=${tab}`);
  },

  /**
   * 跳转到收货地址页
   */
  goToAddresses: function() {
    if (!this.data.userInfo) {
      this.showLoginTip();
      return;
    }
    
    safeNavigateTo('/pages/address/addressList');
  },

  /**
   * 跳转到优惠券页
   */
  goToCoupons: function() {
    if (!this.data.userInfo) {
      this.showLoginTip();
      return;
    }
    
    safeNavigateTo('/pages/coupon/couponList').catch(err => {
      console.error('跳转优惠券页失败:', err);
      wx.showToast({
        title: '优惠券功能正在建设中',
        icon: 'none',
        duration: 2000
      });
    });
  },

  /**
   * 跳转到收藏页
   */
  goToFavorites: function() {
    if (!this.data.userInfo) {
      this.showLoginTip();
      return;
    }
    
    safeNavigateTo('/pages/favorites/favorites').catch(err => {
      console.error('跳转收藏页失败:', err);
      wx.showToast({
        title: '收藏功能正在建设中',
        icon: 'none',
        duration: 2000
      });
    });
  },

  /**
   * 跳转到评价页
   */
  goToReviews: function() {
    if (!this.data.userInfo) {
      this.showLoginTip();
      return;
    }
    
    safeNavigateTo('/pages/reviews/myReviews').catch(err => {
      console.error('跳转评价页失败:', err);
      wx.showToast({
        title: '评价功能正在建设中',
        icon: 'none',
        duration: 2000
      });
    });
  },

  /**
   * 联系客服
   */
  contactService: function() {
    // 跳转到客服聊天页面，传递上下文信息
    const url = `/pages/chat/chat?source=profile&sourceType=online_service&timestamp=${Date.now()}`;
    safeNavigateTo(url).catch(err => {
      console.error('跳转到客服聊天页面失败：', err);
      wx.showToast({
        title: '客服功能暂时不可用',
        icon: 'none'
      });
    });
  },

  /**
   * 拨打客服电话
   */
  makePhoneCall: function() {
    wx.makePhoneCall({
      phoneNumber: '400-123-4567'
    });
  },

  /**
   * 跳转到关于我们页
   */
  goToAbout: function() {
    safeNavigateTo('/pages/about/about').catch(err => {
      console.error('跳转到关于我们页失败:', err);
      wx.showToast({
        title: '关于我们功能正在建设中',
        icon: 'none',
        duration: 2000
      });
    });
  },

  /**
   * 跳转到帮助中心
   */
  goToHelp: function() {
    safeNavigateTo('/pages/help/help').catch(err => {
      console.error('跳转到帮助中心失败:', err);
      wx.showToast({
        title: '帮助中心功能正在建设中',
        icon: 'none',
        duration: 2000
      });
    });
  },

  /**
   * 跳转到隐私政策页
   */
  goToPrivacy: function() {
    safeNavigateTo('/pages/privacy/privacy').catch(err => {
      console.error('跳转到隐私政策页失败:', err);
      wx.showToast({
        title: '隐私政策功能正在建设中',
        icon: 'none',
        duration: 2000
      });
    });
  },

  /**
   * 跳转到用户协议页
   */
  goToAgreement: function() {
    safeNavigateTo('/pages/agreement/agreement').catch(err => {
      console.error('跳转到用户协议页失败:', err);
      wx.showToast({
        title: '用户协议功能正在建设中',
        icon: 'none',
        duration: 2000
      });
    });
  },

  /**
   * 退出登录
   */
  logout: function() {
    wx.showModal({
      title: '退出登录',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          this.doLogout();
        }
      }
    });
  },

  /**
   * 执行退出登录
   */
  doLogout: function() {
    // 清除本地用户信息
    wx.removeStorageSync('userInfo');
    
    // 清除全局状态
    const app = getApp();
    if (app && app.clearUserInfo) {
      app.clearUserInfo();
    }
    
    // 更新页面状态
    this.setData({
      userInfo: null,
      userId: '',
      orderStats: {
        pending: 0,
        paid: 0,
        shipped: 0,
        completed: 0
      }
    });
    
    wx.showToast({
      title: '已退出登录',
      icon: 'success'
    });
  },

  /**
   * 显示登录提示
   */
  showLoginTip: function() {
    wx.showModal({
      title: '提示',
      content: '请先登录',
      confirmText: '去登录',
      success: (res) => {
        if (res.confirm) {
          // 这里可以跳转到登录页
          this.getUserInfo();
        }
      }
    });
  },

  /**
   * 开通VIP按钮点击事件
   */
  toVipPage: function() {
    console.log('toVipPage函数被调用');
    
    // 首先确保用户已登录
    if (!this.data.userInfo) {
      this.showLoginTip();
      return;
    }
    
    // 显示加载状态
    wx.showLoading({
      title: '加载中...',
      mask: true
    });
    
    // 添加震动反馈提升用户体验
    try {
      wx.vibrateShort({
        type: 'light'
      });
    } catch (e) {
      // 忽略震动错误
    }
    
    // 直接跳转到VIP页面
    safeNavigateTo('/pages/vip/index', {
      success: () => {
        console.log("VIP页面跳转成功");
        wx.hideLoading();
      },
      fail: (err) => {
        console.error("VIP页面跳转失败：", err);
        wx.hideLoading();
        
        // 更智能的错误处理
        if (err.errMsg) {
          if (err.errMsg.includes('page is not found')) {
            wx.showModal({
              title: '功能提示',
              content: 'VIP功能正在建设中，敬请期待！\n敬请关注后续版本更新。',
              showCancel: false,
              confirmText: '我知道了',
              confirmColor: '#FF4400'
            });
          } else if (err.errMsg.includes('navigateTo:fail can not navigateTo a tabbar page')) {
            wx.showToast({
              title: '页面跳转配置错误',
              icon: 'none',
              duration: 2000
            });
          } else if (err.errMsg.includes('request:fail')) {
            wx.showToast({
              title: '网络连接异常，请检查网络',
              icon: 'none',
              duration: 2000
            });
          } else {
            wx.showToast({
              title: '跳转失败，请稍后重试',
              icon: 'none',
              duration: 2000
            });
          }
        } else {
          // 未知错误，显示通用提示
          wx.showToast({
            title: '服务暂时不可用',
            icon: 'none',
            duration: 2000
          });
        }
      }
    });
  }
});