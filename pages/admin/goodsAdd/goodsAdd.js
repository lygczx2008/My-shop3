// pages/admin/goodsAdd/goodsAdd.js - Product upload page
const db = wx.cloud.database();

// Import admin auth middleware
import { adminAuthMiddleware } from '../../../utils/adminAuth';

Page({
  data: {
    submitting: false, // Submit loading status
    
    // Form data
    goodsForm: {
      goodsName: '',
      price: '',
      originalPrice: '',
      specs: [
        { size: '', stock: '' }
      ],
      storageType: '',
      supportedFormats: '',
      interfaceType: '',
      tags: '',
      mainImgTemp: '',    // Temporary main image path
      mainImgFileID: '',  // Uploaded main image fileID
      detailImgsTemp: [], // Temporary detail image paths
      detailImgsFileIDs: [] // Uploaded detail image fileIDs
    }
  },

  /**
   * Lifecycle function - Called when page loads
   */
  async onLoad(options) {
    // Admin authentication
    const authPassed = await adminAuthMiddleware(this);
    if (!authPassed) return;
  },

  /**
   * Add spec row
   */
  addSpec() {
    const specs = [...this.data.goodsForm.specs];
    specs.push({ size: '', stock: '' });
    this.setData({
      'goodsForm.specs': specs
    });
  },

  /**
   * Remove spec row
   */
  removeSpec(e) {
    const index = e.currentTarget.dataset.index;
    if (this.data.goodsForm.specs.length <= 1) {
      wx.showToast({
        title: '至少保留一个规格',
        icon: 'none'
      });
      return;
    }
    
    const specs = [...this.data.goodsForm.specs];
    specs.splice(index, 1);
    this.setData({
      'goodsForm.specs': specs
    });
  },

  /**
   * Update spec input
   */
  onSpecInput(e) {
    const { index, field } = e.currentTarget.dataset;
    const value = e.detail.value;
    
    const specs = [...this.data.goodsForm.specs];
    specs[index][field] = value;
    this.setData({
      'goodsForm.specs': specs
    });
  },

  /**
   * Choose main image
   */
  chooseMainImage() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePath = res.tempFilePaths[0];
        this.setData({
          'goodsForm.mainImgTemp': tempFilePath,
          'goodsForm.mainImgFileID': '' // Reset fileID when new image is chosen
        });
      }
    });
  },

  /**
   * Delete main image
   */
  deleteMainImage() {
    this.setData({
      'goodsForm.mainImgTemp': '',
      'goodsForm.mainImgFileID': ''
    });
  },

  /**
   * Choose detail images
   */
  chooseDetailImages() {
    const maxCount = 16 - this.data.goodsForm.detailImgsTemp.length;
    if (maxCount <= 0) {
      wx.showToast({
        title: '最多只能上传16张详情图',
        icon: 'none'
      });
      return;
    }
    
    wx.chooseImage({
      count: maxCount,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePaths = res.tempFilePaths;
        this.setData({
          'goodsForm.detailImgsTemp': [...this.data.goodsForm.detailImgsTemp, ...tempFilePaths],
          'goodsForm.detailImgsFileIDs': [] // Reset fileIDs when new images are chosen
        });
      }
    });
  },

  /**
   * Delete detail image
   */
  deleteDetailImage(e) {
    const index = e.currentTarget.dataset.index;
    
    const tempImgs = [...this.data.goodsForm.detailImgsTemp];
    tempImgs.splice(index, 1);
    
    this.setData({
      'goodsForm.detailImgsTemp': tempImgs,
      'goodsForm.detailImgsFileIDs': [] // Reset fileIDs when images are deleted
    });
  },

  /**
   * Upload single image to cloud storage
   * @param {string} tempFilePath - Temporary file path
   * @param {string} fileName - File name in cloud storage
   * @returns {Promise<string>} - Uploaded fileID
   */
  async uploadImage(tempFilePath, fileName) {
    try {
      // Upload to cloud storage
      const uploadResult = await wx.cloud.uploadFile({
        cloudPath: `goods/${fileName}`,
        filePath: tempFilePath
      });
      
      if (uploadResult.fileID) {
        return uploadResult.fileID;
      } else {
        throw new Error('Upload failed: No fileID returned');
      }
    } catch (error) {
      console.error('Upload image error:', error);
      throw error;
    }
  },

  /**
   * Upload all images
   * @param {Object} formData - Form data with image paths
   * @returns {Promise<{mainImgFileID: string, detailImgsFileIDs: Array<string>}>}
   */
  async uploadAllImages(formData) {
    try {
      console.log('Uploading images with data:', JSON.stringify({
        mainImgTemp: formData.mainImgTemp ? 'available' : 'empty',
        detailImgsTempCount: formData.detailImgsTemp.length
      }));
      
      const uploadResults = {
        mainImgFileID: '',
        detailImgsFileIDs: []
      };

      // Upload main image
      if (formData.mainImgTemp) {
        // Generate unique file name
        const mainImgName = `main_${Date.now()}_${Math.random().toString(36).substr(2, 9)}.jpg`;
        console.log('Uploading main image:', mainImgName);
        uploadResults.mainImgFileID = await this.uploadImage(formData.mainImgTemp, mainImgName);
        console.log('Main image uploaded successfully:', uploadResults.mainImgFileID);
      }

      // Upload detail images
      if (formData.detailImgsTemp.length > 0) {
        console.log('Uploading detail images, count:', formData.detailImgsTemp.length);
        const detailPromises = formData.detailImgsTemp.map((tempPath, index) => {
          const detailImgName = `detail_${Date.now()}_${index}_${Math.random().toString(36).substr(2, 9)}.jpg`;
          return this.uploadImage(tempPath, detailImgName);
        });
        
        uploadResults.detailImgsFileIDs = await Promise.all(detailPromises);
        console.log('Detail images uploaded successfully, fileIDs:', uploadResults.detailImgsFileIDs);
      }

      return uploadResults;
    } catch (error) {
      console.error('Upload all images error:', JSON.stringify({
        message: error.message,
        stack: error.stack,
        errCode: error.errCode,
        errMsg: error.errMsg
      }));
      throw error;
    }
  },

  /**
   * Validate form data
   * @param {Object} formData - Form data to validate
   * @returns {boolean} - Whether form is valid
   */
  validateForm(formData) {
    // Validate required fields
    if (!formData.goodsName.trim()) {
      wx.showToast({ title: '请输入商品名称', icon: 'none' });
      return false;
    }
    
    if (!formData.price) {
      wx.showToast({ title: '请输入售价', icon: 'none' });
      return false;
    }
    
    if (!formData.mainImgTemp) {
      wx.showToast({ title: '请上传主图', icon: 'none' });
      return false;
    }
    
    // Validate specs
    for (const spec of formData.specs) {
      if (!spec.size.trim()) {
        wx.showToast({ title: '请输入规格容量', icon: 'none' });
        return false;
      }
      if (!spec.stock || parseInt(spec.stock) < 0) {
        wx.showToast({ title: '请输入有效库存', icon: 'none' });
        return false;
      }
    }
    
    return true;
  },

  /**
   * Submit form to add product
   */
  async submitForm(e) {
    try {
      // Get form data
      const formData = {...this.data.goodsForm, ...e.detail.value};
      
      // Form validation
      if (!this.validateForm(formData)) return;
      
      this.setData({ submitting: true });
      wx.showLoading({ title: '提交中...', mask: true });
      
      // Generate goods ID
      console.log('Generating goods ID...');
      const goodsIdResult = await wx.cloud.callFunction({
        name: 'generateGoodsId'
      });
      
      console.log('Goods ID generation result:', JSON.stringify(goodsIdResult.result));
      
      if (!goodsIdResult.result.success) {
        const errorMsg = goodsIdResult.result.error || '生成商品ID失败';
        throw new Error(`生成商品ID失败: ${errorMsg}`);
      }
      
      const goodsId = goodsIdResult.result.goodsId;
      console.log('Generated goods ID:', goodsId);
      
      // Upload images
      console.log('Uploading images...');
      const imageUploadResults = await this.uploadAllImages(formData);
      console.log('Image upload results:', JSON.stringify(imageUploadResults));
      
      // Prepare product data
      const productData = {
        goodsId: goodsId,
        goodsName: formData.goodsName.trim(),
        price: parseFloat(formData.price),
        originalPrice: formData.originalPrice ? parseFloat(formData.originalPrice) : null,
        specs: formData.specs.map(spec => ({
          size: spec.size.trim(),
          stock: parseInt(spec.stock)
        })),
        storageType: formData.storageType.trim(),
        supportedFormats: formData.supportedFormats.trim().split(',').map(format => format.trim()).filter(Boolean),
        interfaceType: formData.interfaceType.trim(),
        tags: formData.tags.trim().split(',').map(tag => tag.trim()).filter(Boolean),
        mainImg: imageUploadResults.mainImgFileID,
        detailImgs: imageUploadResults.detailImgsFileIDs,
        sales: 0,
        isOnSale: true,
        createTime: db.serverDate(),
        updateTime: db.serverDate()
      };
      
      console.log('Prepared product data:', JSON.stringify(productData));
      
      // Save to database
      console.log('Saving product to database...');
      const addResult = await db.collection('goods').add({
        data: productData
      });
      
      console.log('Product added to database successfully:', JSON.stringify(addResult));
      
      wx.hideLoading();
      
      wx.showToast({
        title: '商品添加成功',
        icon: 'success'
      });
      
      // Reset form
      this.setData({
        submitting: false,
        goodsForm: {
          goodsName: '',
          price: '',
          originalPrice: '',
          specs: [{ size: '', stock: '' }],
          storageType: '',
          supportedFormats: '',
          interfaceType: '',
          tags: '',
          mainImgTemp: '',
          mainImgFileID: '',
          detailImgsTemp: [],
          detailImgsFileIDs: []
        }
      });
      
      // Redirect to list page after success
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    } catch (error) {
      console.error('Submit form error:', JSON.stringify({
        message: error.message,
        stack: error.stack,
        errCode: error.errCode,
        errMsg: error.errMsg,
        originalError: error
      }, null, 2));
      
      wx.hideLoading();
      this.setData({ submitting: false });
      
      // 根据错误类型显示不同的提示信息
      let errorMessage = '添加失败，请重试';
      if (error.errCode === -502005 || error.errMsg.includes('collection not exists')) {
        errorMessage = '商品集合不存在，正在创建...';
        // 尝试创建商品集合
        try {
          console.log('尝试创建商品集合...');
          await wx.cloud.callFunction({
            name: 'createGoodsCollection'
          });
          console.log('商品集合创建成功');
          // 重新提交表单
          await this.submitForm(e);
          return;
        } catch (createError) {
          console.error('创建商品集合失败:', createError);
          errorMessage = '商品集合不存在，请联系管理员创建';
        }
      } else if (error.errCode === 4001 || error.errMsg.includes('permission denied')) {
        errorMessage = '权限不足，请检查云函数权限';
      } else if (error.errMsg.includes('uploadFile')) {
        errorMessage = '图片上传失败，请重试';
      }
      
      wx.showToast({
        title: errorMessage,
        icon: 'none',
        duration: 3000
      });
    }
  }
});