// 优惠券详情页面逻辑
const { safeNavigateTo } = require('../../utils/routerUtils');

Page({
  data: {
    // 优惠券详情
    coupon: null,
    // 是否过期
    isExpired: false
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: function (options) {
    const couponId = options.id;
    if (couponId) {
      this.getCouponDetail(couponId);
    }
  },

  /**
   * 获取优惠券详情
   */
  getCouponDetail: function (id) {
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

    // 查找对应ID的优惠券
    const coupon = coupons.find(item => item.id === parseInt(id));
    
    if (coupon) {
      // 判断是否过期
      const now = new Date();
      const expireDate = new Date(coupon.expireDate);
      const isExpired = expireDate < now;
      
      this.setData({
        coupon,
        isExpired
      });
    } else {
      this.setData({
        coupon: null,
        isExpired: false
      });
    }
  },

  /**
   * 返回优惠券列表
   */
  goBack: function () {
    wx.navigateBack();
  }
});