const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 商品管理需要的集合
const collections = [
  {
    name: 'products',
    indexes: [
      { field: 'status', unique: false },
      { field: 'category', unique: false },
      { field: 'createTime', unique: false }
    ]
  },
  {
    name: 'categories',
    indexes: [
      { field: 'level', unique: false },
      { field: 'parentId', unique: false }
    ]
  },
  {
    name: 'product_stats',
    indexes: [
      { field: 'date', unique: false }
    ]
  }
]

// 初始化集合
exports.main = async (event, context) => {
  const results = []
  
  for (const collection of collections) {
    try {
      // 检查集合是否存在
      const exists = await db.collection(collection.name).limit(1).get()
      
      // 集合已存在，跳过创建
      results.push({
        collection: collection.name,
        status: 'exists',
        message: '集合已存在'
      })
      
    } catch (error) {
      if (error.errCode === -502005) {
        // 集合不存在，创建集合
        try {
          await db.createCollection(collection.name)
          results.push({
            collection: collection.name,
            status: 'created',
            message: '集合创建成功'
          })
        } catch (createError) {
          results.push({
            collection: collection.name,
            status: 'error',
            message: createError.message
          })
        }
      } else {
        results.push({
          collection: collection.name,
          status: 'error',
          message: error.message
        })
      }
    }
  }
  
  // 添加一些初始分类数据
  try {
    const categoriesCollection = db.collection('categories')
    const existingCategories = await categoriesCollection.limit(1).get()
    
    if (existingCategories.data.length === 0) {
      // 添加初始分类
      const initialCategories = [
        {
          _id: 'cat_001',
          name: '电子产品',
          level: 1,
          parentId: null,
          icon: '/images/category/electronics.png',
          sort: 1,
          status: 'active',
          createTime: new Date(),
          updateTime: new Date()
        },
        {
          _id: 'cat_002',
          name: '服装鞋包',
          level: 1,
          parentId: null,
          icon: '/images/category/clothing.png',
          sort: 2,
          status: 'active',
          createTime: new Date(),
          updateTime: new Date()
        },
        {
          _id: 'cat_003',
          name: '家居生活',
          level: 1,
          parentId: null,
          icon: '/images/category/home.png',
          sort: 3,
          status: 'active',
          createTime: new Date(),
          updateTime: new Date()
        },
        {
          _id: 'cat_004',
          name: '美妆个护',
          level: 1,
          parentId: null,
          icon: '/images/category/beauty.png',
          sort: 4,
          status: 'active',
          createTime: new Date(),
          updateTime: new Date()
        },
        {
          _id: 'cat_005',
          name: '食品饮料',
          level: 1,
          parentId: null,
          icon: '/images/category/food.png',
          sort: 5,
          status: 'active',
          createTime: new Date(),
          updateTime: new Date()
        }
      ]
      
      await categoriesCollection.add({
        data: initialCategories
      })
      
      results.push({
        collection: 'categories',
        status: 'initialized',
        message: '已添加初始分类数据'
      })
    }
  } catch (error) {
    results.push({
      collection: 'categories',
      status: 'init_error',
      message: error.message
    })
  }
  
  return {
    success: true,
    message: '商品管理数据库初始化完成',
    results: results
  }
}