// 修复后的查询商品列表云函数
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  try {
    const { action } = event
    
    if (action === 'getGoodsList') {
      // 使用 products 集合而不是 goods，与现有的 goodsManager 云函数保持一致
      const res = await db.collection('products').where({
        isOnSale: true  // 只查询在售商品
      }).get()
      
      return { 
        code: 0, 
        data: res.data, 
        msg: '查询成功',
        total: res.data.length
      }
    }
    
    // 支持更多操作
    if (action === 'getGoodsDetail') {
      const { goodsId } = event
      if (!goodsId) {
        return { code: 1, msg: '缺少商品ID' }
      }
      
      const res = await db.collection('products').where({
        goodsId: goodsId
      }).get()
      
      if (res.data.length === 0) {
        return { code: 1, msg: '商品不存在' }
      }
      
      return { 
        code: 0, 
        data: res.data[0], 
        msg: '查询成功'
      }
    }
    
    // 支持按分类查询
    if (action === 'getGoodsByCategory') {
      const { category, page = 1, size = 10 } = event
      
      const skip = (page - 1) * size
      const res = await db.collection('products')
        .where({
          isOnSale: true,
          category: category
        })
        .skip(skip)
        .limit(size)
        .get()
      
      return { 
        code: 0, 
        data: res.data, 
        msg: '查询成功',
        page,
        size
      }
    }
    
    return { code: 1, msg: '无效操作类型' }
  } catch (err) {
    console.error('商品查询失败:', err)
    return { code: 2, msg: err.message }
  }
}