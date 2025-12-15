const app = getApp()

Page({
  data: {
    status: 'success', // success, fail
    orderId: '',
    orderData: null,
    errorMessage: '',
    loading: true
  },

  onLoad: function(options) {
    const { orderId, status, error } = options || {}
    
    this.setData({
      orderId: orderId || '',
      status: status || 'success',
      errorMessage: error ? decodeURIComponent(error) : ''
    })

    this.loadOrderDetail(orderId)
  },

  /**
   * 加载订单详情
   */
  loadOrderDetail: function(orderId) {
    if (!orderId) {
      this.setData({ loading: false })
      return
    }

    wx.showLoading({
      title: '加载中...'
    })

    const db = wx.cloud.database()
    
    db.collection('orders').doc(orderId).get({
      success: (res) => {
        wx.hideLoading()
        
        if (res.data) {
          this.setData({
            orderData: this.formatOrderData(res.data),
            loading: false
          })
        } else {
          this.setData({ loading: false })
          wx.showToast({
            title: '订单不存在',
            icon: 'none'
          })
        }
      },
      fail: (err) => {
        wx.hideLoading()
        this.setData({ loading: false })
        console.error('获取订单详情失败：', err)
        
        wx.showToast({
          title: '获取订单信息失败',
          icon: 'none'
        })
      }
    })
  },

  /**
   * 格式化订单数据
   */
  formatOrderData: function(order) {
    if (!order) return null

    // 格式化支付时间
    let paymentTime = '--'
    if (order.paymentTime) {
      paymentTime = this.formatTime(order.paymentTime)
    }

    return {
      ...order,
      paymentTime: paymentTime
    }
  },

  /**
   * 格式化时间
   */
  formatTime: function(date) {
    if (!date) return '--'
    
    const d = new Date(date)
    const year = d.getFullYear()
    const month = (d.getMonth() + 1).toString().padStart(2, '0')
    const day = d.getDate().toString().padStart(2, '0')
    const hour = d.getHours().toString().padStart(2, '0')
    const minute = d.getMinutes().toString().padStart(2, '0')
    
    return `${year}-${month}-${day} ${hour}:${minute}`
  },

  /**
   * 查看订单详情
   */
  viewOrderDetail: function() {
    if (this.data.orderId) {
      // 订单详情页面不存在，显示提示
      wx.showToast({
        title: '订单详情功能暂未开放',
        icon: 'none',
        duration: 2000
      })
    } else {
      wx.showToast({
        title: '订单信息不完整',
        icon: 'none'
      })
    }
  },

  /**
   * 返回订单列表
   */
  backToOrders: function() {
    wx.navigateBack({
      delta: 1
    })
  },

  /**
   * 继续购物
   */
  continueShopping: function() {
    wx.switchTab({
      url: '/pages/index/index'
    })
  },

  /**
   * 重新支付
   */
  retryPayment: function() {
    if (this.data.orderId) {
      // 跳转到确认订单页面重新支付
      wx.redirectTo({
        url: `/pages/checkout/checkout?orderId=${this.data.orderId}`
      })
    } else {
      wx.showToast({
        title: '无法重新支付',
        icon: 'none'
      })
    }
  },

  /**
   * 联系客服
   */
  contactService: function() {
    wx.showModal({
      title: '联系客服',
      content: '客服电话：400-123-4567\n客服微信：shop_service',
      showCancel: false,
      confirmText: '知道了'
    })
  },

  /**
   * 分享功能
   */
  onShareAppMessage: function() {
    const title = this.data.status === 'success' ? '我刚刚完成了一笔支付' : '支付遇到问题'
    
    return {
      title: title,
      path: `/pages/paymentResult/paymentResult?orderId=${this.data.orderId}&status=${this.data.status}`
    }
  },

  /**
   * 分享到朋友圈
   */
  onShareTimeline: function() {
    const title = this.data.status === 'success' ? '购物愉快！' : '需要帮助'
    
    return {
      title: title
    }
  }
})