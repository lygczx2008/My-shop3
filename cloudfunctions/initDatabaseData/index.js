/**
 * 云函数：初始化数据库集合数据
 * 为 products 和 banners 集合添加初始数据
 */

const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

// 获取默认图片路径
const getDefaultProductImage = () => {
  return '/images/placehold.png';
};

const getDefaultBannerImage = () => {
  return '/images/placehold.png';
};

// 产品数据
const productsData = [
  {
    _id: 'product_001',
    id: 'product_001',
    name: '车载音乐U盘 16G',
    description: '高音质车载音乐播放器，支持多种音频格式',
    price: 39.00,
    originalPrice: 69.00,
    capacity: '16G',
    interface: 'USB',
    sales: 3280,
    image: getDefaultProductImage(),
    isActive: true,
    isNew: false,
    isHot: true,
    features: ['无损音质', '即插即用', '海量歌曲'],
    category: 'car_audio',
    createTime: new Date('2024-01-15'),
    updateTime: new Date('2024-01-15')
  },
  {
    _id: 'product_002',
    id: 'product_002',
    name: 'Type-C双接口音乐U盘 32G',
    description: '支持手机车载双用，Type-C双接口设计',
    price: 59.00,
    originalPrice: 89.00,
    capacity: '32G',
    interface: 'Type-C',
    sales: 1890,
    image: getDefaultProductImage(),
    isActive: true,
    isNew: true,
    isHot: false,
    features: ['双接口', '高速传输', '兼容性强'],
    category: 'car_audio',
    createTime: new Date('2024-02-20'),
    updateTime: new Date('2024-02-20')
  },
  {
    _id: 'product_003',
    id: 'product_003',
    name: '豪华版车载U盘 128G 真金版',
    description: '金属材质，足量存储，豪华金色外观',
    price: 129.00,
    originalPrice: 199.00,
    capacity: '128G',
    interface: 'USB',
    sales: 856,
    image: getDefaultProductImage(),
    isActive: true,
    isNew: true,
    isHot: true,
    features: ['金属材质', '足量存储', '豪华外观'],
    category: 'car_audio',
    createTime: new Date('2024-03-10'),
    updateTime: new Date('2024-03-10')
  },
  {
    _id: 'product_004',
    id: 'product_004',
    name: '迷你车载MP3播放器 8G',
    description: '小巧便携，支持蓝牙连接',
    price: 29.00,
    originalPrice: 49.00,
    capacity: '8G',
    interface: '3.5mm',
    sales: 4320,
    image: getDefaultProductImage(),
    isActive: true,
    isNew: false,
    isHot: true,
    features: ['小巧便携', '蓝牙连接', '长续航'],
    category: 'car_audio',
    createTime: new Date('2023-12-05'),
    updateTime: new Date('2023-12-05')
  },
  {
    _id: 'product_005',
    id: 'product_005',
    name: '专业版车载音乐U盘 64G',
    description: '专业音频芯片，支持高保真音质',
    price: 89.00,
    originalPrice: 139.00,
    capacity: '64G',
    interface: 'USB',
    sales: 1234,
    image: getDefaultProductImage(),
    isActive: true,
    isNew: false,
    isHot: false,
    features: ['专业芯片', '高保真音质', '快速充电'],
    category: 'car_audio',
    createTime: new Date('2024-01-25'),
    updateTime: new Date('2024-01-25')
  }
];

// 轮播图数据
const bannersData = [
  {
    _id: 'banner_001',
    id: 'banner_001',
    title: '车载音乐U盘特惠',
    description: '全场车载U盘限时优惠',
    image: getDefaultBannerImage(),
    link: '/pages/index/index',
    isActive: true,
    sort: 1,
    type: 'promotion',
    createTime: new Date('2024-01-01'),
    updateTime: new Date('2024-01-01')
  },
  {
    _id: 'banner_002',
    id: 'banner_002',
    title: '新品上市',
    description: 'Type-C双接口新款音乐U盘',
    image: getDefaultBannerImage(),
    link: '/pages/index/index',
    isActive: true,
    sort: 2,
    type: 'new_product',
    createTime: new Date('2024-02-01'),
    updateTime: new Date('2024-02-01')
  },
  {
    _id: 'banner_003',
    id: 'banner_003',
    title: '豪华版热销',
    description: '真金版车载U盘热销中',
    image: getDefaultBannerImage(),
    link: '/pages/index/index',
    isActive: true,
    sort: 3,
    type: 'hot_sale',
    createTime: new Date('2024-03-01'),
    updateTime: new Date('2024-03-01')
  }
];

/**
 * 主入口函数
 */
exports.main = async (event, context) => {
  console.log('🔧 开始初始化数据库集合数据...');
  
  try {
    console.log('📦 初始化 products 集合...');
    
    // 清空现有数据
    try {
      const deleteProductsResult = await db.collection('products').where({
        _id: db.command.exists(true)
      }).remove();
      console.log('清空 products 集合:', deleteProductsResult.stats.removed, '条记录');
    } catch (error) {
      console.log('清空 products 集合失败或无数据:', error.message);
    }

    // 插入产品数据
    let productSuccessCount = 0;
    for (const product of productsData) {
      try {
        await db.collection('products').add({
          data: product
        });
        console.log('✅ 添加产品:', product.name);
        productSuccessCount++;
      } catch (error) {
        console.error('❌ 添加产品失败:', product.name, error.message);
      }
    }

    console.log('🎨 初始化 banners 集合...');
    
    // 清空现有数据
    try {
      const deleteBannersResult = await db.collection('banners').where({
        _id: db.command.exists(true)
      }).remove();
      console.log('清空 banners 集合:', deleteBannersResult.stats.removed, '条记录');
    } catch (error) {
      console.log('清空 banners 集合失败或无数据:', error.message);
    }

    // 插入轮播图数据
    let bannerSuccessCount = 0;
    for (const banner of bannersData) {
      try {
        await db.collection('banners').add({
          data: banner
        });
        console.log('✅ 添加轮播图:', banner.title);
        bannerSuccessCount++;
      } catch (error) {
        console.error('❌ 添加轮播图失败:', banner.title, error.message);
      }
    }

    console.log('🎉 数据库初始化完成！');
    console.log('=====================================');
    console.log(`📦 products 集合: ${productSuccessCount}/${productsData.length} 条记录`);
    console.log(`🎨 banners 集合: ${bannerSuccessCount}/${bannersData.length} 条记录`);

    return {
      success: true,
      message: '数据库初始化完成',
      products: {
        total: productsData.length,
        success: productSuccessCount
      },
      banners: {
        total: bannersData.length,
        success: bannerSuccessCount
      }
    };

  } catch (error) {
    console.error('❌ 数据库初始化失败:', error);
    return {
      success: false,
      message: '数据库初始化失败: ' + error.message,
      error: error.message
    };
  }
};