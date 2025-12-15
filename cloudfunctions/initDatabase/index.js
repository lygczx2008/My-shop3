// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 需要创建的集合列表
const COLLECTIONS = [
  {
    name: 'users',
    description: '用户信息',
    indexes: [
      { field: 'openid', unique: true },
      { field: 'createTime' }
    ]
  },
  {
    name: 'products', 
    description: '商品信息',
    indexes: [
      { field: 'categoryId' },
      { field: 'status' },
      { field: 'createTime' }
    ]
  },
  {
    name: 'orders',
    description: '订单信息', 
    indexes: [
      { field: 'userId' },
      { field: 'status' },
      { field: 'createTime' }
    ]
  },
  {
    name: 'cart',
    description: '购物车',
    indexes: [
      { field: 'userId' },
      { field: 'productId' }
    ]
  },
  {
    name: 'addresses',
    description: '收货地址',
    indexes: [
      { field: 'userId' },
      { field: 'isDefault' }
    ]
  },
  {
    name: 'paymentLogs',
    description: '支付日志',
    indexes: [
      { field: 'orderId' },
      { field: 'userId' },
      { field: 'paymentMethod' },
      { field: 'createTime' }
    ]
  },
  {
    name: 'paymentErrors',
    description: '支付错误记录',
    indexes: [
      { field: 'orderId' },
      { field: 'errorType' },
      { field: 'createTime' }
    ]
  },
  {
    name: 'banners',
    description: '轮播图',
    indexes: [
      { field: 'position' },
      { field: 'status' }
    ]
  },
  {
    name: 'reviews',
    description: '商品评价',
    indexes: [
      { field: 'productId' },
      { field: 'userId' },
      { field: 'createTime' }
    ]
  },
  {
    name: '_connection_test',
    description: '连接测试集合',
    indexes: []
  }
]

// 云函数入口函数
exports.main = async (event, context) => {
  const { action = 'init' } = event
  
  try {
    console.log('开始初始化数据库集合...')
    
    const results = []
    
    for (const collection of COLLECTIONS) {
      try {
        // 尝试访问集合，如果不存在会自动创建
        await db.collection(collection.name).limit(1).get()
        
        // 如果集合为空，添加一条初始记录
        const countResult = await db.collection(collection.name).count()
        if (countResult.total === 0) {
          await db.collection(collection.name).add({
            data: {
              _init: true,
              collectionName: collection.name,
              description: collection.description,
              createTime: new Date(),
              env: cloud.DYNAMIC_CURRENT_ENV
            }
          })
        }
        
        results.push({
          collection: collection.name,
          status: 'success',
          message: '集合创建成功'
        })
        
        console.log(`✓ 集合 ${collection.name} 初始化完成`)
        
      } catch (error) {
        console.error(`✗ 集合 ${collection.name} 初始化失败:`, error)
        results.push({
          collection: collection.name,
          status: 'error',
          message: error.message
        })
      }
    }
    
    return {
      code: 'SUCCESS',
      message: '数据库集合初始化完成',
      data: {
        env: cloud.DYNAMIC_CURRENT_ENV,
        results,
        totalCount: COLLECTIONS.length,
        successCount: results.filter(r => r.status === 'success').length,
        errorCount: results.filter(r => r.status === 'error').length
      }
    }
    
  } catch (error) {
    console.error('数据库初始化失败:', error)
    return {
      code: 'ERROR',
      message: '数据库初始化失败',
      error: error.message
    }
  }
}