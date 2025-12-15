// cart.js - 购物车页面逻辑
const { handleImagePath, handleImagesInArray } = require('../../utils/imageUtils');
const { imageErrorHandler } = require('../../utils/imageErrorHandler');
const { preprocessCartItems, preprocessRecommendProducts } = require('../../utils/imagePreprocessor');

Page({
  data: {
    // 购物车商品列表
    cartItems: [],
    
    // 推荐商品列表
    recommendProducts: [],
    
    // 选择状态
    allSelected: false,
    selectedCount: 0,
    totalAmount: '0.00',
    
    // 删除确认
    showDeleteModal: false,
    deleteItemId: null,
    
    // 加载状态
    loading: false
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: function (options) {
    console.log('购物车页面加载');
    
    // 云开发环境已在app.js中初始化
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow: function () {
    try {
      console.log('购物车页面显示，开始加载数据');
      
      // 初始化页面状态
      try {
        this.setData({
          loading: false,
          cartItems: [],
          recommendProducts: [],
          selectedCount: 0,
          totalAmount: '0.00',
          allSelected: false
        });
      } catch (initError) {
        console.error('初始化页面状态失败：', initError);
        // 即使初始化失败，也要继续尝试加载数据
      }
      
      // 清理无效的购物车数据
      this.cleanInvalidCartData();
      
      // 调试本地存储的购物车数据
      this.debugLocalCart();
      
      // 加载购物车数据，使用Promise链式处理确保错误被捕获
      this.loadCartItems()
        .then(() => {
          console.log('购物车数据加载成功');
          // 验证购物车数据一致性
          this.validateCartData();
          // 更新底部导航购物车数量
          this.updateCartCount();
        })
        .catch(err => {
          console.error('加载购物车数据失败：', err);
          // 购物车数据加载失败时的额外处理
          try {
            console.log('购物车数据加载失败，确保使用模拟数据');
            // 显式调用模拟数据方法，确保数据可用
            this.useMockCartData();
            // 验证购物车数据一致性
            this.validateCartData();
            // 更新底部导航购物车数量
            this.updateCartCount();
          } catch (fallbackError) {
            console.error('购物车数据恢复失败：', fallbackError);
          }
        });
      
      // 延迟加载推荐商品，增加更长的延迟以确保购物车数据优先加载
      setTimeout(() => {
        try {
          // 记录推荐商品加载开始
          console.log('开始加载推荐商品');
          this.loadRecommendProducts();
        } catch (recommendError) {
          console.error('加载推荐商品过程中发生异常：', recommendError);
          // 显式调用模拟数据方法
          try {
            this.useMockRecommendData();
          } catch (fallbackError) {
            console.error('推荐商品数据恢复失败：', fallbackError);
          }
        }
      }, 300); // 增加延迟时间，减少并发压力
      
    } catch (error) {
      console.error('页面显示过程中发生严重错误：', error);
      // 确保基本数据显示
      try {
        // 显示更友好的错误提示
        wx.showToast({
          title: '页面加载遇到问题，正在使用备用数据',
          icon: 'none',
          duration: 2000
        });
        
        // 并行调用模拟数据方法，但添加超时保护
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error('模拟数据加载超时')), 1000);
        });
        
        Promise.race([
          Promise.all([
            this.useMockCartData(),
            this.useMockRecommendData()
          ]),
          timeoutPromise
        ]).then(() => {
          // 验证购物车数据一致性
          this.validateCartData();
          // 更新底部导航购物车数量
          this.updateCartCount();
        }).catch(timeoutError => {
          console.error('模拟数据加载超时或失败：', timeoutError);
        });
      } catch (recoveryError) {
        console.error('恢复页面数据失败：', recoveryError);
        // 最极端情况下的最后保障
        try {
          this.setData({
            loading: false,
            cartItems: [],
            recommendProducts: []
          });
          // 验证购物车数据一致性
          this.validateCartData();
          // 更新底部导航购物车数量
          this.updateCartCount();
        } catch (finalError) {
          console.error('最终数据重置也失败：', finalError);
        }
      }
    }
  },
  
  /**
   * 清理无效的购物车数据
   */
  cleanInvalidCartData: function() {
    console.log('=== 清理无效购物车数据开始 ===');
    
    const localCart = wx.getStorageSync('localCart') || [];
    
    // 导入图片工具函数
    const { handleImagePath, getDefaultImage } = require('../../utils/imageUtils');
    
    // 过滤出有效的购物车数据，并处理无效图片
    const validCart = localCart.filter(item => {
      return item && 
             typeof item === 'object' && 
             typeof item.id === 'string' && 
             typeof item.productId === 'string' && 
             typeof item.name === 'string' && 
             typeof item.quantity === 'number' && 
             item.quantity > 0;
    }).map(item => {
      // 处理图片URL，确保有效性
      const processedImage = handleImagePath(item.image, 'product');
      
      // 最终保障：如果处理后还是Steam URL，强制替换为默认图片
      const finalImage = processedImage.includes('steamcommunity.com') || processedImage.includes('steampowered.com') 
        ? getDefaultImage('product') 
        : processedImage;
      
      return {
        ...item,
        image: finalImage
      };
    });
    
    console.log(`清理前商品数量：${localCart.length}`);
    console.log(`清理后商品数量：${validCart.length}`);
    
    // 保存清理后的数据
    wx.setStorageSync('localCart', validCart);
    
    // 计算清理后的总数量
    const totalQuantity = validCart.reduce((total, item) => total + item.quantity, 0);
    console.log(`清理后总数量：${totalQuantity}`);
    
    console.log('=== 清理无效购物车数据结束 ===');
    
    return totalQuantity;
  },
  
  /**
   * 调试本地存储的购物车数据
   */
  debugLocalCart: function() {
    console.log('=== 调试购物车数据开始 ===');
    
    // 获取本地存储的购物车数据
    const localCart = wx.getStorageSync('localCart') || [];
    
    console.log('本地存储购物车数据：', localCart);
    console.log('本地存储购物车商品数量：', localCart.length);
    
    // 计算本地存储的商品总数量
    const localTotal = localCart.reduce((total, item) => {
      const quantity = item && typeof item === 'object' && typeof item.quantity === 'number' ? item.quantity : 0;
      console.log(`商品 ${item ? item.name : '未知'} 数量：${quantity}`);
      return total + quantity;
    }, 0);
    
    console.log('本地存储商品总数量：', localTotal);
    
    // 检查数据结构是否正确
    localCart.forEach((item, index) => {
      if (!item || typeof item !== 'object') {
        console.error(`索引 ${index} 数据格式错误：`, item);
      } else if (typeof item.quantity !== 'number') {
        console.error(`索引 ${index} 商品数量格式错误：`, item);
      } else if (item.quantity <= 0) {
        console.error(`索引 ${index} 商品数量无效：`, item);
      }
    });
    
    console.log('=== 调试购物车数据结束 ===');
  },
  
  /**
   * 验证购物车数据一致性
   */
  validateCartData: function() {
    try {
      // 从本地存储获取购物车数据
      const localCart = wx.getStorageSync('localCart') || [];
      const localTotal = localCart.reduce((total, item) => {
        if (item && typeof item === 'object' && typeof item.quantity === 'number') {
          return total + item.quantity;
        }
        return total;
      }, 0);
      
      // 计算页面显示的商品总数量
      const pageTotal = this.data.cartItems.reduce((total, item) => {
        if (item && typeof item === 'object' && typeof item.quantity === 'number') {
          return total + item.quantity;
        }
        return total;
      }, 0);
      
      console.log('验证购物车数据一致性：');
      console.log('本地存储商品数量：', localCart.length);
      console.log('本地存储商品总数量：', localTotal);
      console.log('页面显示商品数量：', this.data.cartItems.length);
      console.log('页面显示商品总数量：', pageTotal);
      
      // 如果数据不一致，尝试修复
      if (localTotal !== pageTotal) {
        console.warn('购物车数据不一致，尝试修复...');
        // 使用本地存储数据更新页面显示
        this.loadCartItems();
      }
    } catch (error) {
      console.error('验证购物车数据一致性失败：', error);
    }
  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh: function () {
    this.loadCartItems().then(() => {
      wx.stopPullDownRefresh();
    });
  },

  /**
   * 加载购物车商品
   */
  loadCartItems: function() {
    try {
      if (this.data.loading) return Promise.resolve();
      
      this.setData({ loading: true });
      
      try {
        // 优先从本地存储获取购物车数据
        const localCart = wx.getStorageSync('localCart') || [];
        
        if (localCart.length > 0) {
          console.log('从本地存储获取购物车商品：', localCart);
          
          // 转换本地存储数据格式为购物车页面所需格式
          const { getDefaultImage } = require('../../utils/imageUtils');
          let cartItems = localCart.map(item => ({
            _id: item.id,
            productId: item.productId,
            name: item.name,
            image: item.image,
            price: item.price,
            capacity: item.capacity,
            interface: item.interface,
            quantity: item.quantity,
            selected: item.selected,
            isActive: true, // 添加isActive属性，默认值为true
            createTime: new Date(item.createTime)
          }));
          
          // 🔥 关键修复：使用预处理器彻底清理Steam URL
          cartItems = preprocessCartItems(cartItems);
          
          this.setData({
            cartItems: cartItems,
            loading: false
          });
          
          // 重新计算选择状态和总价
          this.calculateTotal();
          
          return Promise.resolve();
        }
        
        // 本地存储没有数据时，尝试从云数据库获取
        const db = wx.cloud.database();
        
        // 尝试获取购物车数据
        return db.collection('cart')
          .where({
            userId: this.getUserId()
          })
          .orderBy('createTime', 'desc')
          .get()
          .then(res => {
            try {
              console.log('购物车商品：', res?.data);
              
              // 增强数据安全检查
              if (!res || !Array.isArray(res.data)) {
                console.warn('购物车数据格式异常，使用模拟数据');
                throw new Error('Invalid cart data format');
              }
              
              const cartItems = res.data;
              
              if (cartItems.length > 0) {
                // 获取商品详细信息，更新库存和价格
                return this.updateCartItemsWithProductInfo(cartItems);
              } else {
                // 云数据库也没有数据，使用模拟数据
                this.useMockCartData();
                return [];
              }
            } catch (processError) {
              console.error('处理购物车数据时出错：', processError);
              // 数据处理失败时使用模拟数据
              this.useMockCartData();
              return [];
            }
          })
          .then(updatedCartItems => {
            try {
              // 只有在成功获取并处理真实数据时才更新
              if (updatedCartItems && updatedCartItems.length > 0) {
                this.setData({
                  cartItems: updatedCartItems,
                  loading: false
                });
                
                // 重新计算选择状态和总价
                this.calculateTotal();
              }
            } catch (updateError) {
              console.error('更新购物车数据时出错：', updateError);
              this.useMockCartData();
            }
          })
          .catch(err => {
            // 检查是否是集合不存在错误
            if (err.errCode && err.errCode === -502005) {
              console.log('购物车集合不存在，已切换到模拟数据模式');
            } else {
              console.error('加载购物车失败：', err);
            }
            // 数据库错误，明确使用模拟数据
            this.useMockCartData();
          });
      } catch (dbError) {
        console.error('数据库操作异常：', dbError);
        // 数据库操作失败，使用模拟数据
        this.useMockCartData();
        return Promise.resolve();
      }
    } catch (error) {
      console.error('加载购物车过程中发生严重错误：', error);
      // 最外层错误捕获，确保页面有数据显示
      this.useMockCartData();
      return Promise.resolve();
    }
  },
  
  /**
   * 使用模拟购物车数据
   */
  useMockCartData: function() {
    try {
      // 导入图片工具函数
      const { getDefaultImage } = require('../../utils/imageUtils');
      // 模拟购物车数据（使用占位图）
      const mockCartItems = [
        {
          _id: 'mock_1',
          productId: 'rec_1',
          name: '无线蓝牙耳机',
          image: getDefaultImage('product'),
          price: '299.00',
          originalPrice: '399.00',
          quantity: 1,
          selected: true,
          stock: 50,
          isActive: true
        },
        {
          _id: 'mock_2',
          productId: 'rec_2',
          name: '智能手表',
          image: getDefaultImage('product'),
          price: '1299.00',
          originalPrice: '1599.00',
          quantity: 1,
          selected: false,
          stock: 20,
          isActive: true
        }
      ];
      
      this.setData({
        cartItems: mockCartItems,
        loading: false
      });
      
      // 重新计算选择状态和总价
      this.calculateTotal();
      
      wx.showToast({
        title: '使用模拟数据',
        icon: 'none'
      });
      
      console.log('已成功使用模拟购物车数据');
    } catch (error) {
      console.error('使用模拟购物车数据时出错：', error);
      // 最后的安全保障，确保页面有基本数据
      try {
        this.setData({
          cartItems: [],
          loading: false
        });
        this.calculateTotal();
      } catch (fatalError) {
        console.error('设置基本数据时也失败：', fatalError);
      }
    }
  },

  /**
   * 更新购物车商品信息（获取最新库存和价格）
   */
  updateCartItemsWithProductInfo: function(cartItems) {
    const db = wx.cloud.database();
    // 导入图片工具函数
    const { handleImagePath } = require('../../utils/imageUtils');
    
    // 获取所有商品ID
    const productIds = [...new Set(cartItems.map(item => item.productId))];
    
    if (productIds.length === 0) {
      // 处理空商品ID的情况
      return Promise.resolve(cartItems.map(cartItem => ({
        ...cartItem,
        image: handleImagePath(cartItem.image, 'product')
      })));
    }
    
    // 批量查询商品信息
    return db.collection('products')
      .where({
        _id: db.command.in(productIds)
      })
      .get()
      .then(res => {
        const products = res.data;
        
        // 更新购物车商品的库存和价格信息
        return cartItems.map(cartItem => {
          const product = products.find(p => p._id === cartItem.productId);
          
          let updatedItem;
          if (product) {
            // 更新库存和价格信息
            updatedItem = {
              ...cartItem,
              stock: product.stock || 999,
              originalPrice: product.originalPrice || cartItem.price,
              isActive: product.isActive !== false
            };
            
            // 使用商品的图片（如果有），否则使用购物车项目的图片
            // 这是关键修复：使用最新的商品图片，而不是可能过时的购物车图片
            const imageToUse = product.image || cartItem.image;
            updatedItem.image = handleImagePath(imageToUse, 'product');
          } else {
            // 商品不存在，标记为无效
            updatedItem = {
              ...cartItem,
              isActive: false,
              // 确保无效商品的图片也经过处理
              image: handleImagePath(cartItem.image, 'product')
            };
          }
          
          return updatedItem;
        });
      });
  },

  /**
   * 加载推荐商品
   */
  loadRecommendProducts: function() {
    try {
      const db = wx.cloud.database();
      // 导入图片工具函数
      const { getDefaultImage } = require('../../utils/imageUtils');
      
      try {
        db.collection('products')
          .where({
            isActive: true
          })
          .orderBy('sales', 'desc')
          .limit(6)
          .get()
          .then(res => {
            try {
              console.log('推荐商品：', res?.data);
              
              // 增强数据安全检查
              if (!res || !Array.isArray(res.data)) {
                console.warn('推荐商品数据格式异常，使用模拟数据');
                throw new Error('Invalid recommend products data format');
              }
              
              // 🔥 关键修复：使用预处理器彻底清理推荐商品的图片URL
              let recommendProducts = res.data.map(product => ({
                ...product,
                _id: product._id || `rec_${Math.random().toString(36).substr(2, 9)}`
              }));
              
              recommendProducts = preprocessRecommendProducts(recommendProducts);
              
              this.setData({
                recommendProducts: recommendProducts
              });
            } catch (setError) {
              console.error('设置推荐商品数据时出错：', setError);
              // 设置数据失败时使用模拟数据
              this.useMockRecommendData();
            }
          })
          .catch(err => {
            // 检查是否是集合不存在错误
            if (err.errCode && err.errCode === -502005) {
              console.log('加载推荐商品：数据库集合不存在，已切换到模拟数据模式');
            } else {
              console.error('加载推荐商品失败：', err);
            }
            // 数据库错误，明确使用模拟数据
            this.useMockRecommendData();
          });
      } catch (dbError) {
        console.error('数据库操作异常：', dbError);
        // 数据库操作失败，使用模拟数据
        this.useMockRecommendData();
      }
    } catch (error) {
      console.error('加载推荐商品过程中发生严重错误：', error);
      // 最外层错误捕获，确保页面有推荐商品显示
      this.useMockRecommendData();
    }
  },
  
  /**
   * 使用模拟推荐商品数据
   */
  useMockRecommendData: function() {
    try {
      // 导入图片工具函数
      const { getDefaultImage } = require('../../utils/imageUtils');
      // 模拟推荐商品数据（使用占位图）
      const mockRecommendProducts = [
        {
          _id: 'rec_1',
          name: '无线蓝牙耳机',
          image: getDefaultImage('product'),
          price: '299.00'
        },
        {
          _id: 'rec_2',
          name: '智能手表',
          image: getDefaultImage('product'),
          price: '1299.00'
        },
        {
          _id: 'rec_3',
          name: '机械键盘',
          image: getDefaultImage('product'),
          price: '499.00'
        },
        {
          _id: 'rec_4',
          name: '游戏鼠标',
          image: getDefaultImage('product'),
          price: '199.00'
        }
      ];
      
      this.setData({
        recommendProducts: mockRecommendProducts
      });
      
      console.log('已成功使用模拟推荐商品数据');
    } catch (error) {
      console.error('使用模拟推荐商品数据时出错：', error);
      // 最后的安全保障
      try {
        this.setData({
          recommendProducts: []
        });
      } catch (fatalError) {
        console.error('设置推荐商品空数据时也失败：', fatalError);
      }
    }
  },

  /**
   * 切换全选状态
   */
  toggleSelectAll: function() {
    const newAllSelected = !this.data.allSelected;
    const updatedCartItems = this.data.cartItems.map(item => ({
      ...item,
      selected: newAllSelected && item.isActive // 只有有效的商品才能被选中
    }));
    
    this.setData({
      cartItems: updatedCartItems,
      allSelected: newAllSelected
    });
    
    this.calculateTotal();
    this.updateCartSelection();
  },

  /**
   * 购物车商品图片加载成功处理
   */
  onCartItemImageLoad: function(e) {
    console.log('购物车商品图片加载成功');
    imageErrorHandler.handleImageLoad(e, (index, finalImage, originalUrl) => {
      const cartItems = [...this.data.cartItems];
      if (cartItems[index] && cartItems[index].image !== finalImage) {
        cartItems[index].image = finalImage;
        this.setData({ cartItems: cartItems });
      }
    }, 'product', '购物车商品');
  },

  /**
   * 购物车商品图片加载失败处理
   */
  onCartItemImageError: function(e) {
    console.log('购物车商品图片加载失败，使用占位图');
    imageErrorHandler.handleImageError(e, (index, defaultImage, failedUrl) => {
      const cartItems = [...this.data.cartItems];
      if (cartItems[index]) {
        cartItems[index].image = defaultImage;
        this.setData({ cartItems: cartItems });
      }
    }, 'product', '购物车商品');
  },

  /**
   * 推荐商品图片加载失败处理
   */
  onRecommendImageError: function(e) {
    console.log('推荐商品图片加载失败，使用占位图');
    imageErrorHandler.handleImageError(e, (index, defaultImage, failedUrl) => {
      const recommendProducts = [...this.data.recommendProducts];
      if (recommendProducts[index]) {
        recommendProducts[index].image = defaultImage;
        this.setData({ recommendProducts: recommendProducts });
        
        // 如果是Steam URL，特别标记
        if (imageErrorHandler.isSteamUrl(failedUrl)) {
          console.log('🔴 推荐商品图片Steam URL拦截成功:', failedUrl);
        }
      }
    }, 'product', '推荐商品');
  },
  


  /**
   * 切换单个商品选择状态
   */
  toggleItemSelect: function(e) {
    const itemId = e.currentTarget.dataset.id;
    const updatedCartItems = this.data.cartItems.map(item => {
      if (item._id === itemId) {
        return {
          ...item,
          selected: !item.selected
        };
      }
      return item;
    });
    
    this.setData({
      cartItems: updatedCartItems
    });
    
    this.calculateTotal();
    this.updateCartSelection();
  },

  /**
   * 计算选中商品数量和总价
   */
  calculateTotal: function() {
    try {
      // 增强数据类型检查
      const cartItems = this.data.cartItems;
      if (!Array.isArray(cartItems)) {
        console.warn('购物车数据类型异常，重置为安全状态');
        throw new Error('Cart items is not an array');
      }
      
      // 过滤出有效的选中商品
      const selectedItems = cartItems.filter(item => {
        // 严格验证每个商品对象的有效性
        return item && 
               typeof item === 'object' && 
               item.selected === true && 
               item.isActive !== false;
      });
      
      const selectedCount = selectedItems.length;
      let totalAmount = 0;
      
      // 安全计算总价
      selectedItems.forEach(item => {
        try {
          // 为每个属性单独进行安全检查
          const price = typeof item.price === 'string' || typeof item.price === 'number' 
            ? parseFloat(item.price) 
            : 0;
          
          const quantity = typeof item.quantity === 'string' || typeof item.quantity === 'number'
            ? parseInt(item.quantity, 10)
            : 0;
          
          // 确保价格和数量都是有效数字
          if (!isNaN(price) && !isNaN(quantity) && quantity >= 0) {
            totalAmount += price * quantity;
          } else {
            console.warn('商品价格或数量无效，跳过计算', item);
          }
        } catch (calcError) {
          console.error('计算单个商品总价时出错：', calcError);
          // 继续处理其他商品
        }
      });
      
      // 计算全选状态，增加额外的安全检查
      let allSelected = false;
      try {
        const activeItems = cartItems.filter(item => item && item.isActive !== false);
        allSelected = activeItems.length > 0 && 
                     activeItems.every(item => item && item.selected === true);
      } catch (selectError) {
        console.error('计算全选状态时出错：', selectError);
        allSelected = false;
      }
      
      // 确保totalAmount是有效数字
      totalAmount = isNaN(totalAmount) ? 0 : totalAmount;
      
      // 安全设置数据
      try {
        this.setData({
          selectedCount: Math.max(0, selectedCount), // 确保非负
          totalAmount: totalAmount.toFixed(2),
          allSelected: Boolean(allSelected)
        });
      } catch (setError) {
        console.error('设置总价数据时出错：', setError);
        throw setError;
      }
    } catch (error) {
      console.error('计算总价时发生严重错误：', error);
      // 最后的安全保障，确保页面有基本数据显示
      try {
        this.setData({
          selectedCount: 0,
          totalAmount: '0.00',
          allSelected: false
        });
      } catch (fatalError) {
        console.error('恢复基本价格数据失败：', fatalError);
        // 这是最极端的情况，只能记录错误
      }
    }
  },

  /**
   * 更新购物车选择状态到数据库
   */
  updateCartSelection: function() {
    try {
      // 使用本地存储更新选择状态
      const localCart = wx.getStorageSync('localCart') || [];
      const updatedLocalCart = localCart.map(localItem => {
        const cartItem = this.data.cartItems.find(item => item._id === localItem.id);
        if (cartItem) {
          return {
            ...localItem,
            selected: cartItem.selected
          };
        }
        return localItem;
      });
      
      // 保存到本地存储
      wx.setStorageSync('localCart', updatedLocalCart);
    } catch (error) {
      console.error('选择状态更新过程出错：', error);
      // 确保页面不会崩溃
    }
  },
  
  /**
   * 更新商品数量
   */
  updateItemQuantity: function(e) {
    try {
      const { index, delta } = e.currentTarget.dataset;
      const cartItems = this.data.cartItems;
      const item = cartItems[index];
      const newQuantity = item.quantity + delta;
      
      // 检查库存和最小数量
      if (newQuantity <= 0) return;
      if (newQuantity > item.stock) {
        wx.showToast({
          title: '超出库存数量',
          icon: 'none'
        });
        return;
      }
      
      // 更新本地数据
      cartItems[index].quantity = newQuantity;
      this.setData({
        cartItems: cartItems
      });
      
      // 更新本地存储
      const localCart = wx.getStorageSync('localCart') || [];
      const updatedLocalCart = localCart.map(localItem => {
        if (localItem.id === item._id) {
          return {
            ...localItem,
            quantity: newQuantity
          };
        }
        return localItem;
      });
      wx.setStorageSync('localCart', updatedLocalCart);
      
      // 更新总价
      this.calculateTotal();
    } catch (error) {
      console.error('更新数量过程出错：', error);
      wx.showToast({
        title: '操作失败，请重试',
        icon: 'none'
      });
    }
  },

  /**
   * 增加商品数量
   */
  increaseQuantity: function(e) {
    const itemId = e.currentTarget.dataset.id;
    const item = this.data.cartItems.find(item => item._id === itemId);
    
    if (!item) return;
    
    const newQuantity = item.quantity + 1;
    
    // 检查库存
    if (newQuantity > item.stock) {
      wx.showToast({
        title: '库存不足',
        icon: 'none'
      });
      return;
    }
    
    this.updateCartItemQuantity(itemId, newQuantity);
  },

  /**
   * 减少商品数量
   */
  decreaseQuantity: function(e) {
    const itemId = e.currentTarget.dataset.id;
    const item = this.data.cartItems.find(item => item._id === itemId);
    
    if (!item || item.quantity <= 1) return;
    
    const newQuantity = item.quantity - 1;
    this.updateCartItemQuantity(itemId, newQuantity);
  },

  /**
   * 数量输入
   */
  onQuantityInput: function(e) {
    const itemId = e.currentTarget.dataset.id;
    const item = this.data.cartItems.find(item => item._id === itemId);
    
    if (!item) return;
    
    let quantity = parseInt(e.detail.value) || 1;
    
    if (quantity < 1) {
      quantity = 1;
    } else if (quantity > item.stock) {
      quantity = item.stock;
      wx.showToast({
        title: '库存不足',
        icon: 'none'
      });
    }
    
    this.updateCartItemQuantity(itemId, quantity);
  },

  /**
   * 更新购物车商品数量
   */
  updateCartItemQuantity: function(itemId, quantity) {
    // 先更新本地数据，确保用户体验流畅
    const updatedCartItems = this.data.cartItems.map(item => {
      if (item._id === itemId) {
        return {
          ...item,
          quantity: quantity
        };
      }
      return item;
    });
    
    this.setData({
      cartItems: updatedCartItems
    });
    
    this.calculateTotal();
    
    // 使用本地存储更新商品数量
    const localCart = wx.getStorageSync('localCart') || [];
    const updatedLocalCart = localCart.map(localItem => {
      if (localItem.id === itemId) {
        return {
          ...localItem,
          quantity: quantity
        };
      }
      return localItem;
    });
    
    // 保存到本地存储
    wx.setStorageSync('localCart', updatedLocalCart);
  },

  /**
   * 显示删除确认弹窗
   */
  deleteItem: function(e) {
    const itemId = e.currentTarget.dataset.id;
    
    this.setData({
      deleteItemId: itemId,
      showDeleteModal: true
    });
  },

  /**
   * 隐藏删除确认弹窗
   */
  hideDeleteModal: function() {
    this.setData({
      showDeleteModal: false,
      deleteItemId: null
    });
  },

  /**
   * 阻止事件冒泡
   */
  stopPropagation: function() {
    // 阻止事件冒泡
  },
  


  /**
   * 确认删除商品
   */
  confirmDelete: function() {
    if (!this.data.deleteItemId) return;
    
    wx.showLoading({
      title: '删除中...'
    });
    
    // 使用本地存储删除商品
    const localCart = wx.getStorageSync('localCart') || [];
    const updatedLocalCart = localCart.filter(item => item.id !== this.data.deleteItemId);
    
    // 保存到本地存储
    wx.setStorageSync('localCart', updatedLocalCart);
    
    wx.hideLoading();
    wx.showToast({
      title: '删除成功',
      icon: 'success'
    });
    
    // 更新本地数据
    this.updateLocalCartAfterDelete();
  },
  
  /**
   * 删除后更新本地购物车数据
   */
  updateLocalCartAfterDelete: function() {
    // 更新本地数据
    const updatedCartItems = this.data.cartItems.filter(item => item._id !== this.data.deleteItemId);
    
    this.setData({
      cartItems: updatedCartItems,
      showDeleteModal: false,
      deleteItemId: null
    });
    
    this.calculateTotal();
    // 更新底部导航购物车数量
    this.updateCartCount();
  },
  
  /**
   * 更新购物车数量
   */
  updateCartCount: function() {
    // 从本地存储获取购物车数据
    const localCart = wx.getStorageSync('localCart') || [];
    
    // 只计算有效的商品数量
    const totalCount = localCart.reduce((total, item) => {
      // 验证商品对象的有效性
      if (item && 
          typeof item === 'object' && 
          typeof item.quantity === 'number' && 
          item.quantity > 0 && 
          typeof item.id === 'string' && 
          typeof item.productId === 'string') {
        return total + item.quantity;
      }
      return total;
    }, 0);
    
    console.log('更新购物车数量：', totalCount);
    
    // 显示购物车数量提示
    wx.setTabBarBadge({
      index: 2, // 购物车tab的索引
      text: totalCount > 0 ? totalCount.toString() : ''
    }).catch(err => {
      // 如果设置失败，可能是因为当前页面不是tabBar页面
      console.warn('设置购物车数量失败：', err);
    });
  },

  /**
   * 跳转到商品详情页
   */
  goToDetail: function(e) {
    const productId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/productDetail/productDetail?id=${productId}`
    });
  },

  /**
   * 跳转到结算页面
   */
  goToCheckout: function() {
    if (this.data.selectedCount === 0) {
      wx.showToast({
        title: '请选择商品',
        icon: 'none'
      });
      return;
    }
    
    // 获取选中的商品
    const selectedItems = this.data.cartItems.filter(item => item.selected && item.isActive);
    
    // 构建订单数据
    const orderData = {
      products: selectedItems.map(item => ({
        productId: item.productId,
        name: item.name,
        image: handleImagePath(item.image, 'product'),
        price: item.price,
        quantity: item.quantity,
        capacity: item.capacity,
        interface: item.interface
      })),
      totalAmount: this.data.totalAmount
    };
    
    wx.navigateTo({
      url: `/pages/checkout/checkout?data=${encodeURIComponent(JSON.stringify(orderData))}`
    });
  },

  /**
   * 去逛逛
   */
  goShopping: function() {
    wx.switchTab({
      url: '/pages/index/index'
    });
  },

  /**
   * 获取用户ID
   */
  getUserId: function() {
    const userInfo = wx.getStorageSync('userInfo');
    return userInfo ? userInfo.openId : 'anonymous';
  }
});