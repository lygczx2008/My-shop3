// pages/paymentQRCode/paymentQRCode.js
Page({
  data: {
    paymentUrl: '',
    orderId: '',
    qrCodeUrl: '',
    isLoading: true,
    error: null
  },

  onLoad: function (options) {
    const { url, orderId } = options;
    
    if (url && orderId) {
      this.setData({
        paymentUrl: decodeURIComponent(url),
        orderId: orderId
      });
      
      // 生成二维码（这里使用模拟，实际需要调用后端接口）
      this.generateQRCode();
    } else {
      this.setData({
        error: '支付参数缺失',
        isLoading: false
      });
    }
  },

  /**
   * 生成支付二维码
   */
  generateQRCode: function() {
    // 模拟生成二维码
    setTimeout(() => {
      // 实际项目中应该调用后端接口生成二维码图片
      this.setData({
        qrCodeUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==',
        isLoading: false
      });
    }, 1000);
  },

  /**
   * 复制支付链接
   */
  copyPaymentUrl: function() {
    wx.setClipboardData({
      data: this.data.paymentUrl,
      success: () => {
        wx.showToast({
          title: '支付链接已复制',
          icon: 'success'
        });
      },
      fail: () => {
        wx.showToast({
          title: '复制失败',
          icon: 'none'
        });
      }
    });
  },

  /**
   * 保存二维码
   */
  saveQRCode: function() {
    if (!this.data.qrCodeUrl) {
      wx.showToast({
        title: '二维码未生成',
        icon: 'none'
      });
      return;
    }

    wx.showLoading({
      title: '保存中...'
    });

    // 下载二维码图片
    wx.downloadFile({
      url: this.data.qrCodeUrl,
      success: (res) => {
        wx.saveImageToPhotosAlbum({
          filePath: res.tempFilePath,
          success: () => {
            wx.hideLoading();
            wx.showToast({
              title: '保存成功',
              icon: 'success'
            });
          },
          fail: () => {
            wx.hideLoading();
            wx.showModal({
              title: '保存失败',
              content: '请检查相册权限设置',
              showCancel: false
            });
          }
        });
      },
      fail: () => {
        wx.hideLoading();
        wx.showToast({
          title: '下载失败',
          icon: 'none'
        });
      }
    });
  },

  /**
   * 查看支付状态
   */
  checkPaymentStatus: function() {
    wx.showLoading({
      title: '查询中...'
    });

    const db = wx.cloud.database();
    db.collection('orders').doc(this.data.orderId).get({
      success: (res) => {
        wx.hideLoading();
        
        if (res.data && res.data.status === 'paid') {
          wx.showModal({
            title: '支付成功',
            content: '检测到支付已完成，即将跳转到支付结果页面',
            showCancel: false,
            success: () => {
              wx.redirectTo({
                url: `/pages/paymentResult/paymentResult?orderId=${this.data.orderId}&status=success`
              });
            }
          });
        } else {
          wx.showToast({
            title: '支付尚未完成',
            icon: 'none'
          });
        }
      },
      fail: () => {
        wx.hideLoading();
        wx.showToast({
          title: '查询失败',
          icon: 'none'
        });
      }
    });
  },

  /**
   * 返回订单页面
   */
  goBack: function() {
    wx.navigateBack();
  },

  /**
   * 二维码加载完成
   */
  onQRCodeLoad: function() {
    console.log('二维码加载完成');
  },

  /**
   * 二维码加载失败
   */
  onQRCodeError: function() {
    this.setData({
      error: '二维码加载失败',
      isLoading: false
    });
  }
});