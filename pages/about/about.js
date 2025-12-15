// about.js - 品牌介绍页逻辑
const { safeNavigateTo, safeNavigateBack } = require('../../utils/routerUtils');

Page({
  data: {
    // 当前年份
    currentYear: new Date().getFullYear(),
    
    // 品牌介绍数据
    brandInfo: {
      brandName: 'U乐数码铺',
      brandSlogan: '品质数码，乐享生活',
      
      // 品牌故事
      brandStory: 'U乐数码铺成立于2018年，是一家专注于高品质数码产品销售的电商平台。我们始终坚持"品质第一，用户至上"的经营理念，致力于为消费者提供最优质的数码产品和最贴心的服务。\n\n经过多年的发展，U乐数码铺已经成为行业内具有影响力的数码电商品牌，拥有数百万忠实用户。我们与国内外知名数码品牌建立了深度合作关系，确保为用户提供最新、最优质的产品。\n\n未来，U乐数码铺将继续秉持创新精神，不断拓展产品线，提升服务质量，努力成为用户信赖的数码购物首选平台。',
      
      // 核心价值观
      coreValues: [
        {
          id: 1,
          title: '品质至上',
          description: '我们严格把控产品质量，确保每一件商品都经过严格的检测和认证，让用户买得放心，用得安心。',
          icon: '🏆'
        },
        {
          id: 2,
          title: '用户第一',
          description: '用户的需求是我们前进的动力，我们始终以用户为中心，不断优化购物体验，提供贴心的客户服务。',
          icon: '👥'
        },
        {
          id: 3,
          title: '创新进取',
          description: '我们紧跟数码科技发展潮流，不断引入新产品、新功能，为用户带来最新的科技体验。',
          icon: '🚀'
        },
        {
          id: 4,
          title: '诚信经营',
          description: '我们坚持诚信为本，透明经营，不做虚假宣传，不售假货，建立与用户之间的信任关系。',
          icon: '🤝'
        }
      ],
      
      // 发展历程
      developmentHistory: [
        {
          year: '2018',
          event: 'U乐数码铺正式成立，上线首款产品'
        },
        {
          year: '2019',
          event: '用户突破10万，拓展产品线至手机、电脑等品类'
        },
        {
          year: '2020',
          event: '与多家知名品牌建立合作关系，品牌影响力进一步提升'
        },
        {
          year: '2021',
          event: '用户突破100万，上线会员体系和专属优惠'
        },
        {
          year: '2022',
          event: '推出自营品牌产品，拓展线下体验店'
        },
        {
          year: '2023',
          event: '全面升级物流系统，实现全国大部分地区次日达'
        },
        {
          year: '2024',
          event: '上线AI智能推荐系统，提升用户购物体验'
        },
        {
          year: '2025',
          event: '用户突破500万，成为行业领先的数码电商平台'
        }
      ],
      
      // 品牌荣誉
      brandHonors: [
        {
          id: 1,
          title: '2023年度最佳数码电商平台',
          description: '由中国电子商务协会颁发'
        },
        {
          id: 2,
          title: '消费者最信赖数码品牌',
          description: '由中国消费者协会颁发'
        },
        {
          id: 3,
          title: '科技创新企业奖',
          description: '由国家科技部颁发'
        },
        {
          id: 4,
          title: '年度最佳服务品牌',
          description: '由中国服务业协会颁发'
        }
      ]
    }
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: function (options) {
    console.log('品牌介绍页加载');
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow: function () {
    console.log('品牌介绍页显示');
  },

  /**
   * 返回上一页
   */
  goBack: function () {
    safeNavigateBack(1);
  },

  /**
   * 跳转到帮助中心
   */
  goToHelp: function () {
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
   * 跳转到隐私政策
   */
  goToPrivacy: function () {
    safeNavigateTo('/pages/privacy/privacy').catch(err => {
      console.error('跳转到隐私政策失败:', err);
      wx.showToast({
        title: '隐私政策功能正在建设中',
        icon: 'none',
        duration: 2000
      });
    });
  },

  /**
   * 跳转到用户协议
   */
  goToAgreement: function () {
    safeNavigateTo('/pages/agreement/agreement').catch(err => {
      console.error('跳转到用户协议失败:', err);
      wx.showToast({
        title: '用户协议功能正在建设中',
        icon: 'none',
        duration: 2000
      });
    });
  }
});
