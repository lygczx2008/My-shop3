// profileEdit.js - 个人资料编辑页面逻辑
Page({
  data: {
    // 用户信息
    userInfo: {},
    
    // 当前日期，用于日期选择器
    currentDate: '',
    
    // 性别索引，用于性别选择器
    genderIndex: 2, // 默认保密
    
    // 个人简介字数
    introLength: 0
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: function (options) {
    console.log('个人资料编辑页面加载');
    
    // 设置当前日期
    const now = new Date();
    const currentDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    this.setData({
      currentDate: currentDate
    });
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow: function () {
    console.log('个人资料编辑页面显示');
    
    // 获取用户信息
    this.getUserInfo();
  },

  /**
   * 获取用户信息
   */
  getUserInfo: function() {
    const userInfo = wx.getStorageSync('userInfo') || {};
    
    // 确保gender字段有默认值
    if (userInfo.gender === undefined) {
      userInfo.gender = -1; // -1: 保密, 0: 女, 1: 男
    }
    
    // 设置性别索引
    let genderIndex = 2; // 默认保密
    if (userInfo.gender === 1) {
      genderIndex = 0;
    } else if (userInfo.gender === 0) {
      genderIndex = 1;
    }
    
    // 计算简介字数
    const introLength = (userInfo.introduction || '').length;
    
    this.setData({
      userInfo: userInfo,
      genderIndex: genderIndex,
      introLength: introLength
    });
  },

  /**
   * 处理头像点击事件
   */
  onAvatarClick: function() {
    console.log('头像点击');
    
    // 选择图片
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        console.log('选择图片成功：', res);
        
        // 预览图片
        this.previewAvatar(res.tempFilePaths[0]);
      },
      fail: (err) => {
        console.error('选择图片失败：', err);
      }
    });
  },

  /**
   * 预览头像
   */
  previewAvatar: function(tempFilePath) {
    console.log('预览头像：', tempFilePath);
    
    // 显示图片预览
    wx.previewImage({
      urls: [tempFilePath],
      success: (res) => {
        console.log('预览图片成功');
        
        // 提示用户是否使用该图片
        wx.showModal({
          title: '更换头像',
          content: '确定要使用这张图片作为头像吗？',
          success: (modalRes) => {
            if (modalRes.confirm) {
              // 更新头像
              this.updateAvatar(tempFilePath);
            }
          }
        });
      },
      fail: (err) => {
        console.error('预览图片失败：', err);
      }
    });
  },

  /**
   * 更新头像
   */
  updateAvatar: function(tempFilePath) {
    wx.showLoading({
      title: '上传中...'
    });
    
    // 在本地环境下，直接使用临时路径作为头像
    // 实际项目中应该上传到服务器
    setTimeout(() => {
      wx.hideLoading();
      
      // 更新用户信息
      const updatedUserInfo = {
        ...this.data.userInfo,
        avatarUrl: tempFilePath
      };
      
      this.setData({
        userInfo: updatedUserInfo
      });
      
      wx.showToast({
        title: '头像更新成功',
        icon: 'success'
      });
    }, 1000);
  },

  /**
   * 处理昵称输入
   */
  onNickNameInput: function(e) {
    const nickName = e.detail.value;
    
    this.setData({
      'userInfo.nickName': nickName
    });
  },

  /**
   * 处理姓名输入
   */
  onRealNameInput: function(e) {
    const realName = e.detail.value;
    
    this.setData({
      'userInfo.realName': realName
    });
  },

  /**
   * 处理性别变化
   */
  onGenderChange: function(e) {
    const gender = parseInt(e.currentTarget.dataset.gender);
    
    this.setData({
      'userInfo.gender': gender
    });
  },

  /**
   * 处理性别选择器变化
   */
  onGenderPickerChange: function(e) {
    const genderIndex = e.detail.value;
    let gender = -1; // 保密
    
    if (genderIndex === 0) {
      gender = 1; // 男
    } else if (genderIndex === 1) {
      gender = 0; // 女
    }
    
    this.setData({
      'userInfo.gender': gender,
      genderIndex: genderIndex
    });
  },

  /**
   * 处理日期变化
   */
  onDateChange: function(e) {
    const birthDate = e.detail.value;
    
    this.setData({
      'userInfo.birthDate': birthDate
    });
  },

  /**
   * 处理手机号输入
   */
  onPhoneInput: function(e) {
    const phone = e.detail.value;
    
    this.setData({
      'userInfo.phone': phone
    });
  },

  /**
   * 处理邮箱输入
   */
  onEmailInput: function(e) {
    const email = e.detail.value;
    
    this.setData({
      'userInfo.email': email
    });
  },

  /**
   * 处理个人简介输入
   */
  onIntroductionInput: function(e) {
    const introduction = e.detail.value;
    
    // 计算简介字数
    const introLength = introduction.length;
    
    this.setData({
      'userInfo.introduction': introduction,
      introLength: introLength
    });
  },

  /**
   * 验证手机号
   */
  onVerifyPhone: function() {
    const phone = this.data.userInfo.phone || '';
    
    // 手机号格式验证
    if (!this.validatePhone(phone)) {
      wx.showToast({
        title: '请输入正确的手机号',
        icon: 'none'
      });
      return;
    }
    
    wx.showToast({
      title: '手机号验证功能暂未实现',
      icon: 'none'
    });
  },

  /**
   * 验证邮箱
   */
  onVerifyEmail: function() {
    const email = this.data.userInfo.email || '';
    
    // 邮箱格式验证
    if (!this.validateEmail(email)) {
      wx.showToast({
        title: '请输入正确的邮箱地址',
        icon: 'none'
      });
      return;
    }
    
    wx.showToast({
      title: '邮箱验证功能暂未实现',
      icon: 'none'
    });
  },

  /**
   * 手机号格式验证
   */
  validatePhone: function(phone) {
    const phoneRegex = /^1[3-9]\d{9}$/;
    return phoneRegex.test(phone);
  },

  /**
   * 邮箱格式验证
   */
  validateEmail: function(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },

  /**
   * 保存修改
   */
  onSaveClick: function() {
    console.log('保存修改');
    
    const userInfo = this.data.userInfo;
    
    // 验证必要信息
    if (!userInfo.nickName || userInfo.nickName.trim() === '') {
      wx.showToast({
        title: '请输入昵称',
        icon: 'none'
      });
      return;
    }
    
    // 验证手机号格式
    if (userInfo.phone && userInfo.phone.trim() !== '' && !this.validatePhone(userInfo.phone)) {
      wx.showToast({
        title: '请输入正确的手机号',
        icon: 'none'
      });
      return;
    }
    
    // 验证邮箱格式
    if (userInfo.email && userInfo.email.trim() !== '' && !this.validateEmail(userInfo.email)) {
      wx.showToast({
        title: '请输入正确的邮箱地址',
        icon: 'none'
      });
      return;
    }
    
    wx.showLoading({
      title: '保存中...'
    });
    
    // 保存到本地存储
    wx.setStorageSync('userInfo', userInfo);
    
    // 保存到数据库（模拟）
    setTimeout(() => {
      wx.hideLoading();
      
      wx.showToast({
        title: '保存成功',
        icon: 'success'
      });
      
      // 返回上一页
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    }, 1000);
  }
});
