// pages/admin/goodsEdit/goodsEdit.js - Product edit page
const db = wx.cloud.database();

// Import admin auth middleware
import { adminAuthMiddleware } from '../../../utils/adminAuth';

Page({
  data: {
    submitting: false, // Submit loading status
    goodsId: '',      // Current goods ID
    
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
      mainImgUrl: '',     // Current main image URL for display
      detailImgsTemp: [], // Temporary detail image paths
      detailImgsFileIDs: [], // Uploaded detail image fileIDs
      detailImgsUrls: []   // Current detail image URLs for display
    },
    
    // Display images (combines current and temporary images)
    displayDetailImages: []
  },

  /**
   * Lifecycle function - Called when page loads
   */
  async onLoad(options) {
    // Admin authentication
    const authPassed = await adminAuthMiddleware(this);
    if (!authPassed) return;
    
    // Get goods ID from options
    if (!options.goodsId) {
      wx.showToast({ title: '商品ID不存在', icon: 'none' });
      wx.navigateBack();
      return;
    }
    
    this.setData({ goodsId: options.goodsId });
    
    // Load product data
    await this.loadProductData();
  },

  /**
   * Load product data from database
   */
  async loadProductData() {
    try {
      wx.showLoading({ title: '加载中...', mask: true });
      
      // Get product data from database
      const result = await db.collection('goods').doc(this.data.goodsId).get();
      
      if (!result.data) {
        throw new Error('商品不存在');
      }
      
      const productData = result.data;
      
      // Get temp URLs for images
      const fileIDs = [productData.mainImg, ...(productData.detailImgs || [])];
      const tempUrlsResult = await wx.cloud.getTempFileURL({
        fileList: fileIDs.filter(Boolean)
      });
      
      // Assign temp URLs to images
      const tempUrls = tempUrlsResult.fileList.map(fileInfo => fileInfo.tempFileURL || '');
      const mainImgUrl = tempUrls[0] || '';
      const detailImgsUrls = tempUrls.slice(1);
      
      // Prepare form data
      const formData = {
        goodsName: productData.goodsName,
        price: productData.price,
        originalPrice: productData.originalPrice,
        specs: productData.specs || [{ size: '', stock: '' }],
        storageType: productData.storageType,
        supportedFormats: productData.supportedFormats ? productData.supportedFormats.join(',') : '',
        interfaceType: productData.interfaceType,
        tags: productData.tags ? productData.tags.join(',') : '',
        mainImgFileID: productData.mainImg,
        mainImgUrl: mainImgUrl,
        detailImgsFileIDs: productData.detailImgs || [],
        detailImgsUrls: detailImgsUrls,
        mainImgTemp: '',
        detailImgsTemp: []
      };
      
      this.setData({
        goodsForm: formData,
        displayDetailImages: detailImgsUrls
      });
      
      wx.hideLoading();
    } catch (error) {
      console.error('Load product data error:', error);
      wx.hideLoading();
      wx.showToast({ title: '加载失败，请重试', icon: 'none' });
      wx.navigateBack();
    }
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
      wx.showToast({ title: '至少保留一个规格', icon: 'none' });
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
          'goodsForm.mainImgTemp': tempFilePath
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
      'goodsForm.mainImgFileID': '',
      'goodsForm.mainImgUrl': ''
    });
  },

  /**
   * Choose detail images
   */
  chooseDetailImages() {
    const totalCurrentImages = this.data.displayDetailImages.length;
    const maxCount = 16 - totalCurrentImages;
    
    if (maxCount <= 0) {
      wx.showToast({ title: '最多只能上传16张详情图', icon: 'none' });
      return;
    }
    
    wx.chooseImage({
      count: maxCount,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePaths = res.tempFilePaths;
        
        // Update temp images
        const newTempImgs = [...this.data.goodsForm.detailImgsTemp, ...tempFilePaths];
        
        // Update display images (current images + new temp images)
        const displayImages = [...this.data.displayDetailImages, ...tempFilePaths];
        
        this.setData({
          'goodsForm.detailImgsTemp': newTempImgs,
          displayDetailImages: displayImages
        });
      }
    });
  },

  /**
   * Delete detail image
   */
  deleteDetailImage(e) {
    const index = e.currentTarget.dataset.index;
    const currentDetailCount = this.data.goodsForm.detailImgsUrls.length;
    
    if (index < currentDetailCount) {
      // Delete from existing images
      const updatedUrls = [...this.data.goodsForm.detailImgsUrls];
      const updatedFileIDs = [...this.data.goodsForm.detailImgsFileIDs];
      updatedUrls.splice(index, 1);
      updatedFileIDs.splice(index, 1);
      
      // Update display images (remaining current images + temp images)
      const displayImages = [...updatedUrls, ...this.data.goodsForm.detailImgsTemp];
      
      this.setData({
        'goodsForm.detailImgsUrls': updatedUrls,
        'goodsForm.detailImgsFileIDs': updatedFileIDs,
        displayDetailImages: displayImages
      });
    } else {
      // Delete from temp images
      const tempIndex = index - currentDetailCount;
      const updatedTempImgs = [...this.data.goodsForm.detailImgsTemp];
      updatedTempImgs.splice(tempIndex, 1);
      
      // Update display images (current images + remaining temp images)
      const displayImages = [...this.data.goodsForm.detailImgsUrls, ...updatedTempImgs];
      
      this.setData({
        'goodsForm.detailImgsTemp': updatedTempImgs,
        displayDetailImages: displayImages
      });
    }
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
   * Upload all modified images
   * @returns {Promise<{mainImgFileID: string, detailImgsFileIDs: Array<string>}>}
   */
  async uploadModifiedImages() {
    try {
      const goodsForm = this.data.goodsForm;
      const uploadResults = {
        mainImgFileID: goodsForm.mainImgFileID,
        detailImgsFileIDs: [...goodsForm.detailImgsFileIDs]
      };

      // Upload main image if changed
      if (goodsForm.mainImgTemp) {
        // Generate unique file name
        const mainImgName = `main_${Date.now()}_${Math.random().toString(36).substr(2, 9)}.jpg`;
        uploadResults.mainImgFileID = await this.uploadImage(goodsForm.mainImgTemp, mainImgName);
      }

      // Upload new detail images
      if (goodsForm.detailImgsTemp.length > 0) {
        const detailPromises = goodsForm.detailImgsTemp.map((tempPath, index) => {
          const detailImgName = `detail_${Date.now()}_${index}_${Math.random().toString(36).substr(2, 9)}.jpg`;
          return this.uploadImage(tempPath, detailImgName);
        });
        
        const newDetailFileIDs = await Promise.all(detailPromises);
        uploadResults.detailImgsFileIDs = [...uploadResults.detailImgsFileIDs, ...newDetailFileIDs];
      }

      return uploadResults;
    } catch (error) {
      console.error('Upload modified images error:', error);
      throw error;
    }
  },

  /**
   * Validate form data
   * @returns {boolean} - Whether form is valid
   */
  validateForm() {
    const form = this.data.goodsForm;
    
    // Validate required fields
    if (!form.goodsName.trim()) {
      wx.showToast({ title: '请输入商品名称', icon: 'none' });
      return false;
    }
    
    if (!form.price) {
      wx.showToast({ title: '请输入售价', icon: 'none' });
      return false;
    }
    
    if (!form.mainImgTemp && !form.mainImgFileID) {
      wx.showToast({ title: '请上传主图', icon: 'none' });
      return false;
    }
    
    // Validate specs
    for (const spec of form.specs) {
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
   * Submit form to update product
   */
  async submitForm(e) {
    try {
      // Form validation
      if (!this.validateForm()) return;
      
      this.setData({ submitting: true });
      wx.showLoading({ title: '保存中...', mask: true });
      
      // Get form data
      const formData = {...this.data.goodsForm, ...e.detail.value};
      
      // Upload modified images
      const imageUploadResults = await this.uploadModifiedImages();
      
      // Prepare product data for update
      const updateData = {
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
        updateTime: db.serverDate()
      };
      
      // Update database
      await db.collection('goods').doc(this.data.goodsId).update({
        data: updateData
      });
      
      wx.hideLoading();
      
      wx.showToast({
        title: '商品更新成功',
        icon: 'success'
      });
      
      // Go back to list page after success
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    } catch (error) {
      console.error('Update product error:', error);
      wx.hideLoading();
      this.setData({ submitting: false });
      
      wx.showToast({
        title: '更新失败，请重试',
        icon: 'none'
      });
    }
  }
});