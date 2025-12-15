const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  try {
    const { category = 'U' } = event // 支持传入商品分类前缀
    
    // 1. 获取当前日期（格式：YYYYMMDD）
    const today = new Date()
    const dateStr = today.getFullYear() + 
                    String(today.getMonth() + 1).padStart(2, '0') + 
                    String(today.getDate()).padStart(2, '0')
    
    // 2. 定义商品前缀（支持动态传入）
    const prefix = String(category).toUpperCase()
    
    // 3. 查询当日已生成的商品ID数量，计算当日序号
    const countRes = await db.collection('products')
      .where({
        goodsId: db.RegExp({
          regexp: `^${prefix}${dateStr}`,
          options: 'i'
        })
      })
      .count()
    
    // 4. 生成当日序号（不足3位补0）
    const todayIndex = String(countRes.total + 1).padStart(3, '0')
    
    // 5. 拼接完整商品ID
    const goodsId = `${prefix}${dateStr}${todayIndex}`
    
    return {
      code: 0,
      success: true,
      data: {
        goodsId,
        category: prefix,
        date: dateStr,
        sequence: todayIndex,
        format: '前缀+日期+序号'
      },
      msg: '商品ID生成成功'
    }
  } catch (err) {
    console.error('生成商品ID失败:', err)
    return {
      code: 1,
      success: false,
      errMsg: err.message,
      msg: '商品ID生成失败'
    }
  }
}