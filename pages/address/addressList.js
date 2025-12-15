// addressList.js - 收货地址列表页逻辑
Page({
  data: {
    addresses: [],
    selectedAddressId: '',
    loading: false,
    jumping: false
  },

  /**
   * 返回上一页
   */
  navigateBack: function() {
    wx.navigateBack();
  },
  
  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: function (options) {
    console.log('收货地址列表页加载', options);
    
    // 检查是否是选择模式
    const mode = options.mode || '';
    this.setData({
      isSelectMode: mode === 'select'
    });
    
    // 如果是从订单页跳转过来，需要记录选中的地址ID
    if (options.selectedId) {
      this.setData({
        selectedAddressId: options.selectedId
      });
    }
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow: function () {
    console.log('收货地址列表页显示');
    // 加载地址列表
    this.loadAddresses();
  },

  /**
   * 加载地址列表
   */
  loadAddresses: function() {
    try {
      const app = getApp();
      
      // 检查用户登录状态
      if (!app.globalData.isLogin || !app.globalData.userInfo) {
        // 用户未登录，尝试从本地存储获取用户信息
        const userInfo = wx.getStorageSync('userInfo');
        if (userInfo) {
          app.globalData.userInfo = userInfo;
          app.globalData.isLogin = true;
        } else {
          // 如果本地也没有用户信息，显示登录提示
          this.showLoginTip();
          return;
        }
      }
      
      // 检查云开发是否可用，直接从本地加载地址，避免云端集合不存在的问题
      console.log('直接从本地存储获取地址列表，避免云端集合不存在问题');
      this.loadAddressesFromLocal();
    } catch (error) {
      console.error('加载地址列表失败：', error);
      wx.showToast({
        title: '加载地址失败',
        icon: 'none',
        duration: 2000
      });
    }
  },
  
  /**
   * 从云端加载地址列表
   */
  loadAddressesFromCloud: function() {
    const app = getApp();
    const db = wx.cloud.database();
    
    wx.showLoading({
      title: '加载中...',
      mask: true
    });
    
    db.collection('addresses')
      .where({
        openId: app.globalData.userInfo.openId
      })
      .get()
      .then(res => {
        wx.hideLoading();
        
        console.log('从云端加载地址成功：', res.data);
        let addresses = res.data;
        
        // 如果云端没有地址，尝试从本地获取
        if (addresses.length === 0) {
          addresses = wx.getStorageSync('addresses') || [];
          console.log('云端没有地址，从本地获取：', addresses);
        } else {
          // 将云端地址保存到本地
          wx.setStorageSync('addresses', addresses);
          console.log('云端地址保存到本地成功');
        }
        
        this.setData({
          addresses: addresses
        });
      })
      .catch(err => {
        wx.hideLoading();
        console.error('从云端加载地址失败：', err);
        
        // 从本地存储获取地址列表
        this.loadAddressesFromLocal();
        
        // 显示错误提示
        wx.showToast({
          title: '加载地址失败，使用本地数据',
          icon: 'none'
        });
      });
  },
  
  /**
   * 从本地存储获取地址列表
   */
  loadAddressesFromLocal: function() {
    try {
      // 从本地存储获取地址列表
      let addresses = wx.getStorageSync('addresses') || [];
      
      // 确保地址数据格式正确
      if (!Array.isArray(addresses)) {
        addresses = [];
        console.warn('地址数据格式错误，重置为[]');
        wx.setStorageSync('addresses', addresses);
      }
      
      this.setData({
        addresses: addresses
      });
    } catch (err) {
      console.error('从本地存储获取地址列表失败：', err);
      this.setData({
        addresses: []
      });
    }
  },

  /**
   * 新增地址
   */
  addAddress: function() {
    wx.navigateTo({
      url: '/pages/address/addressEdit'
    });
  },

  /**
   * 编辑地址
   */
  editAddress: function(e) {
    // 防止重复点击
    if (this.data.jumping) {
      return;
    }
    
    try {
      // 获取地址ID
      const addressId = e.currentTarget.dataset.id;
      
      // 确保地址ID有效
      if (!addressId) {
        wx.showToast({
          title: '地址ID无效',
          icon: 'none'
        });
        return;
      }
      
      // 设置跳转中状态
      this.setData({
        jumping: true
      });
      
      // 显示加载提示
      wx.showLoading({
        title: '跳转中...',
        mask: true
      });
      
      // 执行跳转
      wx.navigateTo({
        url: `/pages/address/addressEdit?id=${addressId}`,
        success: () => {
          console.log('编辑地址跳转成功');
        },
        fail: (error) => {
          console.error('编辑地址跳转失败:', error);
          
          // 显示错误提示
          wx.showToast({
            title: '跳转失败，请重试',
            icon: 'none'
          });
        },
        complete: () => {
          // 隐藏加载提示
          wx.hideLoading();
          
          // 重置跳转状态
          setTimeout(() => {
            this.setData({
              jumping: false
            });
          }, 300);
        }
      });
    } catch (error) {
      console.error('编辑地址异常:', error);
      
      // 隐藏加载提示
      wx.hideLoading();
      
      // 重置跳转状态
      this.setData({
        jumping: false
      });
      
      // 显示错误提示
      wx.showToast({
        title: '操作异常，请重试',
        icon: 'none'
      });
    }
  },

  /**
   * 删除地址
   */
  deleteAddress: function(e) {
    const addressId = e.currentTarget.dataset.id;
    const that = this;
    
    wx.showModal({
      title: '提示',
      content: '确定要删除该地址吗？',
      success: function(res) {
        if (res.confirm) {
          // 显示加载状态
          that.setData({
            loading: true
          });
          
          // 直接从本地存储删除地址，避免云端集合不存在问题
          console.log('直接从本地存储删除地址，避免云端集合不存在问题');
          that.deleteAddressFromLocal(addressId);
        }
      }
    });
  },
  
  /**
   * 从云端删除地址
   */
  deleteAddressFromCloud: function(cloudId, localId) {
    const app = getApp();
    const db = wx.cloud.database();
    
    wx.showLoading({
      title: '删除中...',
      mask: true
    });
    
    db.collection('addresses')
      .doc(cloudId)
      .remove()
      .then(res => {
        wx.hideLoading();
        console.log('从云端删除地址成功：', res);
        
        // 同步到本地存储
        this.deleteAddressFromLocal(localId);
      })
      .catch(err => {
        wx.hideLoading();
        console.error('从云端删除地址失败：', err);
        
        // 从本地存储删除地址
        this.deleteAddressFromLocal(localId);
        
        // 显示错误提示
        wx.showToast({
          title: '删除失败，本地删除成功',
          icon: 'none'
        });
      });
  },
  
  /**
   * 从本地存储删除地址
   */
  deleteAddressFromLocal: function(addressId) {
    // 删除地址
    let addresses = wx.getStorageSync('addresses') || [];
    
    // 检查删除的是否是默认地址
    const deletedAddress = addresses.find(address => address.id === addressId);
    const wasDefault = deletedAddress && deletedAddress.isDefault;
    
    // 删除地址
    addresses = addresses.filter(address => address.id !== addressId);
    
    // 如果删除的是默认地址，且还有其他地址，则将第一个地址设为默认
    if (wasDefault && addresses.length > 0) {
      addresses[0].isDefault = true;
    }
    
    // 保存到本地存储
    wx.setStorageSync('addresses', addresses);
    
    // 更新页面数据并重置加载状态
    this.setData({
      addresses: addresses,
      loading: false
    });
    
    wx.showToast({
      title: '删除成功',
      icon: 'success',
      duration: 2000
    });
  },

  /**
   * 设置默认地址
   */
  setDefaultAddress: function(e) {
    const addressId = e.currentTarget.dataset.id;
    
    // 先从本地设置默认地址
    let addresses = wx.getStorageSync('addresses') || [];
    addresses = addresses.map(addr => {
      return {
        ...addr,
        isDefault: addr.id === addressId ? true : false
      };
    });
    
    wx.setStorageSync('addresses', addresses);
    
    // 更新页面数据
    this.setData({
      addresses: addresses
    });
    
    // 直接显示设置成功，不尝试同步到云端，避免集合不存在问题
    wx.showToast({
      title: '设置成功',
      icon: 'success'
    });
  },
  
  /**
   * 同步默认地址到云端
   */
  setDefaultAddressToCloud: function(addressId, openId) {
    const db = wx.cloud.database();
    
    wx.showLoading({
      title: '同步中...',
      mask: true
    });
    
    // 先将所有地址设置为非默认
    db.collection('addresses')
      .where({
        openId: openId
      })
      .update({
        data: {
          isDefault: false
        }
      })
      .then(() => {
        console.log('所有地址设置为非默认成功');
        
        // 将指定地址设置为默认
        return db.collection('addresses')
          .doc(addressId)
          .update({
            data: {
              isDefault: true
            }
          });
      })
      .then(() => {
        wx.hideLoading();
        console.log('设置默认地址到云端成功');
        
        wx.showToast({
          title: '设置成功',
          icon: 'success'
        });
      })
      .catch(err => {
        wx.hideLoading();
        console.error('设置默认地址到云端失败：', err);
        
        wx.showToast({
          title: '设置成功，云端同步失败',
          icon: 'none'
        });
      });
  },

  /**
   * 选择地址
   */
  selectAddress: function(e) {
    const addressId = e.currentTarget.dataset.id;
    const address = this.data.addresses.find(item => item.id === addressId);
    
    if (!address) {
      wx.showToast({
        title: '地址信息错误',
        icon: 'none'
      });
      return;
    }
    
    // 如果是选择模式，将地址存储到本地并返回
    if (this.data.isSelectMode) {
      try {
        // 统一地址数据格式，确保字段完整
        const normalizedAddress = this.normalizeAddressForCheckout(address);
        
        // 存储选中的地址到临时存储
        wx.setStorageSync('selectedAddress', normalizedAddress);
        
        // 显示选择成功提示
        wx.showToast({
          title: '地址选择成功',
          icon: 'success',
          duration: 1500
        });
        
        // 返回上一页
        wx.navigateBack({
          success: () => {
            console.log('成功返回订单页面，地址已标准化');
          },
          fail: (err) => {
            console.error('返回订单页面失败:', err);
            // 如果返回失败，跳转到订单页面
            wx.navigateTo({
              url: '/pages/checkout/checkout'
            });
          }
        });
        
      } catch (error) {
        console.error('存储地址失败:', error);
        wx.showToast({
          title: '地址选择失败',
          icon: 'none'
        });
      }
    } else {
      // 普通模式，触发地址选择事件
      const pages = getCurrentPages();
      const prevPage = pages[pages.length - 2];
      if (prevPage && prevPage.onAddressSelected) {
        prevPage.onAddressSelected(address);
        wx.navigateBack();
      }
    }
  },

  /**
   * 标准化地址数据格式，确保结算页面能正确解析
   * @param {Object} address 原始地址数据
   * @return {Object} 标准化后的地址数据
   */
  normalizeAddressForCheckout: function(address) {
    return {
      // 基础信息
      id: address.id || address._id || '',
      _id: address._id || address.id || '',
      userId: address.userId || address.openId || '',
      
      // 联系人信息 - 统一使用name字段
      name: address.name || address.consignee || '',
      consignee: address.consignee || address.name || '', // 保持兼容性
      phone: address.phone || '',
      
      // 地址信息 - 统一使用address字段
      province: address.province || '',
      city: address.city || '',
      district: address.district || '',
      address: address.address || address.street || '', // 优先使用address，fallback到street
      street: address.street || address.address || '', // 保持兼容性
      
      // 其他信息
      postalCode: address.postalCode || '',
      isDefault: address.isDefault || false,
      createTime: address.createTime || new Date().toISOString()
    };
  },
  
  /**
   * 显示登录提示
   */
  showLoginTip: function() {
    wx.showModal({
      title: '提示',
      content: '请先登录',
      confirmText: '去登录',
      success: (res) => {
        if (res.confirm) {
          wx.navigateTo({
            url: '/pages/profile/profile'
          });
        }
      }
    });
  }
});