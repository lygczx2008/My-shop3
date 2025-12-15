// pages/admin/index/index.js - Product management homepage
const db = wx.cloud.database();
const _ = db.command;

// Import admin auth middleware
import { adminAuthMiddleware } from '../../../utils/adminAuth';

Page({
  data: {
    productList: [], // Product list data
    page: 1,         // Current page
    pageSize: 10,     // Page size
    hasMore: true,    // Whether has more data
    showDeleteModal: false, // Delete confirm modal
    deleteGoodsId: '', // GoodsId to delete
    showStatusModal: false, // Status change confirm modal
    statusModalContent: '', // Status change modal content
    pendingStatusChange: null // Store pending status change data
  },

  /**
   * Lifecycle function - Called when page loads
   */
  async onLoad(options) {
    // Admin authentication
    const authPassed = await adminAuthMiddleware(this);
    if (!authPassed) return;
    
    // Load initial data
    this.loadProductList();
  },

  /**
   * Load product list from database
   * @param {boolean} reset - Whether to reset page number
   */
  async loadProductList(reset = false) {
    try {
      wx.showLoading({
        title: '加载中...',
        mask: true
      });

      // Reset page if needed
      if (reset) {
        this.setData({
          page: 1,
          productList: [],
          hasMore: true
        });
      }

      const currentPage = this.data.page;

      // Query goods collection
      const result = await db.collection('goods')
        .orderBy('createTime', 'desc')
        .skip((currentPage - 1) * this.data.pageSize)
        .limit(this.data.pageSize)
        .get();

      if (result.data.length > 0) {
        // Calculate total stock for each product
      const products = result.data.map(product => {
        // Calculate total stock by summing specs array
        let totalStock = 0;
        if (product.specs && Array.isArray(product.specs)) {
          totalStock = product.specs.reduce((sum, spec) => sum + spec.stock, 0);
        }
        
        return {
          ...product,
          totalStock: totalStock,
          mainImgUrl: '', // Will be filled with temp URL later
          loading: true,   // Image loading status
          imageError: false, // Image loading error status
          operationLoading: false // Operation loading status
        };
      });

        // Get temp URLs for main images
        const fileIDs = products.map(product => product.mainImg);
        if (fileIDs.length > 0) {
          const tempUrlsResult = await wx.cloud.getTempFileURL({
            fileList: fileIDs
          });

          // Assign temp URLs to products
          tempUrlsResult.fileList.forEach((fileInfo, index) => {
            if (fileInfo.tempFileURL) {
              products[index].mainImgUrl = fileInfo.tempFileURL;
            }
          });
        }

        // Update product list
        this.setData({
          productList: [...this.data.productList, ...products],
          page: currentPage + 1,
          hasMore: products.length === this.data.pageSize
        });
      } else {
        this.setData({
          hasMore: false
        });
      }

      wx.hideLoading();
    } catch (error) {
      wx.hideLoading();
      console.error('Load product list error:', error);
      
      // 简化错误处理：直接检查错误代码
      console.log('Error errCode:', error.errCode);
      console.log('Error errMsg:', error.errMsg);
      
      // 只有当错误是集合不存在时，才显示"商品集合尚未创建"的提示
      if (error.errCode === -502005 || error.errMsg.includes('collection not exists')) {
        this.setData({
          productList: [],
          hasMore: false
        });
        
        // 显示友好提示，引导管理员先添加商品
        wx.showToast({
          title: '商品集合尚未创建，先添加商品吧',
          icon: 'none',
          duration: 3000
        });
      } else {
        // 其他错误，显示通用错误提示
        this.setData({
          productList: [],
          hasMore: false
        });
        
        wx.showToast({
          title: '加载商品列表失败，请重试',
          icon: 'none',
          duration: 3000
        });
      }
    }
  },

  /**
   * Load more products
   */
  loadMore() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadProductList();
    }
  },

  /**
   * Go to add goods page
   */
  goToAddGoods() {
    wx.navigateTo({
      url: '/pages/admin/goodsAdd/goodsAdd'
    });
  },

  /**
   * Go to edit goods page
   */
  goToEditGoods(e) {
    const index = e.currentTarget.dataset.index;
    const goodsId = e.currentTarget.dataset.goodsid;
    const productItem = this.data.productList[index];
    
    // Use the correct document ID for navigation
    const actualDocId = this.getDocumentId(productItem);
    
    wx.navigateTo({
      url: `/pages/admin/goodsEdit/goodsEdit?goodsId=${actualDocId}`
    });
  },

  /**
   * Toggle goods on/off sale status
   */
  toggleStatus(e) {
    const { index, goodsid, status } = e.currentTarget.dataset;
    const actionText = status ? '下架' : '上架';
    
    // Show custom confirmation dialog for status change
    this.setData({
      showStatusModal: true,
      statusModalContent: `确定要${actionText}该商品吗？`,
      pendingStatusChange: {
        e: e,
        index: index,
        goodsid: goodsid,
        status: status
      }
    });
  },
  
  /**
   * Cancel status change
   */
  cancelStatusChange() {
    this.setData({
      showStatusModal: false,
      pendingStatusChange: null
    });
  },
  
  /**
   * Confirm status change
   */
  async confirmStatusChange() {
    if (this.data.pendingStatusChange) {
      await this.executeToggleStatus(this.data.pendingStatusChange.e);
    }
    
    // Close the modal
    this.setData({
      showStatusModal: false,
      pendingStatusChange: null
    });
  },
  
  /**
   * Execute the toggle status operation
   */
  async executeToggleStatus(e) {
    try {
      const { index, goodsid, status } = e.currentTarget.dataset;
      
      if (index === undefined || index === null || !this.data.productList[index]) {
        wx.showToast({
          title: '商品不存在',
          icon: 'none'
        });
        return;
      }
      
      // Set operation loading status
      this.setData({
        [`productList[${index}].operationLoading`]: true
      });
      
      // Update database with timeout
      const productItem = this.data.productList[index];
      
      // Get the correct document ID from the product item
      const actualDocId = this.getDocumentId(productItem);
      
      if (!actualDocId) {
        throw new Error('无效的商品ID');
      }
      
      const updatePromise = db.collection('goods').doc(actualDocId).update({
        data: {
          isOnSale: !status,
          updateTime: db.serverDate()
        }
      });
      
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('状态更新超时')), 10000);
      });
      
      await Promise.race([updatePromise, timeoutPromise]);

      // Update local data with precise path for better performance
      this.setData({
        [`productList[${index}].isOnSale`]: !status,
        [`productList[${index}].operationLoading`]: false
      });

      wx.showToast({
        title: status ? '下架成功' : '上架成功',
        icon: 'success',
        duration: 1500
      });
    } catch (error) {
      console.error('Toggle status error:', error);
      const { goodsid } = e.currentTarget.dataset;
      const index = this.data.productList.findIndex(item => item.goodsId === goodsid);
      
      // Reset loading status
      if (index !== -1) {
        this.setData({
          [`productList[${index}].operationLoading`]: false
        });
      }
      
      // Show error message with retry option
      wx.showModal({
        title: '操作失败',
        content: `更新状态失败：${this.getFriendlyErrorMessage(error)}，是否重试？`,
        success: (res) => {
          if (res.confirm) {
            this.toggleStatus(e); // Retry operation
          }
        }
      });
    }
  },

  /**
   * Show delete confirm modal
   */
  showDeleteConfirm(e) {
    const { goodsid } = e.currentTarget.dataset;
    this.setData({
      showDeleteModal: true,
      deleteGoodsId: goodsid
    });
  },

  /**
   * Cancel delete
   */
  cancelDelete() {
    this.setData({
      showDeleteModal: false,
      deleteGoodsId: ''
    });
  },

  /**
   * Get user-friendly error message
   */
  getFriendlyErrorMessage(error) {
    const errorMsg = error.errMsg || error.message || '';
    
    // Common error patterns and their friendly messages
    const errorPatterns = {
      'collection.doc.fail': '商品ID不能为空，请重试',
      'docId must not be empty': '商品ID无效，请刷新页面后重试',
      'permission denied': '操作权限不足，请联系管理员',
      'timeout': '网络请求超时，请检查网络连接',
      'delete failed': '删除商品失败',
      'update failed': '更新商品失败',
      'not found': '商品不存在或已被删除'
    };
    
    // Check for matching error patterns
    for (const [pattern, friendlyMsg] of Object.entries(errorPatterns)) {
      if (errorMsg.includes(pattern)) {
        return friendlyMsg;
      }
    }
    
    // Handle specific error codes
    if (error.errCode === -1) {
      return '操作失败，请检查参数后重试';
    }
    
    // Default generic error message
    return '操作失败，请稍后重试';
  },
  
  /**
   * Get the correct document ID for a product item
   * @param {Object} productItem - Product item object
   * @returns {string} - The correct document ID to use for database operations
   */
  getDocumentId(productItem) {
    if (!productItem) return null;
    
    // Priority order: _id (database-generated) > goodsId (custom-generated) > id (fallback)
    return productItem._id || productItem.goodsId || productItem.id || null;
  },
  
  /**
   * Confirm delete
   */
  async confirmDelete() {
    // Store goodsId in a local variable before clearing it
    const goodsId = this.data.deleteGoodsId;
    
    try {
      if (!goodsId) return;
      
      const index = this.data.productList.findIndex(item => item.goodsId === goodsId);
      
      // Set operation loading status if product is found
      if (index !== -1) {
        this.setData({
          [`productList[${index}].operationLoading`]: true
        });
      }
      
      // Hide modal first to improve user experience
      this.setData({
        showDeleteModal: false
      });
      
      // Get the actual document ID for database operation
      const productItem = this.data.productList[index];
      if (!productItem) {
        throw new Error('商品不存在');
      }
      
      // Use _id directly as the document ID
      const actualDocId = productItem._id;
      if (!actualDocId) {
        // Fallback to goodsId if _id is not available
        const fallbackItem = this.data.productList.find(item => item.goodsId === goodsId);
        const fallbackDocId = fallbackItem ? (fallbackItem.goodsId || fallbackItem.id) : null;
        if (!fallbackDocId) {
          throw new Error('无效的商品ID');
        }
        // Force reload the list since ID is inconsistent
        this.loadProductList(true);
        throw new Error('商品信息不一致，请重试');
      }
      
      // Execute delete operation
      await db.collection('goods').doc(actualDocId).remove();

      // Update local data with filter for better performance
      const updatedList = this.data.productList.filter(item => item.goodsId !== goodsId);
      
      this.setData({
        productList: updatedList,
        deleteGoodsId: ''
      });

      wx.showToast({
        title: '删除成功',
        icon: 'success',
        duration: 1500
      });
    } catch (error) {
      console.error('Delete error:', error);
      
      // Show error message with retry option
      wx.showModal({
        title: '删除失败',
        content: `删除商品失败：${this.getFriendlyErrorMessage(error)}，是否重试？`,
        success: (res) => {
          if (res.confirm) {
            // Reopen delete modal for retry using the stored goodsId
            this.setData({
              showDeleteModal: true,
              deleteGoodsId: goodsId
            });
          } else {
            // Clear the goodsId if not retrying
            this.setData({ deleteGoodsId: '' });
          }
        },
        fail: () => {
          // Clear the goodsId on failure
          this.setData({ deleteGoodsId: '' });
        }
      });
    } finally {
      // Ensure modal is closed and loading status is reset
      this.setData({
        showDeleteModal: false
      });
    }
  },

  /**
   * Lifecycle function - Called when page shows
   */
  onShow() {
    // Reload data when page shows to get latest changes
    this.loadProductList(true);
  },

  /**
   * Pull down to refresh
   */
  onPullDownRefresh() {
    this.loadProductList(true).then(() => {
      wx.stopPullDownRefresh();
    });
  },

  /**
   * Handle image load success
   */
  onImageLoad(e) {
    const index = e.currentTarget.dataset.index;
    const productList = [...this.data.productList];
    productList[index].loading = false;
    productList[index].imageError = false;
    this.setData({
      productList
    });
  },

  /**
   * Handle image load error
   */
  onImageError(e) {
    const index = e.currentTarget.dataset.index;
    const productList = [...this.data.productList];
    productList[index].loading = false;
    productList[index].imageError = true;
    this.setData({
      productList
    });
  },

  /**
   * Retry loading image
   */
  retryLoadImage(e) {
    const index = e.currentTarget.dataset.index;
    const productList = [...this.data.productList];
    // Reset loading status and retry
    productList[index].loading = true;
    productList[index].imageError = false;
    // Force reloading by adding timestamp
    const originalUrl = productList[index].mainImgUrl;
    productList[index].mainImgUrl = originalUrl.includes('?') 
      ? originalUrl.replace(/\?.*$/, '') + '?' + Date.now()
      : originalUrl + '?' + Date.now();
    this.setData({
      productList
    });
  }
});