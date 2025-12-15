// pages/admin/goodsAdd/goodsAdd.js 
const db = wx.cloud.database();
const _ = db.command;

Page({
  data: {
    specs: [{ size: '', stock: '' }], // 初始规格（容量+库存）
    mainImgTemp: '',         // 主图临时预览链接
    mainImgFileID: '',       // 主图云存储fileID
    detailImgsTemp: [],      // 详情图临时预览链接数组
    detailImgsFileIDs: [],   // 详情图云存储fileID数组
    submitting: false        // 提交中状态
  },

  onLoad: function () {
    console.log('商品上传页面加载');
    
    // 管理员身份验证
    this.validateAdmin();
  },
  
  // 验证管理员身份
  validateAdmin: function() {
    // 管理员openid列表（替换为实际管理员openid）
    const adminOpenids = ['your_actual_admin_openid']
    
    // 获取当前用户openid
    wx.cloud.callFunction({
      name: 'adminLogin', // 使用专门的管理员登录云函数
      data: {}, // 空数据对象
      success: res => {
        console.log('adminLogin云函数返回结果:', res)
        
        // 从正确的返回结构中获取openid
        const openid = res.result && res.result.openid ? res.result.openid : ''
        console.log('当前用户openid:', openid)
        
        if (!openid) {
          wx.showToast({ title: '获取用户信息失败', icon: 'none' })
          setTimeout(() => {
            wx.navigateBack()
          }, 1500)
          return
        }
        
        if (!adminOpenids.includes(openid)) {
          wx.showToast({ title: '非管理员，无权限访问', icon: 'none' })
          setTimeout(() => {
            wx.navigateBack()
          }, 1500)
        }
      },
      fail: err => {
        console.error('获取用户信息失败:', err)
        wx.showToast({ title: '验证失败，请重试', icon: 'none' })
        setTimeout(() => {
          wx.navigateBack()
        }, 1500)
      }
    })
  },

  // ==========================
  // 规格动态管理
  // ==========================
  // 添加规格
  addSpec() {
    this.setData({
      specs: [...this.data.specs, { size: '', stock: '' }]
    })
  },
  // 删除规格
  removeSpec(e) {
    const index = e.currentTarget.dataset.index
    const specs = this.data.specs.filter((_, i) => i !== index)
    this.setData({ specs })
  },
  // 规格输入
  onSpecInput(e) {
    const { index, field } = e.currentTarget.dataset
    const value = e.detail.value
    const specs = [...this.data.specs]
    specs[index][field] = value
    this.setData({ specs })
  },

  // ==========================
  // 图片选择与上传
  // ==========================
  // 选择主图
  chooseMainImg() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.setData({ mainImgTemp: res.tempFilePaths[0] })
      }
    })
  },
  // 选择详情图
  chooseDetailImgs() {
    wx.chooseImage({
      count: 5 - this.data.detailImgsTemp.length, // 限制最多5张
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.setData({
          detailImgsTemp: [...this.data.detailImgsTemp, ...res.tempFilePaths]
        })
      }
    })
  },
  // 删除详情图
  removeDetailImg(e) {
    const index = e.currentTarget.dataset.index
    const detailImgsTemp = this.data.detailImgsTemp.filter((_, i) => i !== index)
    this.setData({ detailImgsTemp })
  },

  // 上传单张图片到云存储（核心函数）
  async uploadImgToCloud(tempFilePath, goodsId, imgType) {
    const fileName = `${Date.now()}_${Math.floor(Math.random() * 1000)}.jpg`
    const cloudPath = `goods_images/${goodsId}/${imgType}/${fileName}`
    const uploadRes = await wx.cloud.uploadFile({
      cloudPath,
      filePath: tempFilePath
    })
    return uploadRes.fileID
  },

  // ==========================
  // 提交上架（核心流程）
  // ==========================
  async submitGoods(e) {
    const { goodsName, price, originalPrice, storageType, supportedFormats, interfaceType, tags } = e.detail.value
    const { specs, mainImgTemp, detailImgsTemp } = this.data

    // 1. 表单验证
    if (!goodsName || !price || specs.some(spec => !spec.size || !spec.stock)) {
      wx.showToast({ title: '请填写必填项（*）', icon: 'none' })
      return
    }
    if (!mainImgTemp) {
      wx.showToast({ title: '请上传主图', icon: 'none' })
      return
    }

    this.setData({ submitting: true })
    wx.showLoading({ title: '生成商品ID...' })

    try {
      // 2. 调用云函数生成商品ID
      const idRes = await wx.cloud.callFunction({
        name: 'generateGoodsId',
        data: { category: 'U' } // 音乐U盘前缀为U
      })
      console.log('generateGoodsId云函数返回结果:', idRes)
      
      // 从正确的返回结构中获取 goodsId
      if (!idRes.result || !idRes.result.success) {
        throw new Error('生成商品ID失败: ' + (idRes.result ? idRes.result.msg : '未知错误'))
      }
      
      const goodsId = idRes.result.data && idRes.result.data.goodsId ? idRes.result.data.goodsId : ''
      if (!goodsId) {
        throw new Error('生成商品ID失败: 未返回有效的商品ID')
      }

      // 3. 上传主图
      wx.showLoading({ title: '上传主图...' })
      this.data.mainImgFileID = await this.uploadImgToCloud(mainImgTemp, goodsId, 'main')

      // 4. 上传详情图
      wx.showLoading({ title: '上传详情图...' })
      this.data.detailImgsFileIDs = []
      for (let tempPath of detailImgsTemp) {
        const fileID = await this.uploadImgToCloud(tempPath, goodsId, 'detail')
        this.data.detailImgsFileIDs.push(fileID)
      }

      // 5. 格式化数据
      const goodsData = {
        goodsId,
        goodsName,
        price: Number(price),
        originalPrice: originalPrice ? Number(originalPrice) : Number(price),
        specs: specs.map(spec => ({
          size: spec.size,
          stock: Number(spec.stock)
        })),
        mainImg: this.data.mainImgFileID,
        detailImgs: this.data.detailImgsFileIDs,
        tags: tags ? tags.split(',') : [],
        sales: 0,
        isOnSale: true,
        createTime: new Date(),
        // 音乐U盘专属字段
        storageType,
        supportedFormats: supportedFormats ? supportedFormats.split(',') : [],
        interfaceType
      }

      // 6. 写入云数据库
      wx.showLoading({ title: '提交上架...' })
      await db.collection('goods').add({ data: goodsData })

      // 7. 成功提示
      wx.hideLoading()
      wx.showToast({ title: '商品上架成功', icon: 'success' })
      setTimeout(() => {
        wx.navigateBack() // 返回上一页
      }, 1500)

    } catch (err) {
      wx.hideLoading()
      wx.showToast({ title: '上架失败，请重试', icon: 'none' })
      console.error('上架失败：', err)
    } finally {
      this.setData({ submitting: false })
    }
  }
})