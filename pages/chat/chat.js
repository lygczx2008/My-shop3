// 客服聊天页面逻辑
const { isValidImageUrl, getDefaultImage } = require('../../utils/imageUtils');
Page({
  data: {
    // 消息列表
    messages: [],
    // 输入内容
    inputContent: '',
    // 发送按钮是否可用
    isSendBtnEnabled: false,
    // 滚动到指定位置
    scrollToView: '',
    // 消息ID计数器
    messageId: 0,
    // 聊天历史存储键
    chatStorageKey: 'customerServiceChatHistory',
    // 图片预览URL
    previewImageUrl: '',
    // 是否正在上传
    isUploading: false,
    // 上传进度
    uploadProgress: 0,
    // 用户信息
    userInfo: {},
    // 默认头像（base64编码，避免网络请求）
    defaultAvatar: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMzAiIGN5PSIyMCIgcj0iMTUiIGZpbGw9IiM0Q0FGNTAiLz4KPGNpcmNsZSBjeD0iMzAiIGN5PSI0MCIgcj0iMTAiIGZpbGw9IiM0Q0FGNTAiLz4KPGcgZmlsbD0iIzQxNDE0MSIgZmlsbC1vcGFjaXR5PSIwLjEiPgo8cGF0aCBkPSJNMTUgMzBoMzAiLz4KPHBhdGggZD0iTTIwIDM1aDIwIi8+CjxwYXRoIGQ9Ik0yNSA0MGgxMCIvPgo8L2c+Cjwvc3ZnPg==',
    // 3D风格客服头像（SVG base64编码）
    serviceAvatar: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3QgeD0iMTAiIHk9IjEwIiB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIGZpbGw9IiMyMTk2RjMiLz4KPGNpcmNsZSBjeD0iMzAiIGN5PSIyNSIgcj0iMTIiIGZpbGw9IiNGRjQwMCIvPgo8cGF0aCBkPSJNMjAgMzVoMjAiIHN0cm9rZT0iIzIxOTZGMyIgc3Ryb2tlLXdpZHRoPSIyIi8+CjxjaXJjbGUgY3g9IjI1IiBjeT0iMjAiIHI9IjMiIGZpbGw9IiNGRkYiLz4KPGNpcmNsZSBjeD0iMzUiIGN5PSIyMCIgcj0iMyIgZmlsbD0iI0ZGRiIvPgo8L3N2Zz4=',
    // 默认图片（base64编码，避免网络请求）
    defaultImage: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KICA8cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjRjVGNUY1Ii8+CiAgPHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxNCIgZmlsbD0iIzk5OTk5OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPuWbvueJh+WKoOi9veWksei0pTwvdGV4dD4KPC9zdmc+'
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: function (options) {
    console.log('客服聊天页面加载', options);
    
    // 保存上下文信息
    this.setData({
      contextInfo: options || {} // 保存从不同页面传递过来的上下文信息
    });
    
    // 记录来源信息
    if (options.source) {
      console.log(`客服聊天页面来源：${options.source}，类型：${options.sourceType}`);
    }
    
    // 获取用户信息
    this.getUserInfo();
    
    // 加载聊天历史
    this.loadChatHistory();
    
    // 根据来源信息，初始化聊天上下文
    this.initChatContext(options);
  },
  
  /**
   * 获取用户信息
   */
  getUserInfo: function() {
    const that = this;
    try {
      // 尝试从本地存储获取用户信息
      const storedUserInfo = wx.getStorageSync('userInfo');
      if (storedUserInfo) {
        that.setData({ userInfo: storedUserInfo });
      }
    } catch (error) {
      console.error('获取用户信息异常', error);
    }
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow: function () {
    // 获取最新用户信息，确保与注册后的用户头像保持一致
    this.getUserInfo();
    
    // 主动清理所有消息中的无效图片URL，特别是Steam登录页面URL
    this.cleanupMessagesImages();
    
    // 页面显示时滚动到底部
    this.scrollToBottom();
    
    // 显示分享菜单，支持分享给朋友和分享到朋友圈
    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline'],
      success: (res) => {
        console.log('分享菜单显示成功', res);
      },
      fail: (err) => {
        console.error('分享菜单显示失败', err);
      }
    });
  },
  
  /**
   * 根据来源信息初始化聊天上下文
   */
  initChatContext: function(options) {
    // 如果是从订单页面或个人中心页面跳转而来，可以初始化相关的聊天上下文
    // 例如：根据来源显示不同的欢迎消息，或者加载特定的会话历史
    
    // 当前实现：如果是首次加载，且没有聊天历史，显示欢迎消息
    if (this.data.messages.length === 0) {
      const welcomeMessage = {
        id: `msg_welcome`,
        type: 'service',
        content: '您好，欢迎使用在线客服服务！',
        timestamp: new Date().getTime(),
        status: 'sent',
        avatar: this.data.serviceAvatar
      };
      
      this.setData({
        messages: [welcomeMessage]
      });
      
      // 保存欢迎消息到聊天历史
      this.saveChatHistory();
    }
  },

  /**
   * 清理消息列表中的无效图片URL
   */
  cleanupMessagesImages: function() {
    try {
      console.log('开始清理消息列表中的无效图片URL...');
      
      // 获取当前消息列表
      const messages = [...this.data.messages];
      let hasInvalidImages = false;
      
      // 检查并清理每个消息中的图片URL
      const cleanedMessages = messages.map(msg => {
        if (msg.imageUrl && typeof msg.imageUrl === 'string') {
          // 检查无效图片URL
          if (!isValidImageUrl(msg.imageUrl)) {
            console.warn('发现并清理无效图片URL：', msg.imageUrl);
            hasInvalidImages = true;
            return {
              ...msg,
              imageUrl: getDefaultImage('product')
            };
          }
        }
        return msg;
      });
      
      // 如果有无效图片被清理，更新消息列表并保存
      if (hasInvalidImages) {
        this.setData({
          messages: cleanedMessages
        });
        this.saveChatHistory();
        console.log('消息列表中的无效图片URL清理完成');
      } else {
        console.log('消息列表中没有无效图片URL');
      }
    } catch (error) {
      console.error('清理消息列表中的无效图片URL失败：', error);
    }
  },
  
  /**
   * 图片加载失败处理函数
   */
  onImageLoadError: function(e) {
    const messageId = e.currentTarget.dataset.messageId;
    console.log('图片加载失败，消息ID：', messageId, '事件：', e);
    
    try {
      // 查找失败的图片所在的消息
      const messages = [...this.data.messages];
      const updatedMessages = messages.map(msg => {
        if (msg.id === messageId) {
          // 使用默认图片替换失败的图片，同时记录失败的URL
          console.warn('替换失败图片URL：', msg.imageUrl, '为默认图片');
          return {
            ...msg,
            imageUrl: getDefaultImage('product')
          };
        }
        return msg;
      });
      
      // 更新消息列表
      this.setData({
        messages: updatedMessages
      });
      
      // 保存更新后的消息列表，确保无效图片不会再次出现
      this.saveChatHistory();
    } catch (error) {
      console.error('处理图片加载失败异常：', error);
    }
  },

  /**
   * 加载聊天历史
   */
  loadChatHistory: function() {
    try {
      // 从本地存储加载聊天历史
      let chatHistory = wx.getStorageSync(this.data.chatStorageKey) || [];
      
      // 验证并过滤聊天历史中的图片URL
      chatHistory = chatHistory.map(msg => {
        if (msg.imageUrl && typeof msg.imageUrl === 'string') {
          // 验证图片URL有效性
          if (!isValidImageUrl(msg.imageUrl)) {
            // 替换无效图片URL为默认图片
            return {
              ...msg,
              imageUrl: getDefaultImage('product')
            };
          }
        }
        return msg;
      });
      
      if (chatHistory.length > 0) {
        this.setData({
          messages: chatHistory,
          messageId: chatHistory.length
        });
      }
    } catch (error) {
      console.error('加载聊天历史失败：', error);
      // 加载失败时使用空消息列表
      this.setData({
        messages: [],
        messageId: 0
      });
    }
  },

  /**
   * 保存聊天历史
   */
  saveChatHistory: function() {
    try {
      // 在保存之前再次验证所有图片URL的有效性，确保无效图片URL不会被保存到本地存储中
      const validMessages = this.data.messages.map(msg => {
        if (msg.imageUrl && typeof msg.imageUrl === 'string') {
          // 验证图片URL有效性
          if (!isValidImageUrl(msg.imageUrl)) {
            // 替换无效图片URL为默认图片
            return {
              ...msg,
              imageUrl: getDefaultImage('product')
            };
          }
        }
        return msg;
      });
      
      wx.setStorageSync(this.data.chatStorageKey, validMessages);
    } catch (error) {
      console.error('保存聊天历史失败：', error);
    }
  },

  /**
   * 输入内容变化
   */
  onInput: function(e) {
    const value = e.detail.value;
    this.setData({
      inputContent: value,
      isSendBtnEnabled: value.trim().length > 0
    });
  },

  /**
   * 发送消息
   */
  sendMessage: function() {
    try {
      const content = this.data.inputContent.trim();
      if (!content) return;

      // 创建用户消息
      const messageId = this.data.messageId;
      const userMessage = {
        id: `msg_${messageId}`,
        type: 'user',
        content: content,
        timestamp: new Date().getTime(),
        status: 'sending',
        avatar: this.data.userInfo.avatarUrl || this.data.defaultAvatar
      };

      // 添加到消息列表
      const messages = [...this.data.messages, userMessage];
      this.setData({
        messages: messages,
        inputContent: '', // 清空输入框
        messageId: messageId + 1 // 正确更新消息ID
      });

      // 滚动到底部
      this.scrollToBottom();

      // 模拟消息发送延迟
      setTimeout(() => {
        try {
          // 更新消息状态为已发送
          const updatedMessages = messages.map(msg => {
            if (msg.id === userMessage.id) {
              return {
                ...msg,
                status: 'delivered'
              };
            }
            return msg;
          });

          this.setData({
            messages: updatedMessages
          });

          // 保存聊天历史
          this.saveChatHistory();

          // 模拟客服回复
          this.simulateServiceReply(content);
        } catch (error) {
          console.error('更新消息状态失败：', error);
          // 更新消息状态为发送失败
          const failedMessages = messages.map(msg => {
            if (msg.id === userMessage.id) {
              return {
                ...msg,
                status: 'failed'
              };
            }
            return msg;
          });
          this.setData({
            messages: failedMessages
          });
        }
      }, 500);
    } catch (error) {
      console.error('发送消息失败：', error);
      wx.showToast({
        title: '发送消息失败，请重试',
        icon: 'none'
      });
    }
  },

  /**
   * 模拟客服回复
   */
  simulateServiceReply: function(userContent) {
    // 模拟回复延迟
    setTimeout(() => {
      // 简单的回复逻辑
      const replies = [
        '您好，请问有什么可以帮助您的？',
        '感谢您的咨询，我们会尽快处理您的问题。',
        '请问您需要了解商品的哪些信息呢？',
        '好的，我明白了，正在为您查询相关信息...',
        '感谢您的反馈，我们会持续改进服务质量。',
        '您可以查看商品详情页获取更多信息。',
        '如有其他问题，欢迎随时咨询。'
      ];

      // 随机选择一个回复
      const randomReply = replies[Math.floor(Math.random() * replies.length)];

      // 创建客服消息
      const messageId = this.data.messageId;
      const serviceMessage = {
        id: `msg_${messageId}`,
        type: 'service',
        content: randomReply,
        timestamp: new Date().getTime(),
        status: 'sent',
        avatar: this.data.serviceAvatar
      };

      // 添加到消息列表
      const messages = [...this.data.messages, serviceMessage];
      this.setData({
        messages: messages,
        messageId: messageId + 1 // 正确更新消息ID
      });

      // 滚动到底部
      this.scrollToBottom();

      // 保存聊天历史
      this.saveChatHistory();
    }, 1000);
  },

  /**
   * 滚动到底部
   */
  scrollToBottom: function() {
    // 使用setTimeout确保DOM更新后再滚动
    setTimeout(() => {
      this.setData({
        scrollToView: 'scrollBottom'
      });
    }, 100);
  },

  /**
   * 返回上一页
   */
  goBack: function() {
    wx.navigateBack();
  },

  /**
   * 跳转到图片分析页面
   */
  goToImageAnalysis: function() {
    wx.navigateTo({
      url: '/pages/imageAnalysis/imageAnalysis'
    }).catch(err => {
      console.error('跳转到图片分析页面失败：', err);
      wx.showToast({
        title: '图片分析功能暂时不可用',
        icon: 'none'
      });
    });
  },

  /**
   * 预览图片
   */
  previewImage: function(e) {
    const url = e.currentTarget.dataset.url;
    if (url) {
      wx.previewImage({
        urls: [url],
        current: url
      }).catch(err => {
        console.error('预览图片失败：', err);
        wx.showToast({
          title: '预览图片失败',
          icon: 'none'
        });
      });
    }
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
            
            // 设置图片预览URL
            that.setData({
              previewImageUrl: tempFilePath,
              uploadProgress: 0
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
   * 取消图片预览
   */
  cancelImagePreview: function() {
    this.setData({
      previewImageUrl: '',
      uploadProgress: 0
    });
  },

  /**
   * 模拟图片上传到服务器
   * @param {string} localFilePath 本地图片路径
   * @return {Promise<string>} 服务器返回的图片URL
   */
  uploadImageToServer: function(localFilePath) {
    return new Promise((resolve, reject) => {
      const that = this;
      let progress = 0;
      
      // 模拟上传进度
      const progressInterval = setInterval(() => {
        progress += 10;
        if (progress <= 100) {
          that.setData({ uploadProgress: progress });
        } else {
          clearInterval(progressInterval);
        }
      }, 200);
      
      // 模拟图片上传延迟
      setTimeout(() => {
        clearInterval(progressInterval);
        try {
          // 模拟图片上传成功，返回一个模拟的服务器URL
          const serverUrl = `https://example.com/images/${Date.now()}.jpg`;
          resolve(serverUrl);
        } catch (error) {
          reject(new Error('图片上传失败：' + error.message));
        }
      }, 2000);
    });
  },

  /**
   * 上传图片
   */
  uploadImage: function() {
    if (!this.data.previewImageUrl) {
      wx.showToast({
        title: '请先选择图片',
        icon: 'none'
      });
      return;
    }
    
    const that = this;
    
    // 设置上传状态
    this.setData({
      isUploading: true,
      uploadProgress: 0
    });
    
    // 上传图片到服务器
      this.uploadImageToServer(this.data.previewImageUrl)
        .then(serverImageUrl => {
          console.log('图片上传成功，服务器URL：', serverImageUrl);
          
          // 创建消息内容
          const content = this.data.inputContent.trim();
          
          // 创建图片消息
          const messageId = this.data.messageId;
          // 验证图片URL有效性
          let validImageUrl = serverImageUrl;
          if (!isValidImageUrl(serverImageUrl)) {
            validImageUrl = getDefaultImage('product');
          }
          const imageMessage = {
            id: `msg_${messageId}`,
            type: 'user',
            content: content,
            imageUrl: validImageUrl,
            timestamp: new Date().getTime(),
            status: 'sending',
            avatar: this.data.userInfo.avatarUrl || this.data.defaultAvatar
          };

          // 添加到消息列表
          const messages = [...this.data.messages, imageMessage];
          that.setData({
            messages: messages,
            inputContent: '', // 清空输入框
            messageId: messageId + 1, // 更新消息ID
            previewImageUrl: '', // 清空预览图片
            isUploading: false, // 结束上传状态
            uploadProgress: 0, // 重置上传进度
            isSendBtnEnabled: false // 重置发送按钮状态
          });

        // 滚动到底部
        that.scrollToBottom();

        // 模拟图片发送延迟
        setTimeout(() => {
          // 更新消息状态为已发送
          const updatedMessages = messages.map(msg => {
            if (msg.id === imageMessage.id) {
              return {
                ...msg,
                status: 'delivered'
              };
            }
            return msg;
          });

          that.setData({
            messages: updatedMessages
          });

          // 保存聊天历史
          that.saveChatHistory();

          // 模拟客服回复
          that.simulateServiceReply(content || '图片消息');
        }, 500);
        
        wx.showToast({
          title: '图片上传成功',
          icon: 'success'
        });
      })
      .catch(error => {
        console.error('图片上传失败：', error);
        that.setData({
          isUploading: false, // 结束上传状态
          uploadProgress: 0 // 重置上传进度
        });
        wx.showToast({
          title: '图片上传失败：' + error.message,
          icon: 'none',
          duration: 2000
        });
      });
  },

  /**
   * 接收图片消息
   * @param {Object} imageData 图片数据，包含imageUrl和可选的content
   */
  receiveImageMessage: function(imageData) {
    const messageId = this.data.messageId;
    // 验证图片URL有效性
    let validImageUrl = imageData.imageUrl;
    if (!isValidImageUrl(imageData.imageUrl)) {
      validImageUrl = getDefaultImage('product');
    }
    const imageMessage = {
      id: `msg_${messageId}`,
      type: 'user',
      content: imageData.content || '',
      imageUrl: validImageUrl,
      timestamp: new Date().getTime(),
      status: 'sending',
      avatar: this.data.userInfo.avatarUrl || this.data.defaultAvatar
    };

    // 添加到消息列表
    const messages = [...this.data.messages, imageMessage];
    this.setData({
      messages: messages,
      messageId: messageId + 1 // 更新消息ID
    });

    // 滚动到底部
    this.scrollToBottom();

    // 模拟图片发送延迟
    setTimeout(() => {
      // 更新消息状态为已发送
      const updatedMessages = messages.map(msg => {
        if (msg.id === imageMessage.id) {
          return {
            ...msg,
            status: 'delivered'
          };
        }
        return msg;
      });

      this.setData({
        messages: updatedMessages
      });

      // 保存聊天历史
      this.saveChatHistory();

      // 模拟客服回复
      this.simulateServiceReply(imageData.content || '图片消息');
    }, 1000);
  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh: function () {
    // 下拉刷新可以加载更早的聊天记录
    wx.stopPullDownRefresh();
  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom: function () {
    // 触底加载更多聊天记录
  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage: function () {
    return {
      title: '客服聊天',
      path: '/pages/chat/chat'
    };
  }
});
