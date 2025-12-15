const app = getApp()

Page({
  data: {
    paymentList: [],
    loading: false,
    hasMore: true,
    page: 1,
    pageSize: 10,
    filterStatus: 'all', // all, success, fail
    totalAmount: 0,
    totalCount: 0
  },

  onLoad: function() {
    this.loadPaymentHistory()
  },

  onShow: function() {
    // 页面显示时刷新数据
    this.refreshData()
  },

  onPullDownRefresh: function() {
    this.refreshData()
  },

  onReachBottom: function() {
    this.loadMoreData()
  },

  /**
   * 刷新数据
   */
  refreshData: function() {
    this.setData({
      page: 1,
      paymentList: [],
      hasMore: true
    })
    this.loadPaymentHistory()
  },

  /**
   * 加载更多数据
   */
  loadMoreData: function() {
    if (!this.data.hasMore || this.data.loading) return
    
    this.setData({
      page: this.data.page + 1
    })
    this.loadPaymentHistory()
  },

  /**
   * 加载支付历史记录
   */
  loadPaymentHistory: function() {
    if (this.data.loading) return

    this.setData({ loading: true })

    wx.showLoading({
      title: '加载中...'
    })

    const db = wx.cloud.database()
    const { page, pageSize, filterStatus } = this.data
    
    // 构建查询条件
    let query = db.collection('paymentLogs')
    
    // 根据筛选条件添加状态过滤
    if (filterStatus !== 'all') {
      query = query.where({
        resultCode: filterStatus === 'success' ? 'SUCCESS' : 'FAIL'
      })
    }

    query.orderBy('createTime', 'desc')
         .skip((page - 1) * pageSize)
         .limit(pageSize)
         .get({
      success: (res) => {
        wx.hideLoading()
        
        const newList = res.data.map(item => this.formatPaymentItem(item))
        
        this.setData({
          paymentList: page === 1 ? newList : [...this.data.paymentList, ...newList],
          loading: false,
          hasMore: res.data.length >= pageSize
        })

        // 计算统计数据
        this.calculateStatistics()
      },
      fail: (err) => {
        wx.hideLoading()
        this.setData({ loading: false })
        console.error('获取支付记录失败：', err)
        
        wx.showToast({
          title: '获取支付记录失败',
          icon: 'none'
        })
      }
    })
  },

  /**
   * 格式化支付记录项
   */
  formatPaymentItem: function(item) {
    return {
      ...item,
      formattedTime: this.formatTime(item.createTime),
      formattedAmount: item.amount ? (item.amount / 100).toFixed(2) : '0.00',
      statusText: item.resultCode === 'SUCCESS' ? '支付成功' : '支付失败',
      statusClass: item.resultCode === 'SUCCESS' ? 'success' : 'fail'
    }
  },

  /**
   * 格式化时间
   */
  formatTime: function(date) {
    if (!date) return '--'
    
    const d = new Date(date)
    const now = new Date()
    const diff = now.getTime() - d.getTime()
    
    // 如果是今天，显示具体时间
    if (d.toDateString() === now.toDateString()) {
      const hour = d.getHours().toString().padStart(2, '0')
      const minute = d.getMinutes().toString().padStart(2, '0')
      return `${hour}:${minute}`
    }
    
    // 如果是昨天
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000)
    if (d.toDateString() === yesterday.toDateString()) {
      return '昨天'
    }
    
    // 显示日期
    const month = (d.getMonth() + 1).toString().padStart(2, '0')
    const day = d.getDate().toString().padStart(2, '0')
    return `${month}-${day}`
  },

  /**
   * 计算统计数据
   */
  calculateStatistics: function() {
    const { paymentList } = this.data
    
    let totalAmount = 0
    let successCount = 0
    
    paymentList.forEach(item => {
      if (item.resultCode === 'SUCCESS' && item.amount) {
        totalAmount += parseInt(item.amount)
        successCount++
      }
    })
    
    this.setData({
      totalAmount: totalAmount / 100, // 转换为元
      totalCount: paymentList.length
    })
  },

  /**
   * 筛选支付状态
   */
  onStatusFilter: function(e) {
    const status = e.currentTarget.dataset.status
    
    if (this.data.filterStatus === status) return
    
    this.setData({
      filterStatus: status
    })
    
    this.refreshData()
  },

  /**
   * 查看订单详情
   */
  viewOrderDetail: function(e) {
    const { orderid } = e.currentTarget.dataset
    
    if (orderid) {
      wx.navigateTo({
        url: `/pages/orderDetail/orderDetail?orderId=${orderid}`
      })
    }
  },

  /**
   * 搜索支付记录
   */
  onSearch: function(e) {
    const keyword = e.detail.value.trim()
    
    if (keyword) {
      // 实现搜索功能
      this.searchPaymentHistory(keyword)
    } else {
      this.refreshData()
    }
  },

  /**
   * 搜索支付历史
   */
  searchPaymentHistory: function(keyword) {
    const db = wx.cloud.database()
    
    db.collection('paymentLogs')
      .where({
        orderNo: db.RegExp({
          regexp: keyword,
          options: 'i'
        })
      })
      .orderBy('createTime', 'desc')
      .limit(50)
      .get({
        success: (res) => {
          const searchList = res.data.map(item => this.formatPaymentItem(item))
          
          this.setData({
            paymentList: searchList,
            hasMore: false
          })
        },
        fail: (err) => {
          console.error('搜索支付记录失败：', err)
          wx.showToast({
            title: '搜索失败',
            icon: 'none'
          })
        }
      })
  },

  /**
   * 导出支付记录
   */
  exportRecords: function() {
    wx.showModal({
      title: '导出支付记录',
      content: '该功能需要后台支持，请联系管理员',
      showCancel: false,
      confirmText: '知道了'
    })
  },

  /**
   * 清空支付记录
   */
  clearRecords: function() {
    wx.showModal({
      title: '清空记录',
      content: '确定要清空所有支付记录吗？此操作不可恢复。',
      success: (res) => {
        if (res.confirm) {
          this.clearPaymentHistory()
        }
      }
    })
  },

  /**
   * 清空支付历史
   */
  clearPaymentHistory: function() {
    wx.showLoading({
      title: '清空中...'
    })

    // 注意：生产环境需要权限控制
    const db = wx.cloud.database()
    
    db.collection('paymentLogs').where({
      // 可以添加更严格的筛选条件
    }).remove({
      success: (res) => {
        wx.hideLoading()
        wx.showToast({
          title: '清空成功',
          icon: 'success'
        })
        this.refreshData()
      },
      fail: (err) => {
        wx.hideLoading()
        console.error('清空记录失败：', err)
        wx.showToast({
          title: '清空失败',
          icon: 'none'
        })
      }
    })
  }
})