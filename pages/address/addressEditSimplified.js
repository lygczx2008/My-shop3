// addressEditSimplified.js - 极简版地址编辑页逻辑
Page({
  data: {
    // 地址信息
    address: {
      id: '',
      consignee: '',
      phone: '',
      province: '北京市',
      city: '北京市',
      district: '东城区',
      street: '',
      postalCode: '',
      isDefault: false
    },
    // 编辑模式
    isEdit: false,
    // 表单验证错误信息
    errors: {
      consignee: '',
      phone: '',
      street: ''
    },
    // 地区选择器
    showRegionPicker: false,
    // 地区数据
    provinces: ['北京市', '上海市', '广东省', '江苏省', '浙江省', '四川省', '湖北省', '湖南省', '河南省', '山东省'],
    cities: ['北京市'],
    districts: ['东城区', '西城区', '朝阳区', '丰台区', '石景山区', '海淀区'],
    // 当前选中的地区索引
    regionIndex: [0, 0, 0]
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
    // 检查是否是编辑模式
    if (options.id) {
      this.setData({
        isEdit: true
      });
      // 延迟加载地址，避免页面跳转超时
      setTimeout(() => {
        this.loadAddress(options.id);
      }, 50);
    }
    
    // 快速初始化城市列表
    this.initCities();
  },
  
  /**
   * 初始化城市列表
   */
  initCities: function() {
    // 从外部文件引入省市区三级联动数据
    this.regionData = require('../../utils/regionData.js');
    
    // 默认使用北京市的城市列表
    const defaultProvinces = this.data.provinces;
    const defaultProvince = defaultProvinces[0];
    const provinceData = this.regionData[defaultProvince] || {};
    const defaultCities = Object.keys(provinceData);
    const defaultCity = defaultCities[0] || '';
    const defaultDistricts = provinceData[defaultCity] || ['东城区'];
    
    this.setData({
      cities: defaultCities,
      districts: defaultDistricts
    });
  },
  
  /**
   * 加载地址
   */
  loadAddress: function(id) {
    const addresses = wx.getStorageSync('addresses') || [];
    const address = addresses.find(item => item.id === id);
    
    if (address) {
      this.setData({
        address: address
      });
      
      // 初始化地区选择器索引
      this.initRegionIndex(address);
    }
  },
  
  /**
   * 初始化地区选择器索引
   */
  initRegionIndex: function(address) {
    const { provinces } = this.data;
    let provinceIndex = provinces.indexOf(address.province);
    if (provinceIndex === -1) provinceIndex = 0;
    
    // 获取省份对应的城市列表
    const province = provinces[provinceIndex];
    const provinceData = this.regionData && this.regionData[province] || {};
    const cities = Object.keys(provinceData);
    let cityIndex = cities.indexOf(address.city);
    if (cityIndex === -1) cityIndex = 0;
    
    // 获取城市对应的区县列表
    const city = cities[cityIndex] || '';
    const districts = provinceData[city] || ['东城区'];
    let districtIndex = districts.indexOf(address.district);
    if (districtIndex === -1) districtIndex = 0;
    
    // 更新地区选择器数据和索引
    this.setData({
      cities: cities,
      districts: districts,
      regionIndex: [provinceIndex, cityIndex, districtIndex]
    });
  },

  /**
   * 输入框输入事件
   */
  onInput: function(e) {
    const field = e.currentTarget.dataset.field;
    const value = e.detail.value;
    
    // 更新地址信息
    this.setData({
      [`address.${field}`]: value
    });
    
    // 清除该字段的错误信息
    if (this.data.errors[field]) {
      this.setData({
        [`errors.${field}`]: ''
      });
    }
  },

  /**
   * 切换默认地址
   */
  toggleDefault: function() {
    this.setData({
      'address.isDefault': !this.data.address.isDefault
    });
  },
  
  /**
   * 显示地区选择器
   */
  showRegionPicker: function() {
    this.setData({
      showRegionPicker: true
    });
  },
  
  /**
   * 隐藏地区选择器
   */
  hideRegionPicker: function() {
    this.setData({
      showRegionPicker: false
    });
  },
  
  /**
   * 地区选择变化事件
   */
  onRegionChange: function(e) {
    const value = e.detail.value;
    const { provinces } = this.data;
    
    // 获取当前选中的省市区
    const province = provinces[value[0]];
    const provinceData = this.regionData && this.regionData[province] || {};
    const cities = Object.keys(provinceData);
    const city = cities[value[1]] || '';
    const districts = provinceData[city] || ['东城区'];
    
    // 更新地址信息
    this.setData({
      regionIndex: value,
      cities: cities,
      districts: districts,
      'address.province': province,
      'address.city': city,
      'address.district': districts[value[2]] || ''
    });
  },
  
  /**
   * 确认地区选择
   */
  confirmRegion: function() {
    this.setData({
      showRegionPicker: false
    });
  },
  
  /**
   * 输入框失去焦点
   */
  onInputBlur: function(e) {
    const field = e.currentTarget.dataset.field;
    this.validateField(field);
  },
  
  /**
   * 验证单个字段
   */
  validateField: function(field) {
    const address = this.data.address;
    const errors = this.data.errors;
    let isError = false;
    
    switch (field) {
      case 'consignee':
        if (!address.consignee || address.consignee.trim() === '') {
          errors.consignee = '请输入收货人姓名';
          isError = true;
        } else {
          errors.consignee = '';
        }
        break;
      case 'phone':
        const phoneReg = /^1[3-9]\d{9}$/;
        if (!address.phone) {
          errors.phone = '请输入手机号码';
          isError = true;
        } else if (!phoneReg.test(address.phone)) {
          errors.phone = '请输入正确的手机号码';
          isError = true;
        } else {
          errors.phone = '';
        }
        break;
      case 'street':
        if (!address.street || address.street.trim() === '') {
          errors.street = '请输入详细地址';
          isError = true;
        } else {
          errors.street = '';
        }
        break;
      default:
        break;
    }
    
    // 更新错误信息
    this.setData({
      errors: errors
    });
    
    return !isError;
  },

  /**
   * 表单验证
   */
  validateForm: function() {
    const address = this.data.address;
    const errors = {
      consignee: '',
      phone: '',
      street: ''
    };
    
    // 验证收货人
    if (!address.consignee || address.consignee.trim() === '') {
      errors.consignee = '请输入收货人姓名';
    }
    
    // 验证手机号
    const phoneReg = /^1[3-9]\d{9}$/;
    if (!address.phone) {
      errors.phone = '请输入手机号码';
    } else if (!phoneReg.test(address.phone)) {
      errors.phone = '请输入正确的手机号码';
    }
    
    // 验证详细地址
    if (!address.street || address.street.trim() === '') {
      errors.street = '请输入详细地址';
    }
    
    // 更新错误信息
    this.setData({
      errors: errors
    });
    
    // 检查是否有错误
    return !Object.values(errors).some(error => error !== '');
  },

  /**
   * 保存地址
   */
  saveAddress: function() {
    // 表单验证
    if (!this.validateForm()) {
      return;
    }
    
    let address = this.data.address;
    
    // 直接保存到本地存储
    this.saveAddressToLocal(address);
  },
  
  /**
   * 保存地址到本地存储
   */
  saveAddressToLocal: function(address) {
    try {
      let addresses = wx.getStorageSync('addresses') || [];
      
      // 确保地址数据格式正确
      if (!Array.isArray(addresses)) {
        addresses = [];
      }
      
      // 检查是否需要设置为默认地址
      if (address.isDefault) {
        // 如果是默认地址，取消其他地址的默认标记
        addresses = addresses.map(item => {
          return {
            ...item,
            isDefault: false
          };
        });
      } else {
        // 如果不是默认地址，检查是否有其他默认地址
        const hasDefault = addresses.some(item => item.isDefault && item.id !== address.id);
        if (!hasDefault && addresses.length > 0) {
          // 如果没有其他默认地址，且存在其他地址，则不允许取消当前地址的默认状态
          address.isDefault = true;
        }
      }
      
      if (this.data.isEdit) {
        // 编辑地址
        addresses = addresses.map(item => {
          if (item.id === address.id) {
            return address;
          }
          return item;
        });
      } else {
        // 新增地址
        // 生成唯一ID
        address.id = 'addr_' + Date.now() + Math.floor(Math.random() * 1000);
        
        // 如果是第一个地址，自动设为默认地址
        if (addresses.length === 0) {
          address.isDefault = true;
        }
        
        addresses.push(address);
      }
      
      // 保存到本地存储
      wx.setStorageSync('addresses', addresses);
      
      // 返回地址列表页
      wx.navigateBack({
        delta: 1
      });
      
      wx.showToast({
        title: this.data.isEdit ? '修改成功' : '添加成功',
        icon: 'success'
      });
    } catch (err) {
      console.error('保存地址到本地存储失败：', err);
      
      wx.showToast({
        title: '保存失败，请重试',
        icon: 'none'
      });
    }
  }
});
