// 优惠券列表页面逻辑
const { safeNavigateTo } = require('../../utils/routerUtils');

Page({
  data: {
    // 当前定位信息
    currentLocation: '',
    // 定位坐标
    location: {
      latitude: 0,
      longitude: 0
    },
    // 优惠券数据
    allCoupons: [],
    // 可用优惠券
    availableCoupons: [],
    // 已过期优惠券
    expiredCoupons: []
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: function (options) {
    // 获取定位信息
    this.getUserLocation();
    // 初始化优惠券数据
    this.initCouponData();
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow: function () {
    // 如果已获取定位，刷新优惠券列表
    if (this.data.currentLocation) {
      this.filterCouponsByLocation();
    }
  },

  /**
   * 获取用户位置
   */
  getUserLocation: function () {
    const that = this;
    
    // 检查是否支持定位
    wx.getSystemInfo({
      success: (res) => {
        if (res.locationEnabled) {
          // 请求位置权限
          wx.authorize({
            scope: 'scope.userLocation',
            success: () => {
              // 调用定位API
              that.getLocation();
            },
            fail: () => {
              // 用户拒绝授权，提示开启
              wx.showModal({
                title: '位置权限',
                content: '需要您的位置信息来获取附近优惠券',
                confirmText: '去开启',
                success: (modalRes) => {
                  if (modalRes.confirm) {
                    // 打开设置页面
                    wx.openSetting({
                      success: (settingRes) => {
                        if (settingRes.authSetting['scope.userLocation']) {
                          that.getLocation();
                        } else {
                          that.setData({
                            currentLocation: '定位未授权'
                          });
                        }
                      }
                    });
                  } else {
                    that.setData({
                      currentLocation: '定位未授权'
                    });
                  }
                }
              });
            }
          });
        } else {
          // 系统定位已关闭
          that.setData({
            currentLocation: '系统定位已关闭'
          });
        }
      }
    });
  },

  /**
   * 调用getLocation获取位置
   */
  getLocation: function () {
    const that = this;
    
    wx.showLoading({
      title: '获取位置中...',
      mask: true
    });
    
    wx.getLocation({
      type: 'gcj02',
      altitude: false,
      success: (res) => {
        const latitude = res.latitude;
        const longitude = res.longitude;
        
        that.setData({
          location: {
            latitude,
            longitude
          }
        });
        
        // 调用逆地理编码获取地址
        that.getAddressFromCoords(latitude, longitude);
      },
      fail: (err) => {
        console.error('获取位置失败:', err);
        wx.hideLoading();
        
        // 处理定位失败情况
        that.setData({
          currentLocation: '定位失败'
        });
        
        // 显示错误提示
        wx.showToast({
          title: '获取位置失败',
          icon: 'none'
        });
      }
    });
  },

  /**
   * 逆地理编码获取地址
   */
  getAddressFromCoords: function (latitude, longitude) {
    const that = this;
    
    // 使用腾讯地图API进行逆地理编码
    // 注意：实际项目中需要替换为自己的API Key
    const apiKey = 'YOUR_TENCENT_MAP_KEY';
    
    wx.request({
      url: `https://apis.map.qq.com/ws/geocoder/v1/?location=${latitude},${longitude}&key=${apiKey}`,
      success: (res) => {
        if (res.data.status === 0) {
          const address = res.data.result;
          const city = address.city || address.province;
          
          that.setData({
            currentLocation: city
          });
          
          // 根据位置筛选优惠券
          that.filterCouponsByLocation();
        } else {
          that.setData({
            currentLocation: '未知位置'
          });
        }
      },
      fail: (err) => {
        console.error('逆地理编码失败:', err);
        // 使用默认城市
        that.setData({
          currentLocation: '北京'
        });
        // 根据默认城市筛选优惠券
        that.filterCouponsByLocation();
      },
      complete: () => {
        wx.hideLoading();
      }
    });
  },

  /**
   * 初始化优惠券数据
   */
  initCouponData: function () {
    // 模拟优惠券数据
    const coupons = [
      {
        id: 1,
        name: '全场通用优惠券',
        desc: '全场商品通用，无使用限制',
        amount: 20,
        condition: 200,
        expireDate: '2025-12-31',
        city: '全国',
        type: 'general',
        status: 'available'
      },
      {
        id: 2,
        name: '北京专属优惠券',
        desc: '北京地区专享优惠券',
        amount: 30,
        condition: 300,
        expireDate: '2025-12-31',
        city: '北京',
        type: 'location',
        status: 'available'
      },
      {
        id: 3,
        name: '数码产品优惠券',
        desc: '数码产品专享，满500减50',
        amount: 50,
        condition: 500,
        expireDate: '2025-11-30',
        city: '全国',
        type: 'category',
        status: 'expired'
      },
      {
        id: 4,
        name: '上海专属优惠券',
        desc: '上海地区专享优惠券',
        amount: 25,
        condition: 250,
        expireDate: '2025-12-31',
        city: '上海',
        type: 'location',
        status: 'available'
      },
      {
        id: 5,
        name: '新用户专享优惠券',
        desc: '新用户注册专享，无门槛使用',
        amount: 10,
        condition: 0,
        expireDate: '2025-12-31',
        city: '全国',
        type: 'new_user',
        status: 'available'
      },
      {
        id: 6,
        name: '过期优惠券',
        desc: '已过期的优惠券示例',
        amount: 15,
        condition: 150,
        expireDate: '2025-10-31',
        city: '全国',
        type: 'general',
        status: 'expired'
      }
    ];
    
    this.setData({
      allCoupons: coupons
    });
  },

  /**
   * 根据位置筛选优惠券
   */
  filterCouponsByLocation: function () {
    let city = this.data.currentLocation;
    const coupons = this.data.allCoupons;
    const now = new Date();
    
    // 过滤可用优惠券和已过期优惠券
    const availableCoupons = [];
    const expiredCoupons = [];
    
    // 定位失败时的降级处理
    const isLocationFailed = ['定位未授权', '系统定位已关闭', '定位失败', '未知位置'].includes(city);
    
    coupons.forEach(coupon => {
      const expireDate = new Date(coupon.expireDate);
      
      // 检查是否过期
      if (expireDate > now) {
        // 检查是否匹配当前城市，定位失败时仅显示全国通用优惠券
        if (coupon.city === '全国' || (!isLocationFailed && coupon.city === city)) {
          availableCoupons.push(coupon);
        }
      } else {
        // 已过期优惠券
        expiredCoupons.push(coupon);
      }
    });
    
    this.setData({
      availableCoupons,
      expiredCoupons
    });
  },

  /**
   * 刷新定位信息
   */
  refreshLocation: function () {
    this.getUserLocation();
  },

  /**
   * 跳转到优惠券详情页
   */
  goToCouponDetail: function (e) {
    const coupon = e.currentTarget.dataset.coupon;
    safeNavigateTo(`/pages/coupon/couponDetail?id=${coupon.id}`);
  },

  /**
   * 模拟获取城市优惠券
   */
  getCityCoupons: function (city) {
    // 模拟根据城市获取优惠券
    // 实际项目中这里应该调用云函数或API获取真实数据
    return this.data.allCoupons.filter(coupon => {
      return coupon.city === '全国' || coupon.city === city;
    });
  }
});