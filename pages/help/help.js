// help.js - 帮助中心页面逻辑
const { safeNavigateTo, safeNavigateBack } = require('../../utils/routerUtils');

Page({
  data: {
    // 搜索关键词
    searchKeyword: '',
    
    // 帮助分类
    categories: [
      {
        id: 1,
        name: '账户问题',
        icon: '👤',
        items: [
          { 
            id: 101, 
            title: '如何注册账户？', 
            content: '1. 打开小程序，进入"我的"页面；\n2. 点击"点击登录"按钮；\n3. 按照提示完成微信授权登录；\n4. 登录成功后自动完成注册，生成您的专属账户。' 
          },
          { 
            id: 102, 
            title: '如何修改个人资料？', 
            content: '1. 在"我的"页面，点击头像或昵称进入个人资料页面；\n2. 点击需要修改的信息（如昵称、头像、性别等）；\n3. 按照提示完成修改；\n4. 保存后即可更新个人资料。' 
          },
          { 
            id: 103, 
            title: '如何绑定手机号？', 
            content: '1. 在"我的"页面，点击头像进入个人资料页面；\n2. 点击"绑定手机号"选项；\n3. 输入手机号并获取验证码；\n4. 输入验证码后完成绑定。' 
          },
          { 
            id: 104, 
            title: '如何退出登录？', 
            content: '1. 在"我的"页面，找到底部的"退出登录"按钮；\n2. 点击该按钮，系统将弹出确认提示；\n3. 点击"确认"后即可退出当前账户。' 
          },
          { 
            id: 105, 
            title: '登录后个人信息不正确怎么办？', 
            content: '1. 请检查您的微信账号是否为您本人账号；\n2. 如确认账号无误，可尝试退出登录后重新登录；\n3. 若问题仍未解决，请联系客服处理。' 
          },
          { 
            id: 106, 
            title: '如何查看我的会员等级？', 
            content: '1. 在"我的"页面，查看会员等级显示区域；\n2. 或点击会员等级进入VIP详情页面，查看详细的会员信息和权益。' 
          }
        ]
      },
      {
        id: 2,
        name: '订单问题',
        icon: '📋',
        items: [
          { 
            id: 201, 
            title: '如何查看订单？', 
            content: '1. 在"我的"页面，点击"我的订单"文字链接；\n2. 或直接点击各订单状态卡片（如"待支付"、"待发货"等）；\n3. 进入订单列表页面后，可查看对应状态的订单；\n4. 点击任意订单进入详情页面，查看订单的详细信息。' 
          },
          { 
            id: 202, 
            title: '如何取消订单？', 
            content: '1. 在订单详情页面，找到"取消订单"按钮；\n2. 点击该按钮，选择取消原因；\n3. 点击"确认取消"，系统将处理您的请求；\n4. 取消成功后，订单状态将更新为"已取消"。\n\n**政策说明**：未支付的订单可随时取消；已支付的订单需在发货前取消，发货后将无法直接取消。' 
          },
          { 
            id: 203, 
            title: '如何申请退款？', 
            content: '1. 在订单详情页面，点击"申请退款"按钮；\n2. 选择退款原因，并填写详细说明（可上传图片凭证）；\n3. 提交申请后，等待商家审核；\n4. 审核通过后，退款将原路返回您的支付账户。\n\n**政策说明**：支持7天无理由退款（特殊商品除外），退款申请需在收到商品后7天内提交。' 
          },
          { 
            id: 204, 
            title: '如何查看物流信息？', 
            content: '1. 在订单详情页面，找到"查看物流"按钮；\n2. 点击该按钮，即可查看当前订单的物流轨迹；\n3. 物流信息将实时更新，您可以随时查看最新状态。' 
          },
          { 
            id: 205, 
            title: '订单显示异常怎么办？', 
            content: '1. 尝试下拉刷新页面，更新订单状态；\n2. 检查网络连接是否正常；\n3. 退出登录后重新登录，刷新订单数据；\n4. 若问题仍未解决，请联系客服并提供订单号。' 
          },
          { 
            id: 206, 
            title: '如何延长收货时间？', 
            content: '1. 在订单详情页面，找到"延长收货"按钮；\n2. 点击该按钮，系统将自动延长收货时间3天；\n3. 每次订单只能延长一次收货时间。\n\n**政策说明**：延长收货功能仅在订单处于"待收货"状态时可用。' 
          }
        ]
      },
      {
        id: 3,
        name: '支付问题',
        icon: '💳',
        items: [
          { 
            id: 301, 
            title: '支持哪些支付方式？', 
            content: '目前我们支持以下支付方式：\n1. 微信支付（推荐）；\n2. 后续将陆续开通支付宝支付等其他支付方式。' 
          },
          { 
            id: 302, 
            title: '支付失败怎么办？', 
            content: '1. 检查您的微信余额或绑定的银行卡是否有足够余额；\n2. 确认网络连接是否正常；\n3. 检查微信支付是否被限制；\n4. 尝试重新支付或更换支付方式；\n5. 若问题仍未解决，请联系客服。' 
          },
          { 
            id: 303, 
            title: '如何查看支付记录？', 
            content: '1. 在"我的"页面，点击"支付记录"文字链接；\n2. 进入支付记录页面，可查看所有支付明细；\n3. 点击任意记录可查看详细的支付信息。' 
          },
          { 
            id: 304, 
            title: '支付成功后订单仍显示待支付怎么办？', 
            content: '1. 可能是支付信息同步延迟，请耐心等待几分钟后刷新页面；\n2. 检查微信支付凭证，确认支付是否成功；\n3. 若超过30分钟订单状态仍未更新，请联系客服并提供支付凭证。' 
          },
          { 
            id: 305, 
            title: '如何申请开具发票？', 
            content: '1. 在订单详情页面，找到"申请发票"按钮；\n2. 点击该按钮，填写发票抬头、税号等信息；\n3. 提交申请后，系统将为您开具电子发票；\n4. 发票开具成功后，您可以在订单详情页面查看和下载。' 
          },
          { 
            id: 306, 
            title: '支付密码忘记怎么办？', 
            content: '1. 微信支付密码忘记请在微信APP中找回；\n2. 打开微信APP，进入"我"-"支付"-"钱包"-"安全保障"；\n3. 点击"修改支付密码"，按照提示完成密码重置。' 
          }
        ]
      },
      {
        id: 4,
        name: '物流配送',
        icon: '🚚',
        items: [
          { 
            id: 401, 
            title: '配送范围有哪些？', 
            content: '1. 我们支持全国大部分地区（除港澳台及部分偏远地区）配送；\n2. 具体配送范围以下单页面显示为准；\n3. 对于不支持配送的地区，系统将在下单时提示。' 
          },
          { 
            id: 402, 
            title: '配送时效是多久？', 
            content: '1. 一般情况下，订单将在下单后1-3个工作日内发货；\n2. 发货后，根据地区不同，配送时效为1-7天；\n3. 偏远地区配送时效可能会有所延长。' 
          },
          { 
            id: 403, 
            title: '如何修改收货地址？', 
            content: '1. 订单未发货前：可联系客服修改收货地址；\n2. 订单已发货：无法修改收货地址，请联系物流客服尝试拦截；\n3. 建议在下订单时仔细核对收货地址，避免不必要的麻烦。' 
          },
          { 
            id: 404, 
            title: '快递丢失怎么办？', 
            content: '1. 首先联系快递公司客服查询物流状态；\n2. 若确认丢失，可联系我们的客服提供订单号；\n3. 我们将协助您办理退款或补发事宜；\n4. 一般情况下，核实后72小时内处理完毕。' 
          },
          { 
            id: 405, 
            title: '如何联系物流公司？', 
            content: '1. 在订单详情页面，查看物流信息；\n2. 物流信息中会显示快递公司名称和快递单号；\n3. 您可以通过快递公司官网或客服电话查询物流详情。' 
          },
          { 
            id: 406, 
            title: '收到商品破损怎么办？', 
            content: '1. 签收前请仔细检查商品包装是否完好；\n2. 若发现包装破损，可拒绝签收，并联系客服；\n3. 若已签收发现商品破损，请在24小时内联系客服并提供破损照片；\n4. 我们将为您办理退换货事宜。' 
          }
        ]
      },
      {
        id: 5,
        name: '商品问题',
        icon: '📦',
        items: [
          { 
            id: 501, 
            title: '如何查看商品详情？', 
            content: '1. 在商品列表页面，点击任意商品图片或名称；\n2. 进入商品详情页面，可查看商品的详细信息；\n3. 包括商品描述、规格参数、用户评价、售后服务等。' 
          },
          { 
            id: 502, 
            title: '如何搜索商品？', 
            content: '1. 点击首页顶部的搜索框；\n2. 输入商品关键词（如"手机"、"耳机"等）；\n3. 点击搜索按钮，即可查看相关商品列表；\n4. 可使用筛选和排序功能优化搜索结果。' 
          },
          { 
            id: 503, 
            title: '商品质量有问题怎么办？', 
            content: '1. 收到商品后7天内，如发现商品质量问题；\n2. 请联系客服并提供商品问题照片；\n3. 我们将为您办理退换货事宜；\n4. 对于质量问题，我们承担来回运费。' 
          },
          { 
            id: 504, 
            title: '如何评价商品？', 
            content: '1. 在"我的"页面，找到已完成的订单；\n2. 点击订单详情页面中的"评价商品"按钮；\n3. 填写评价内容（包括评分、文字描述、图片等）；\n4. 提交后即可完成商品评价。' 
          },
          { 
            id: 505, 
            title: '商品与描述不符怎么办？', 
            content: '1. 若收到的商品与描述严重不符；\n2. 请在收到商品后7天内联系客服；\n3. 提供商品实际情况的照片或视频；\n4. 我们将为您办理退换货或退款。' 
          },
          { 
            id: 506, 
            title: '如何查看商品库存？', 
            content: '1. 在商品详情页面，选择商品规格；\n2. 页面将显示该规格商品的库存状态；\n3. 若显示"库存充足"，则可以正常购买；\n4. 若显示"缺货"，则无法购买。' 
          },
          { 
            id: 507, 
            title: '商品如何保修？', 
            content: '1. 我们的商品均提供保修服务；\n2. 具体保修期限和范围请查看商品详情页的售后服务说明；\n3. 如需保修，请联系客服并提供购买凭证。' 
          }
        ]
      },
      {
        id: 6,
        name: '优惠券与活动',
        icon: '🎫',
        items: [
          { 
            id: 601, 
            title: '如何领取优惠券？', 
            content: '1. 在"我的"页面，点击"优惠券"文字链接；\n2. 进入优惠券页面，查看可领取的优惠券；\n3. 点击"立即领取"按钮，即可领取优惠券；\n4. 领取成功的优惠券将保存在"我的优惠券"列表中。' 
          },
          { 
            id: 602, 
            title: '优惠券如何使用？', 
            content: '1. 在购物车中选择商品，点击"去结算"；\n2. 在结算页面，找到"优惠券"选项；\n3. 点击进入优惠券选择页面，选择可用的优惠券；\n4. 确认使用后，系统将自动抵扣相应金额。' 
          },
          { 
            id: 603, 
            title: '优惠券使用规则是什么？', 
            content: '1. 每张优惠券都有使用条件（如满减金额、有效期等）；\n2. 优惠券不可叠加使用，每次只能使用一张；\n3. 优惠券仅限在有效期内使用，过期自动失效；\n4. 具体使用规则请查看优惠券详情。' 
          },
          { 
            id: 604, 
            title: '如何参与平台活动？', 
            content: '1. 关注首页的活动 banner 和活动专区；\n2. 在"我的"页面，查看活动通知；\n3. 点击活动入口，了解活动详情；\n4. 按照活动规则参与，即可享受活动优惠。' 
          },
          { 
            id: 605, 
            title: 'VIP会员有哪些权益？', 
            content: 'VIP会员可享受以下权益：\n1. 购物折扣：银卡9.5折，金卡9折，钻石8.5折；\n2. 专属优惠券：每月领取专属优惠券；\n3. 免运费：钻石会员全场免运费；\n4. 专属客服：优先接入专属客服；\n5. 生日特权：生日当月享受双倍积分；\n6. 更多权益可在VIP页面查看。' 
          },
          { 
            id: 606, 
            title: '如何获取积分？', 
            content: '1. 购物消费：每消费1元可获得1积分；\n2. 评价商品：评价商品可获得5-20积分；\n3. 参与活动：参与平台活动可获得额外积分；\n4. 每日签到：连续签到可获得积分奖励。\n\n**积分规则**：积分可用于抵扣订单金额，100积分=1元。' 
          }
        ]
      }
    ],
    
    // 常见问题
    faqs: [
      { id: 701, title: '如何联系客服？', content: '在"我的"页面，点击"在线客服"或"电话客服"即可联系我们。' },
      { id: 702, title: '小程序使用遇到问题怎么办？', content: '请联系客服，提供您遇到的问题描述和截图，我们将尽快为您解决。' },
      { id: 703, title: '如何查看历史聊天记录？', content: '在客服聊天页面，即可查看历史聊天记录。' },
      { id: 704, title: '如何删除聊天记录？', content: '目前暂不支持删除聊天记录，后续将优化此功能。' }
    ],
    
    // 搜索结果
    searchResults: [],
    
    // 是否显示搜索结果
    showSearchResults: false,
    
    // 当前展开的FAQ项
    expandedFaqId: null,
    
    // 当前选中的分类
    selectedCategory: null,
    
    // 当前展开的帮助项ID
    expandedItemId: null
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: function (options) {
    console.log('帮助中心页面加载');
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow: function () {
    console.log('帮助中心页面显示');
  },

  /**
   * 返回上一页
   */
  goBack: function () {
    safeNavigateBack(1);
  },

  /**
   * 搜索输入变化
   */
  onSearchInput: function (e) {
    const keyword = e.detail.value;
    this.setData({ searchKeyword: keyword });
    
    if (keyword.trim()) {
      this.searchHelpContent(keyword);
    } else {
      this.setData({ searchResults: [], showSearchResults: false });
    }
  },

  /**
   * 执行搜索
   */
  searchHelpContent: function (keyword) {
    const allItems = [];
    
    // 遍历所有分类的帮助项
    this.data.categories.forEach(category => {
      category.items.forEach(item => {
        allItems.push({
          ...item,
          category: category.name
        });
      });
    });
    
    // 遍历FAQ
    this.data.faqs.forEach(faq => {
      allItems.push({
        ...faq,
        category: '常见问题'
      });
    });
    
    // 搜索匹配项
    const results = allItems.filter(item => 
      item.title.includes(keyword) || 
      item.content.includes(keyword)
    );
    
    this.setData({
      searchResults: results,
      showSearchResults: true
    });
  },

  /**
   * 清空搜索
   */
  clearSearch: function () {
    this.setData({
      searchKeyword: '',
      searchResults: [],
      showSearchResults: false
    });
  },

  /**
   * 切换FAQ展开状态
   */
  toggleFaqExpanded: function (e) {
    const faqId = e.currentTarget.dataset.id;
    this.setData({
      expandedFaqId: this.data.expandedFaqId === faqId ? null : faqId
    });
  },

  /**
   * 跳转到联系客服页面
   */
  contactService: function () {
    safeNavigateTo('/pages/chat/chat?source=help&sourceType=online_service').catch(err => {
      console.error('跳转到客服聊天页面失败：', err);
      wx.showToast({
        title: '客服功能暂时不可用',
        icon: 'none',
        duration: 2000
      });
    });
  },

  /**
   * 拨打客服电话
   */
  makePhoneCall: function () {
    wx.makePhoneCall({
      phoneNumber: '400-123-4567'
    });
  },

  /**
   * 跳转到关于我们页面
   */
  goToAbout: function () {
    safeNavigateTo('/pages/about/about').catch(err => {
      console.error('跳转到关于我们页面失败:', err);
      wx.showToast({
        title: '关于我们功能正在建设中',
        icon: 'none',
        duration: 2000
      });
    });
  },

  /**
   * 跳转到隐私政策页面
   */
  goToPrivacy: function () {
    safeNavigateTo('/pages/privacy/privacy').catch(err => {
      console.error('跳转到隐私政策页面失败:', err);
      wx.showToast({
        title: '隐私政策功能正在建设中',
        icon: 'none',
        duration: 2000
      });
    });
  },

  /**
   * 跳转到用户协议页面
   */
  goToAgreement: function () {
    safeNavigateTo('/pages/agreement/agreement').catch(err => {
      console.error('跳转到用户协议页面失败:', err);
      wx.showToast({
        title: '用户协议功能正在建设中',
        icon: 'none',
        duration: 2000
      });
    });
  },
  
  /**
   * 跳转到分类详情
   */
  goToCategoryDetail: function (e) {
    const categoryId = e.currentTarget.dataset.categoryId;
    const category = this.data.categories.find(cat => cat.id === categoryId);
    
    if (category) {
      this.setData({
        selectedCategory: category,
        expandedItemId: null
      });
    }
  },
  
  /**
   * 返回分类列表
   */
  goBackToCategories: function () {
    this.setData({
      selectedCategory: null,
      expandedItemId: null
    });
  },
  
  /**
   * 切换帮助项展开状态
   */
  toggleItemExpanded: function (e) {
    const itemId = e.currentTarget.dataset.itemId;
    this.setData({
      expandedItemId: this.data.expandedItemId === itemId ? null : itemId
    });
  }
});
