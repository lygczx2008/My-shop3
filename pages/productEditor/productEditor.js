// productEditor.js - 商品编辑页面逻辑

// 导入云开发
const db = wx.cloud.database();
const _ = db.command;

// 价格格式化工具
const priceFormatter = {
  format: (value) => {
    const num = parseFloat(value);
    if (isNaN(num)) return '0.00';
    return num.toFixed(2);
  },
  
  validate: (value) => {
    const regex = /^\d*\.?\d{0,2}$/;
    return regex.test(value);
  },
  
  sanitize: (value) => {
    return value.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1');
  }
};

// SKU生成器
const skuGenerator = {
  generate: (category = 'GEN', timestamp = Date.now()) => {
    const categoryCode = category.toUpperCase().substring(0, 3);
    const timeCode = timestamp.toString().slice(-6);
    const randomCode = Math.floor(Math.random() * 100).toString().padStart(2, '0');
    return `${categoryCode}${timeCode}${randomCode}`;
  }
};

// 图片压缩工具
const imageProcessor = {
  compress: async (src) => {
    return new Promise((resolve) => {
      wx.getImageInfo({
        src: src,
        success: (res) => {
          const canvas = wx.createCanvasContext('compressCanvas');
          const maxSize = 1200; // 商品图片最大尺寸
          let { width, height } = res;
          
          // 计算压缩尺寸
          if (width > height) {
            if (width > maxSize) {
              height = (height * maxSize) / width;
              width = maxSize;
            }
          } else {
            if (height > maxSize) {
              width = (width * maxSize) / height;
              height = maxSize;
            }
          }
          
          canvas.drawImage(src, 0, 0, width, height);
          canvas.draw(false, () => {
            wx.canvasToTempFilePath({
              canvasId: 'compressCanvas',
              quality: 0.8,
              success: (canvasRes) => {
                resolve(canvasRes.tempFilePath);
              },
              fail: () => resolve(src)
            });
          });
        },
        fail: () => resolve(src)
      });
    });
  }
};

