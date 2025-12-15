// 主页轮播图列表页面逻辑
const imageUtils = require('../../../utils/imageUtils');
const { safeNavigateTo, safeNavigateBack } = require('../../../utils/routerUtils');

Page({
  data: {
    // 分类数据
    categories: [
      {
        id: 'discount',
        name: '限时特惠',
        isActive: true,
        count: 3,
        banners: [
          {
            _id: '1',
            title: '限时特惠1',
            imageUrl: '/images/placehold.png',
            imageLoaded: false,
            loadError: false,
            updateTime: new Date().toISOString(),
            isActive: true
          },
          {
            _id: '2',
            title: '限时特惠2',
            imageUrl: '/images/placehold.png',
            imageLoaded: false,
            loadError: false,
            updateTime: new Date().toISOString(),
            isActive: true
          },
          {
            _id: '3',
            title: '限时特惠3',
            imageUrl: '/images/placehold.png',
            imageLoaded: false,
            loadError: false,
            updateTime: new Date().toISOString(),
            isActive: false
          }
        ],
        placeholderCount: 2
      },
      {
        id: 'new',
        name: '新品上市',
        isActive: true,
        count: 1,
        banners: [
          {
            _id: '4',
            title: '新品上市1',
            imageUrl: '/images/placehold.png',
            imageLoaded: false,
            loadError: false,
            updateTime: new Date().toISOString(),
            isActive: true
          }
        ],
        placeholderCount: 4
      },
      {
        id: 'hot',
        name: '热门推荐',
        isActive: true,
        count: 2,
        banners: [
          {
            _id: '5',
            title: '热门推荐1',
            imageUrl: '/images/placehold.png',
            imageLoaded: false,
            loadError: false,
            updateTime: new Date().toISOString(),
            isActive: true
          },
          {
            _id: '6',
            title: '热门推荐2',
            imageUrl: '/images/placehold.png',
            imageLoaded: false,
            loadError: false,
            updateTime: new Date().toISOString(),
            isActive: true
          }
        ],
        placeholderCount: 3
      },
      {
        id: 'member',
        name: '会员专享',
        isActive: false,
        count: 0,
        banners: [],
        placeholderCount: 5
      },
      {
        id: 'festival',
        name: '节日活动',
        isActive: true,
        count: 1,
        banners: [
          {
            _id: '7',
            title: '节日活动1',
            imageUrl: '/images/placehold.png',
            imageLoaded: false,
            loadError: false,
            updateTime: new Date().toISOString(),
            isActive: false
          }
        ],
        placeholderCount: 4
      }
    ],
    // 分类管理弹窗显示状态
    showCategoryManager: false,
    // 分类选择弹窗显示状态
    showCategorySelect: false,
    // 自定义新增分类弹窗显示状态
    showAddCategoryModal: false,
    // 新增分类名称
    newCategoryName: '',
    // 输入框自动聚焦
    focusInput: false,
    // 当前激活的卡片菜单
    activeCardMenu: -1,
    // 拖拽排序相关
    dragState: {
      dragging: false,
      dragIndex: -1,
      startY: 0,
      currentY: 0,
      currentIndex: -1
    }
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    console.log('主页轮播图列表页面加载');
    this.updateCategoryStatus();
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    console.log('主页轮播图列表页面显示');
    this.updateCategoryStatus();
  },

  /**
   * 更新分类状态数据
   */
  updateCategoryStatus() {
    const categories = this.data.categories;
    const updatedCategories = categories.map(category => {
      const activeCount = category.banners.filter(banner => banner.isActive).length;
      const hiddenCount = category.banners.filter(banner => !banner.isActive).length;
      return {
        ...category,
        activeCount,
        hiddenCount
      };
    });
    this.setData({ categories: updatedCategories });
  },

  /**
   * 页面点击事件 - 关闭所有菜单和弹窗
   */
  onTap() {
    this.closeAllMenus();
  },

  /**
   * 关闭所有菜单和弹窗
   */
  closeAllMenus() {
    this.setData({
      activeCardMenu: -1
    });
  },

  /**
   * 切换分类管理弹窗显示状态
   */
  toggleCategoryManager() {
    this.setData({
      showCategoryManager: !this.data.showCategoryManager
    });
  },

  /**
   * 显示分类选择弹窗
   */
  showCategorySelect() {
    this.setData({
      showCategorySelect: true
    });
  },

  /**
   * 关闭分类选择弹窗
   */
  closeCategorySelect() {
    this.setData({
      showCategorySelect: false
    });
  },

  /**
   * 选择分类
   */
  selectCategory(e) {
    const categoryId = e.currentTarget.dataset.id;
    console.log('选择分类:', categoryId);
    this.closeCategorySelect();
    
    // 跳转到编辑页面，传递分类ID
    safeNavigateTo(`/pages/admin/carouselManagement/editMainCarousel?categoryId=${categoryId}`);
  },

  /**
   * 返回上一页
   */
  goBack() {
    safeNavigateBack(1);
  },

  /**
   * 阻止事件冒泡
   */
  stopPropagation() {
    // 阻止事件冒泡，防止弹窗关闭
  },

  /**
   * 切换卡片菜单显示状态
   */
  toggleCardMenu(e) {
    const categoryId = e.currentTarget.dataset.categoryId;
    const currentActive = this.data.activeCardMenu;
    
    // 如果点击的是当前激活的菜单，则关闭；否则打开新菜单
    const newActive = currentActive === categoryId ? -1 : categoryId;
    
    this.setData({
      activeCardMenu: newActive
    });
  },

  /**
   * 编辑分类
   */
  editCategory(e) {
    const categoryId = e.currentTarget.dataset.id;
    console.log('编辑分类:', categoryId);
      
    // 检查是否有权限编辑
    if (!this.checkEditPermission()) {
      wx.showToast({
        title: '您没有编辑权限',
        icon: 'none'
      });
      return;
    }
    
    this.setData({
      showCategoryManager: false,
      activeCardMenu: -1
    });
    
    // 显示加载状态
    wx.showLoading({
      title: '跳转中...',
      mask: true
    });
    
    // 跳转到分类编辑页面
    setTimeout(() => {
      wx.hideLoading();
      safeNavigateTo(`/pages/admin/carouselManagement/editMainCarousel?categoryId=${categoryId}&editMode=true`)
        .catch((error) => {
          console.error('跳转失败:', error);
          wx.showToast({
            title: '跳转失败，请重试',
            icon: 'none'
          });
        });
    }, 500);
  },

  /**
   * 切换分类状态
   */
  toggleCategoryStatus(e) {
    const categoryId = e.currentTarget.dataset.id;
    const isActive = e.currentTarget.dataset.active;
    
    console.log('切换分类状态:', categoryId, '当前状态:', isActive);
    
    // 显示加载状态
    wx.showLoading({
      title: '处理中...',
      mask: true
    });
    
    // 模拟API调用
    setTimeout(() => {
      try {
        // 更新本地数据
        const categories = this.data.categories;
        const updatedCategories = categories.map(category => {
          if (category.id === categoryId) {
            return { ...category, isActive: !isActive };
          }
          return category;
        });
        
        this.setData({
          categories: updatedCategories
        });
        
        // 显示提示信息
        const action = !isActive ? '启用' : '禁用';
        wx.showToast({
          title: `${action}成功`,
          icon: 'success',
          duration: 2000
        });
        
        // TODO: 调用API更新后端数据
      } catch (error) {
        console.error('切换状态失败:', error);
        wx.showToast({
          title: '操作失败，请重试',
          icon: 'none'
        });
      } finally {
        wx.hideLoading();
      }
    }, 800);
  },

  /**
   * 查看分类详情
   */
  viewCategoryDetail(e) {
    const categoryId = e.currentTarget.dataset.id;
    console.log('查看分类详情:', categoryId);
    this.setData({
      activeCardMenu: -1
    });
    
    // 显示加载状态
    wx.showLoading({
      title: '加载中...',
      mask: true
    });
    
    // 跳转到分类详情页面
    setTimeout(() => {
      wx.hideLoading();
      safeNavigateTo(`/pages/admin/carouselManagement/editMainCarousel?categoryId=${categoryId}&viewMode=true`)
        .catch((error) => {
          console.error('跳转失败:', error);
          wx.showToast({
            title: '加载失败，请重试',
            icon: 'none'
          });
        });
    }, 500);
  },

  /**
   * 删除分类
   */
  deleteCategory(e) {
    const categoryId = e.currentTarget.dataset.id;
    console.log('删除分类:', categoryId);
    
    // 检查是否有权限删除
    if (!this.checkDeletePermission()) {
      wx.showToast({
        title: '您没有删除权限',
        icon: 'none'
      });
      return;
    }
    
    this.setData({
      showCategoryManager: false,
      activeCardMenu: -1
    });
    
    // 显示确认对话框
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这个分类吗？删除后将无法恢复，且会同时删除该分类下的所有轮播图。',
      confirmText: '删除',
      confirmColor: '#FF4400',
      success: (res) => {
        if (res.confirm) {
          // 确认删除
          this.performDeleteCategory(categoryId);
        }
      }
    });
  },

  /**
   * 执行删除分类操作
   */
  performDeleteCategory(categoryId) {
    // 显示加载状态
    wx.showLoading({
      title: '删除中...',
      mask: true
    });
    
    // 模拟API调用
    setTimeout(() => {
      try {
        // 检查分类是否存在
        const categoryIndex = this.data.categories.findIndex(category => category.id === categoryId);
        if (categoryIndex === -1) {
          throw new Error('分类不存在');
        }
        
        // 从本地数据中删除分类
        const categories = this.data.categories.filter(category => category.id !== categoryId);
        
        this.setData({
          categories: categories
        });
        
        wx.showToast({
          title: '删除成功',
          icon: 'success',
          duration: 2000
        });
        
        // TODO: 调用API删除后端数据
        // 这里可以添加实际的API调用代码
      } catch (error) {
        console.error('删除失败:', error);
        wx.showToast({
          title: '删除失败: ' + error.message,
          icon: 'none',
          duration: 3000
        });
      } finally {
        wx.hideLoading();
      }
    }, 1000);
  },

  /**
   * 检查编辑权限
   */
  checkEditPermission() {
    // 这里可以添加实际的权限检查逻辑
    // 例如检查用户角色、权限列表等
    return true;
  },

  /**
   * 检查删除权限
   */
  checkDeletePermission() {
    // 这里可以添加实际的权限检查逻辑
    // 例如检查用户角色、权限列表等
    return true;
  },

  /**
   * 新增分类 - 显示自定义弹窗
   */
  addNewCategory() {
    console.log('显示新增分类弹窗');
    // 清空输入框内容
    this.setData({
      newCategoryName: '',
      showAddCategoryModal: true,
      focusInput: false
    });
    
    // 延迟设置聚焦，确保弹窗已显示
    setTimeout(() => {
      this.setData({
        focusInput: true
      });
    }, 100);
  },

  /**
   * 隐藏新增分类弹窗
   */
  hideAddCategoryModal() {
    console.log('隐藏新增分类弹窗');
    this.setData({
      showAddCategoryModal: false,
      newCategoryName: '',
      focusInput: false
    });
  },

  /**
   * 分类名称输入事件
   */
  onCategoryInput(e) {
    this.setData({
      newCategoryName: e.detail.value
    });
  },

  /**
   * 确认新增分类
   */
  confirmAddCategory() {
    const categoryName = this.data.newCategoryName.trim();
    
    if (!categoryName) {
      wx.showToast({
        title: '请输入分类名称',
        icon: 'none'
      });
      return;
    }
    
    // 调用现有方法执行新增分类操作
    this.performAddCategory(categoryName);
    
    // 隐藏弹窗
    this.hideAddCategoryModal();
  },

  /**
   * 执行新增分类操作
   */
  performAddCategory(categoryName) {
    // 生成新的分类ID
    const newId = 'category_' + Date.now();
    
    // 创建新分类对象
    const newCategory = {
      id: newId,
      name: categoryName,
      isActive: true,
      count: 0,
      banners: [],
      placeholderCount: 5
    };
    
    // 添加到数据中
    const categories = [...this.data.categories, newCategory];
    
    this.setData({
      categories: categories
    });
    
    wx.showToast({
      title: '新增成功',
      icon: 'success',
      duration: 2000
    });
    
    // TODO: 调用API保存到后端
  },

  /**
   * 重试图片加载
   */
  retryImageLoad(e) {
    const categoryId = e.currentTarget.dataset.categoryId;
    const bannerIndex = e.currentTarget.dataset.bannerIndex;
    
    console.log('重试加载图片:', categoryId, bannerIndex);
    
    // 重置加载状态
    const categories = this.data.categories;
    const updatedCategories = categories.map(category => {
      if (category.id === categoryId) {
        const banners = category.banners.map((banner, index) => {
          if (index === bannerIndex) {
            return { ...banner, loadError: false, imageLoaded: false };
          }
          return banner;
        });
        return { ...category, banners };
      }
      return category;
    });
    
    this.setData({
      categories: updatedCategories
    });
  },

  /**
   * 批量验证所有轮播图
   */
  validateAllBanners() {
    wx.showLoading({ title: '验证轮播图...', mask: true });
    
    // 收集所有轮播图数据
    const allBanners = [];
    this.data.categories.forEach(category => {
      category.banners.forEach(banner => {
        allBanners.push(banner);
      });
    });
    
    imageUtils.validateBannerArray(allBanners, (results) => {
      wx.hideLoading();
      
      const { total, valid, invalid, results: detailResults } = results;
      
      if (invalid === 0) {
        wx.showToast({
          title: `所有轮播图比例正确`,
          icon: 'success',
          duration: 2000
        });
      } else {
        // 显示详细的验证结果
        let message = `验证完成：\n总计: ${total}张\n正确: ${valid}张\n错误: ${invalid}张`;
        
        wx.showModal({
          title: '轮播图验证结果',
          content: message,
          showCancel: false,
          confirmText: '知道了'
        });
        
        // 更新加载错误状态
        this.updateBannerLoadErrors(detailResults);
      }
    });
  },

  /**
   * 更新轮播图加载错误状态
   */
  updateBannerLoadErrors(results) {
    const categories = this.data.categories;
    const updatedCategories = categories.map(category => {
      const banners = category.banners.map(banner => {
        const result = results.find(r => r.imageUrl === banner.imageUrl);
        if (result && !result.isValid) {
          return { ...banner, loadError: true, errorMessage: result.errorMessage };
        }
        return banner;
      });
      return { ...category, banners };
    });
    
    this.setData({
      categories: updatedCategories
    });
  },

  /**
   * 拖拽开始
   */
  touchStart(e) {
    const { index } = e.currentTarget.dataset;
    const { startY } = e.touches[0];
    
    this.setData({
      dragState: {
        dragging: true,
        dragIndex: index,
        startY: startY,
        currentY: startY,
        currentIndex: index
      }
    });
  },

  /**
   * 拖拽移动
   */
  touchMove(e) {
    if (!this.data.dragState.dragging) return;
    
    const { currentY } = e.touches[0];
    const { startY, dragIndex } = this.data.dragState;
    
    this.setData({
      dragState: {
        ...this.data.dragState,
        currentY: currentY
      }
    });
  },

  /**
   * 拖拽结束
   */
  touchEnd(e) {
    if (!this.data.dragState.dragging) return;
    
    const { currentY, startY, dragIndex } = this.data.dragState;
    const deltaY = currentY - startY;
    const categories = this.data.categories;
    const dragItem = categories[dragIndex];
    
    let newIndex = dragIndex;
    
    // 判断拖拽方向和距离
    if (Math.abs(deltaY) > 50) { // 拖拽距离超过50px才触发排序
      if (deltaY < 0) {
        // 向上拖拽
        newIndex = Math.max(0, dragIndex - 1);
      } else {
        // 向下拖拽
        newIndex = Math.min(categories.length - 1, dragIndex + 1);
      }
      
      if (newIndex !== dragIndex) {
        // 重新排序
        categories.splice(dragIndex, 1);
        categories.splice(newIndex, 0, dragItem);
        
        this.setData({
          categories: categories,
          dragState: {
            ...this.data.dragState,
            currentY: currentY,
            currentIndex: newIndex
          }
        });
      }
    }
  },

  /**
   * 下拉刷新处理
   */
  onRefresherPulling(e) {
    console.log('下拉刷新 pulling:', e.detail);
  },

  onRefresherRefresh(e) {
    console.log('下拉刷新 refresh:', e.detail);
    this.setData({
      refresherTriggered: true
    });
    
    // 模拟刷新操作
    setTimeout(() => {
      this.setData({
        refresherTriggered: false
      });
      wx.showToast({
        title: '刷新成功',
        icon: 'success',
        duration: 1500
      });
    }, 1500);
  },

  onRefresherRestore(e) {
    console.log('下拉刷新 restore:', e.detail);
  },

  onRefresherAbort(e) {
    console.log('下拉刷新 abort:', e.detail);
  },
  
  /**
   * 切换图片放大缩小状态
   */
  toggleImageZoom(e) {
    const categoryId = e.currentTarget.dataset.categoryId;
    console.log('切换图片放大缩小状态:', categoryId);
    
    // 这里可以添加图片放大缩小的逻辑
    // 例如打开一个全屏的图片预览模态框
    wx.showToast({
      title: '图片点击功能已实现',
      icon: 'success',
      duration: 1500
    });
  }
});