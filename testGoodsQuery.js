const cloud = require('wx-server-sdk')

// 初始化云开发环境 - 使用您的环境ID
cloud.init({
  env: 'cloud1-5gx7973w470e3dad'
})

const db = cloud.database()

exports.main = async (event, context) => {
  try {
    const { action } = event
    
    if (action === 'getGoodsList') {
      // 首先检查 products 集合是否存在
      try {
        const productsResult = await db.collection('products').limit(1).get()
        console.log('products 集合存在，数据量:', productsResult.data.length)
        
        // 如果 products 集合存在，使用 products
        const res = await db.collection('products').get()
        return { 
          code: 0, 
          data: res.data, 
          msg: '从 products 集合查询成功',
          collection: 'products'
        }
      } catch (productsError) {
        console.log('products 集合不存在，尝试 goods 集合')
        
        // 如果 products 集合不存在，尝试 goods 集合
        try {
          const goodsResult = await db.collection('goods').get()
          return { 
            code: 0, 
            data: goodsResult.data, 
            msg: '从 goods 集合查询成功',
            collection: 'goods'
          }
        } catch (goodsError) {
          // 如果都不存在，创建一个测试数据
          console.log('goods 集合也不存在，创建测试数据')
          
          const testData = [
            {
              goodsId: 'goods_test_001',
              goodsName: '测试商品1',
              price: 99.99,
              specs: [{ size: 'M', stock: 100 }],
              mainImg: 'https://example.com/img1.jpg',
              detailImgs: [],
              sales: 0,
              isOnSale: true,
              createTime: db.serverDate(),
              updateTime: db.serverDate()
            },
            {
              goodsId: 'goods_test_002', 
              goodsName: '测试商品2',
              price: 199.99,
              specs: [{ size: 'L', stock: 50 }],
              mainImg: 'https://example.com/img2.jpg',
              detailImgs: [],
              sales: 5,
              isOnSale: true,
              createTime: db.serverDate(),
              updateTime: db.serverDate()
            }
          ]
          
          // 尝试创建 goods 集合并插入测试数据
          await db.collection('goods').add({
            data: testData
          })
          
          return { 
            code: 0, 
            data: testData, 
            msg: '创建 goods 集合并插入测试数据成功',
            collection: 'goods (created)'
          }
        }
      }
    }
    
    return { code: 1, msg: '无效操作类型' }
  } catch (err) {
    console.error('云函数执行错误:', err)
    return { code: 2, msg: err.message }
  }
}