Page({
  data: {
    // 页面模式: add/edit/view
    mode: 'add',
    
    // 商品ID
    productId: null,
    
    // 表单数据
    formData: {
      name: '',
      category: '',
      sku: '',
      description: '',
      price: '0.00',
      originalPrice: '',
      stock: 0,
      images: [],
      tags: []
    },
    
    // 商品属性
    attributes: [],
    
    // 分类数据
    categories: [],
    selectedCategory: null,
    showCategoryPicker: false,
    
    // 属性编辑
    showAttributeModal: false,
    newAttribute: {
      name: '',
      value: ''
    },
    
    // 标签输入
    tagInput: '',
    
    // UI状态
    isSaving: false,
    isUploading: false,
    uploadProgress: 0
  },

  onLoad: function (options) {
    console.log('商品编辑页面加载', options);
    
    // 获取页面模式
    let mode = 'add';
    if (options.id) {
      mode = options.mode || 'edit';
      this.setData({
        productId: options.id,
        mode: mode
      });
    }
    
    this.setData({ mode });
    
    // 加载分类数据
    this.loadCategories();
    
    // 根据模式加载商品数据
    if (mode === 'edit' || mode === 'view') {
      this.loadProductDetail();
    } else {
      // 新商品自动生成SKU
      const autoSku = skuGenerator.generate('NEW');
      this.setData({
        'formData.sku': autoSku
      });
    }
  },

  // 加载商品详情
  loadProductDetail: async function() {
    if (!this.data.productId) return;

    try {
      wx.showLoading({
        title: '加载中...'
      });

      const result = await db.collection('products')
        .doc(this.data.productId)
        .get();

      const product = result.data;
      
      // 格式化数据
      const formData = {
        name: product.name || '',
        category: product.category || '',
        sku: product.sku || '',
        description: product.description || '',
        price: priceFormatter.format(product.price || 0),
        originalPrice: priceFormatter.format(product.originalPrice || 0),
        stock: product.stock || 0,
        images: product.images || [],
        tags: product.tags || []
      };

      this.setData({
        formData: formData,
        attributes: product.attributes || [],
        selectedCategory: product.category
      });

    } catch (error) {
      console.error('加载商品详情失败:', error);
      
      // 如果是集合不存在错误，显示空表单
      if (error.errCode === -502005) {
        console.log('商品集合不存在，显示空表单');
        wx.showToast({
          title: '商品集合未初始化',
          icon: 'none'
        });
      } else {
        wx.showToast({
          title: '加载失败，请重试',
          icon: 'none'
        });
      }
    } finally {
      wx.hideLoading();
    }
  },

  // 加载分类数据
  loadCategories: async function() {
    try {
      // 先尝试从数据库加载
      const result = await db.collection('categories')
        .orderBy('sort', 'asc')
        .get();

      const categories = result.data;
      
      // 如果没有分类数据，提供默认分类
      if (categories.length === 0) {
        this.setDefaultCategories();
      } else {
        this.setData({
          categories: categories
        });
      }

    } catch (error) {
      console.error('加载分类失败:', error);
      
      // 检查是否是集合不存在的错误
      if (error.errCode === -502005) {
        console.log('分类集合不存在，使用默认分类');
      }
      
      // 使用本地默认分类
      this.setDefaultCategories();
    }
  },

  // 设置默认分类
  setDefaultCategories: function() {
    const defaultCategories = [
      { id: 'cat_001', name: '车载音乐', sort: 1 },
      { id: 'cat_002', name: '高品质音乐', sort: 2 },
      { id: 'cat_003', name: '热门流行', sort: 3 },
      { id: 'cat_004', name: '经典怀旧', sort: 4 },
      { id: 'cat_005', name: 'DJ电音', sort: 5 }
    ];
    
    this.setData({
      categories: defaultCategories
    });
  },

  // 保存默认分类
  saveDefaultCategories: async function(categories) {
    try {
      // 检查集合是否存在
      const collectionRef = db.collection('categories');
      
      // 尝试获取集合信息，如果失败则跳过保存
      await collectionRef.count();
      
      const batch = db.batch();
      categories.forEach(category => {
        batch.collection('categories').add({
          data: {
            ...category,
            createTime: new Date(),
            updateTime: new Date()
          }
        });
      });
      
      await batch.commit();
    } catch (error) {
      console.error('保存默认分类失败:', error);
    }
  },

  // 返回上一页
  goBack: function() {
    wx.navigateBack();
  },

  // 商品名称输入
  onNameInput: function(e) {
    const value = e.detail.value;
    this.setData({
      'formData.name': value
    });
  },

  // SKU输入
  onSkuInput: function(e) {
    const value = e.detail.value;
    this.setData({
      'formData.sku': value
    });
  },

  // 描述输入
  onDescriptionInput: function(e) {
    const value = e.detail.value;
    this.setData({
      'formData.description': value
    });
  },

  // 价格输入
  onPriceInput: function(e) {
    const value = priceFormatter.sanitize(e.detail.value);
    this.setData({
      'formData.price': value
    });
  },

  // 原价输入
  onOriginalPriceInput: function(e) {
    const value = priceFormatter.sanitize(e.detail.value);
    this.setData({
      'formData.originalPrice': value
    });
  },

  // 库存减少
  decreaseStock: function() {
    const stock = Math.max(0, this.data.formData.stock - 1);
    this.setData({
      'formData.stock': stock
    });
  },

  // 库存增加
  increaseStock: function() {
    const stock = this.data.formData.stock + 1;
    this.setData({
      'formData.stock': stock
    });
  },

  // 库存输入
  onStockInput: function(e) {
    let value = parseInt(e.detail.value) || 0;
    if (value < 0) value = 0;
    if (value > 99999) value = 99999;
    
    this.setData({
      'formData.stock': value
    });
  },

  // 选择图片
  chooseImage: async function() {
    if (this.data.isUploading) return;

    const remainingCount = 9 - this.data.formData.images.length;
    if (remainingCount <= 0) {
      wx.showToast({
        title: '最多上传9张图片',
        icon: 'none'
      });
      return;
    }

    try {
      const result = await wx.chooseMedia({
        count: remainingCount,
        mediaType: ['image'],
        sourceType: ['album', 'camera'],
        maxDuration: 30,
        camera: 'back'
      });

      const images = result.tempFiles;
      await this.uploadImages(images);

    } catch (error) {
      console.error('选择图片失败:', error);
    }
  },

  // 上传图片
  uploadImages: async function(images) {
    this.setData({
      isUploading: true,
      uploadProgress: 0
    });

    try {
      const uploadPromises = images.map(async (image, index) => {
        // 压缩图片
        const compressedImage = await imageProcessor.compress(image.tempFilePath);
        
        // 生成云存储文件名
        const ext = image.tempFilePath.match(/\.(\w+)$/)[1];
        const fileName = `products/${Date.now()}_${index}.${ext}`;
        
        // 上传到云存储
        const uploadResult = await wx.cloud.uploadFile({
          cloudPath: fileName,
          filePath: compressedImage,
          onUploadProgress: (res) => {
            const progress = Math.round((res.loaded / res.total) * 100);
            this.setData({
              uploadProgress: progress
            });
          }
        });

        return uploadResult.fileID;
      });

      const uploadedUrls = await Promise.all(uploadPromises);
      
      // 更新图片列表
      const newImages = [...this.data.formData.images, ...uploadedUrls];
      this.setData({
        'formData.images': newImages,
        isUploading: false,
        uploadProgress: 0
      });

    } catch (error) {
      console.error('上传图片失败:', error);
      this.setData({
        isUploading: false,
        uploadProgress: 0
      });
      
      wx.showToast({
        title: '上传失败，请重试',
        icon: 'none'
      });
    }
  },

  // 预览图片
  previewImage: function(e) {
    const index = e.currentTarget.dataset.index;
    const images = this.data.formData.images;
    
    wx.previewImage({
      current: images[index],
      urls: images
    });
  },

  // 删除图片
  deleteImage: function(e) {
    const index = e.currentTarget.dataset.index;
    const images = [...this.data.formData.images];
    images.splice(index, 1);
    
    this.setData({
      'formData.images': images
    });
  },

  // 显示分类选择器
  showCategoryPicker: function() {
    if (this.data.mode === 'view') return;
    this.setData({
      showCategoryPicker: true
    });
  },

  // 隐藏分类选择器
  hideCategoryPicker: function() {
    this.setData({
      showCategoryPicker: false
    });
  },

  // 选择分类
  selectCategory: function(e) {
    const category = e.currentTarget.dataset.category;
    this.setData({
      selectedCategory: category
    });
  },

  // 确认分类
  confirmCategory: function() {
    if (!this.data.selectedCategory) {
      wx.showToast({
        title: '请选择分类',
        icon: 'none'
      });
      return;
    }

    this.setData({
      'formData.category': this.data.selectedCategory.name,
      showCategoryPicker: false
    });
  },

  // 添加属性
  addAttribute: function() {
    this.setData({
      showAttributeModal: true,
      newAttribute: {
        name: '',
        value: ''
      }
    });
  },

  // 隐藏属性弹窗
  hideAttributeModal: function() {
    this.setData({
      showAttributeModal: false,
      newAttribute: {
        name: '',
        value: ''
      }
    });
  },

  // 属性名称输入
  onAttributeNameInput: function(e) {
    const value = e.detail.value;
    this.setData({
      'newAttribute.name': value
    });
  },

  // 属性值输入
  onAttributeValueInput: function(e) {
    const value = e.detail.value;
    this.setData({
      'newAttribute.value': value
    });
  },

  // 确认属性
  confirmAttribute: function() {
    const { name, value } = this.data.newAttribute;
    
    if (!name.trim()) {
      wx.showToast({
        title: '请输入属性名称',
        icon: 'none'
      });
      return;
    }

    if (!value.trim()) {
      wx.showToast({
        title: '请输入属性值',
        icon: 'none'
      });
      return;
    }

    // 检查重复
    const isDuplicate = this.data.attributes.some(attr => attr.name === name);
    if (isDuplicate) {
      wx.showToast({
        title: '属性名称已存在',
        icon: 'none'
      });
      return;
    }

    const attributes = [...this.data.attributes, { name, value }];
    this.setData({
      attributes: attributes,
      showAttributeModal: false
    });
  },

  // 属性输入
  onAttributeInput: function(e) {
    const index = e.currentTarget.dataset.index;
    const value = e.detail.value;
    const attributes = [...this.data.attributes];
    attributes[index].value = value;
    
    this.setData({
      attributes: attributes
    });
  },

  // 标签输入
  onTagInput: function(e) {
    const value = e.detail.value;
    this.setData({
      tagInput: value
    });
  },

  // 添加标签
  addTag: function() {
    const tag = this.data.tagInput.trim();
    
    if (!tag) return;
    
    if (this.data.formData.tags.includes(tag)) {
      wx.showToast({
        title: '标签已存在',
        icon: 'none'
      });
      return;
    }

    if (this.data.formData.tags.length >= 10) {
      wx.showToast({
        title: '最多添加10个标签',
        icon: 'none'
      });
      return;
    }

    const tags = [...this.data.formData.tags, tag];
    this.setData({
      'formData.tags': tags,
      tagInput: ''
    });
  },

  // 删除标签
  removeTag: function(e) {
    const index = e.currentTarget.dataset.index;
    const tags = [...this.data.formData.tags];
    tags.splice(index, 1);
    
    this.setData({
      'formData.tags': tags
    });
  },

  // 验证表单
  validateForm: function() {
    const formData = this.data.formData;
    
    // 必填字段验证
    if (!formData.name.trim()) {
      wx.showToast({
        title: '请输入商品名称',
        icon: 'none'
      });
      return false;
    }

    if (formData.name.trim().length < 2) {
      wx.showToast({
        title: '商品名称至少2个字符',
        icon: 'none'
      });
      return false;
    }

    if (!formData.category.trim()) {
      wx.showToast({
        title: '请选择商品分类',
        icon: 'none'
      });
      return false;
    }

    if (!formData.sku.trim()) {
      wx.showToast({
        title: '请输入SKU编码',
        icon: 'none'
      });
      return false;
    }

    if (!priceFormatter.validate(formData.price)) {
      wx.showToast({
        title: '请输入有效的价格',
        icon: 'none'
      });
      return false;
    }

    const price = parseFloat(formData.price);
    if (price <= 0) {
      wx.showToast({
        title: '价格必须大于0',
        icon: 'none'
      });
      return false;
    }

    if (formData.images.length === 0) {
      wx.showToast({
        title: '请至少上传一张商品图片',
        icon: 'none'
      });
      return false;
    }

    return true;
  },

  // 保存商品
  saveProduct: async function() {
    if (this.data.isSaving || this.data.mode === 'view') return;

    // 验证表单
    if (!this.validateForm()) return;

    this.setData({
      isSaving: true
    });

    try {
      wx.showLoading({
        title: '保存中...'
      });

      const formData = this.data.formData;
      const now = new Date();
      
      // 构建商品数据
      const productData = {
        name: formData.name.trim(),
        category: formData.category.trim(),
        sku: formData.sku.trim(),
        description: formData.description.trim(),
        price: parseFloat(formData.price),
        originalPrice: parseFloat(formData.originalPrice) || null,
        stock: formData.stock,
        images: formData.images,
        tags: formData.tags,
        attributes: this.data.attributes,
        status: 'active', // 新商品默认上架
        updateTime: now
      };

      if (this.data.mode === 'add') {
        // 新增商品
        productData.createTime = now;
        await db.collection('products').add({
          data: productData
        });

      } else {
        // 更新商品
        await db.collection('products')
          .doc(this.data.productId)
          .update({
            data: productData
          });
      }

      wx.hideLoading();
      wx.showToast({
        title: '保存成功',
        icon: 'success'
      });

      // 延迟返回，让用户看到成功提示
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);

    } catch (error) {
      wx.hideLoading();
      console.error('保存商品失败:', error);
      
      wx.showToast({
        title: '保存失败，请重试',
        icon: 'none'
      });
    } finally {
      this.setData({
        isSaving: false
      });
    }
  }
});