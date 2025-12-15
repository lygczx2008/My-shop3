// 图片分析页面逻辑
Page({
  data: {
    // 选中的图片路径
    selectedImage: '',
    // 是否正在分析
    isAnalyzing: false,
    // 分析结果
    analysisResult: null,
    // 图片历史记录
    imageHistory: [],
    // 是否显示历史记录弹窗
    showHistoryModal: false,
    // 历史记录存储键
    historyStorageKey: 'imageAnalysisHistory'
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: function (options) {
    console.log('图片分析页面加载', options);
    
    // 加载图片历史记录
    this.loadImageHistory();
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow: function () {
    // 页面显示时重新加载历史记录，确保数据最新
    this.loadImageHistory();
  },

  /**
   * 选择图片
   */
  chooseImage: function() {
    const that = this;
    
    try {
      wx.chooseMedia({
        count: 1, // 最多选择1张图片
        mediaType: ['image'], // 只选择图片
        sourceType: ['album', 'camera'], // 支持从相册和相机选择
        maxDuration: 30, // 视频最大时长（图片不适用）
        camera: 'back', // 默认使用后置摄像头
        success(res) {
          try {
            console.log('选择图片成功', res);
            
            // 检查返回结果是否有效
            if (!res.tempFiles || res.tempFiles.length === 0) {
              throw new Error('选择图片失败，未返回有效图片数据');
            }
            
            // 获取图片临时路径
            const tempFilePath = res.tempFiles[0].tempFilePath;
            const fileSize = res.tempFiles[0].size;
            
            // 检查文件大小（5MB）
            if (fileSize > 5 * 1024 * 1024) {
              wx.showToast({
                title: '图片大小不能超过5MB',
                icon: 'none'
              });
              return;
            }
            
            // 检查文件格式
            const fileExt = tempFilePath.split('.').pop().toLowerCase();
            const validExts = ['jpg', 'jpeg', 'png', 'gif'];
            if (!validExts.includes(fileExt)) {
              wx.showToast({
                title: '只支持JPG、PNG、GIF格式',
                icon: 'none'
              });
              return;
            }
            
            // 设置选中的图片
            that.setData({
              selectedImage: tempFilePath,
              analysisResult: null // 清除之前的分析结果
            });
          } catch (error) {
            console.error('处理选择图片结果失败：', error);
            wx.showToast({
              title: '处理图片失败：' + error.message,
              icon: 'none',
              duration: 2000
            });
          }
        },
        fail(err) {
          console.error('选择图片失败', err);
          // 用户取消选择不显示错误提示
          if (err.errMsg !== 'chooseMedia:fail cancel') {
            wx.showToast({
              title: '选择图片失败：' + (err.errMsg || '未知错误'),
              icon: 'none',
              duration: 2000
            });
          }
        }
      });
    } catch (error) {
      console.error('调用选择图片API失败：', error);
      wx.showToast({
        title: '调用相机/相册失败，请检查权限',
        icon: 'none',
        duration: 2000
      });
    }
  },

  /**
   * 取消预览
   */
  cancelPreview: function() {
    this.setData({
      selectedImage: '',
      analysisResult: null
    });
  },

  /**
   * 分析图片
   */
  analyzeImage: function() {
    if (!this.data.selectedImage) return;
    
    const that = this;
    
    // 设置分析中状态
    this.setData({
      isAnalyzing: true,
      analysisResult: null
    });
    
    // 模拟图片分析过程（实际项目中这里应该调用AI分析接口）
    setTimeout(() => {
      // 生成模拟分析结果
      const analysisResult = {
        imageType: that.getImageType(that.data.selectedImage),
        mainContent: '图片主要包含商品相关内容，可能是产品展示或使用场景',
        keywords: ['商品', '产品', '展示', '使用场景', '质量'],
        analyzeTime: that.formatTime(new Date())
      };
      
      // 更新分析结果
      that.setData({
        analysisResult: analysisResult,
        isAnalyzing: false
      });
      
      // 保存到历史记录
      that.saveToHistory(that.data.selectedImage, analysisResult);
      
      wx.showToast({
        title: '分析完成',
        icon: 'success'
      });
    }, 2000);
  },

  /**
   * 保存分析结果
   */
  saveAnalysisResult: function() {
    if (!this.data.analysisResult) return;
    
    // 这里可以实现保存分析结果到服务器或本地的功能
    wx.showToast({
      title: '结果已保存',
      icon: 'success'
    });
  },

  /**
   * 模拟图片上传到服务器
   * @param {string} localFilePath 本地图片路径
   * @return {Promise<string>} 服务器返回的图片URL
   */
  uploadImageToServer: function(localFilePath) {
    return new Promise((resolve, reject) => {
      // 模拟图片上传延迟
      setTimeout(() => {
        try {
          // 模拟图片上传成功，返回一个模拟的服务器URL
          // 实际项目中这里应该调用wx.uploadFile API上传图片到服务器
          const serverUrl = `https://example.com/images/${Date.now()}.jpg`;
          resolve(serverUrl);
        } catch (error) {
          reject(new Error('图片上传失败：' + error.message));
        }
      }, 1500);
    });
  },

  /**
   * 发送图片到聊天页面
   */
  sendImageToChat: function() {
    if (!this.data.selectedImage) {
      wx.showToast({
        title: '请先选择图片',
        icon: 'none'
      });
      return;
    }
    
    const that = this;
    wx.showLoading({
      title: '发送中...',
    });
    
    // 模拟图片上传到服务器
    this.uploadImageToServer(this.data.selectedImage)
      .then(serverImageUrl => {
        console.log('图片上传成功，服务器URL：', serverImageUrl);
        
        // 获取当前页面栈
        const pages = getCurrentPages();
        if (pages.length < 2) {
          throw new Error('页面栈长度不足，无法返回上一页');
        }
        
        // 获取上一页（聊天页面）
        const prevPage = pages[pages.length - 2];
        
        // 准备图片数据
        const imageData = {
          imageUrl: serverImageUrl,
          content: this.data.analysisResult ? this.data.analysisResult.mainContent : ''
        };
        
        // 调用上一页的receiveImageMessage方法发送图片消息
        if (typeof prevPage.receiveImageMessage === 'function') {
          prevPage.receiveImageMessage(imageData);
        } else {
          throw new Error('上一页不存在receiveImageMessage方法');
        }
        
        // 返回上一页
        wx.navigateBack({
          delta: 1,
          success: function() {
            wx.hideLoading();
            wx.showToast({
              title: '图片发送成功',
              icon: 'success'
            });
          },
          fail: function(err) {
            wx.hideLoading();
            console.error('返回上一页失败：', err);
            wx.showToast({
              title: '返回上一页失败',
              icon: 'none'
            });
          }
        });
      })
      .catch(error => {
        wx.hideLoading();
        console.error('发送图片到聊天页面失败：', error);
        wx.showToast({
          title: '发送图片失败：' + error.message,
          icon: 'none',
          duration: 2000
        });
      });
  },

  /**
   * 显示图片历史记录
   */
  showImageHistory: function() {
    this.loadImageHistory();
    this.setData({
      showHistoryModal: true
    });
  },

  /**
   * 隐藏图片历史记录
   */
  hideImageHistory: function() {
    this.setData({
      showHistoryModal: false
    });
  },

  /**
   * 查看历史图片
   */
  viewHistoryImage: function(e) {
    const index = e.currentTarget.dataset.index;
    const historyItem = this.data.imageHistory[index];
    
    if (historyItem) {
      this.setData({
        selectedImage: historyItem.imagePath,
        analysisResult: historyItem.analysisResult,
        showHistoryModal: false
      });
    }
  },

  /**
   * 删除历史图片
   */
  deleteHistoryImage: function(e) {
    const index = e.currentTarget.dataset.index;
    const that = this;
    
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这张图片的历史记录吗？',
      success(res) {
        if (res.confirm) {
          // 从数组中删除
          const newHistory = that.data.imageHistory.filter((item, i) => i !== index);
          that.setData({
            imageHistory: newHistory
          });
          
          // 保存到本地存储
          wx.setStorageSync(that.data.historyStorageKey, newHistory);
          
          wx.showToast({
            title: '删除成功',
            icon: 'success'
          });
        }
      }
    });
  },

  /**
   * 加载图片历史记录
   */
  loadImageHistory: function() {
    try {
      // 从本地存储加载历史记录
      const history = wx.getStorageSync(this.data.historyStorageKey) || [];
      this.setData({
        imageHistory: history
      });
    } catch (error) {
      console.error('加载图片历史记录失败：', error);
      this.setData({
        imageHistory: []
      });
    }
  },

  /**
   * 保存到历史记录
   */
  saveToHistory: function(imagePath, analysisResult) {
    try {
      // 创建历史记录项
      const historyItem = {
        id: Date.now().toString(),
        imagePath: imagePath,
        analysisResult: analysisResult,
        uploadTime: this.formatTime(new Date()),
        imageType: analysisResult.imageType
      };
      
      // 添加到历史记录数组开头
      const newHistory = [historyItem, ...this.data.imageHistory];
      
      // 限制历史记录数量（最多保存20条）
      if (newHistory.length > 20) {
        newHistory.splice(20);
      }
      
      // 保存到本地存储
      wx.setStorageSync(this.data.historyStorageKey, newHistory);
      
      // 更新页面数据
      this.setData({
        imageHistory: newHistory
      });
    } catch (error) {
      console.error('保存图片历史记录失败：', error);
    }
  },

  /**
   * 获取图片类型
   */
  getImageType: function(imagePath) {
    const ext = imagePath.split('.').pop().toLowerCase();
    const typeMap = {
      'jpg': 'JPEG图片',
      'jpeg': 'JPEG图片',
      'png': 'PNG图片',
      'gif': 'GIF动图'
    };
    return typeMap[ext] || '未知图片类型';
  },

  /**
   * 格式化时间
   */
  formatTime: function(date) {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const hour = date.getHours().toString().padStart(2, '0');
    const minute = date.getMinutes().toString().padStart(2, '0');
    const second = date.getSeconds().toString().padStart(2, '0');
    
    return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
  },

  /**
   * 返回上一页
   */
  goBack: function() {
    wx.navigateBack();
  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh: function () {
    // 下拉刷新可以重新加载历史记录
    this.loadImageHistory();
    wx.stopPullDownRefresh();
  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage: function () {
    return {
      title: '图片分析',
      path: '/pages/imageAnalysis/imageAnalysis'
    };
  }
});