/**
 * 商品管理云函数
 * 提供商品添加和查询功能
 */

const cloud = require('wx-server-sdk')

// 初始化云开发环境
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database();
const _ = db.command;

/**
 * 生成唯一商品ID
 * @returns {string} 商品ID
 */
const generateGoodsId = () => {
  return `goods_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * 商品管理主入口
 */
exports.main = async (event, context) => {
  const { action, ...data } = event;
  const wxContext = cloud.getWXContext();

  try {
    switch (action) {
      case 'addGoods':
        return await addGoods(data, wxContext);
      case 'getGoodsList':
        return await getGoodsList(data);
      default:
        return {
          success: false,
          message: '无效的操作类型'
        };
    }
  } catch (error) {
    console.error('商品管理云函数错误:', error);
    return {
      success: false,
      message: '服务器内部错误',
      error: error.message
    };
  }
};

/**
 * 验证商品图片URL格式
 * @param {string} url 图片URL
 * @returns {boolean} 是否为有效URL
 */
function validateImageUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const urlPattern = /^(https?:\/\/)[\w\-]+(\.[\w\-]+)+([\w\-\.,@?^=%&:/~\+#]*[\w\-\@?^=%&/~\+#])?$/;
  return urlPattern.test(url);
}

/**
 * 添加商品
 * @param {Object} data 商品数据
 * @param {Object} wxContext 微信上下文
 * @returns {Object} 操作结果
 */
async function addGoods(data, wxContext) {
  // 参数校验 - 更严格的输入验证
  const { goodsName, price, specs, mainImg, detailImgs } = data;
  
  // 基础必填字段验证
  if (!goodsName || !price || !specs || !Array.isArray(specs) || !specs.length || !mainImg) {
    return {
      success: false,
      message: '缺少必要参数或参数格式错误'
    };
  }
  
  // 商品名称验证（1-50个字符）
  if (typeof goodsName !== 'string' || goodsName.length < 1 || goodsName.length > 50) {
    return {
      success: false,
      message: '商品名称必须为1-50个字符'
    };
  }
  
  // 价格验证（必须为正数，最多两位小数）
  const parsedPrice = parseFloat(price);
  if (isNaN(parsedPrice) || parsedPrice <= 0 || !/^\d+(\.\d{1,2})?$/.test(price.toString())) {
    return {
      success: false,
      message: '价格必须为正数，最多两位小数'
    };
  }
  
  // 规格验证
  for (const spec of specs) {
    if (!spec.size || typeof spec.size !== 'string' || spec.size.length > 20) {
      return {
        success: false,
        message: '商品规格名称格式错误'
      };
    }
    const stock = parseInt(spec.stock || 0);
    if (isNaN(stock) || stock < 0 || stock > 99999) {
      return {
        success: false,
        message: '商品库存必须为0-99999之间的整数'
      };
    }
  }
  
  // 主图URL验证
  if (!validateImageUrl(mainImg)) {
    return {
      success: false,
      message: '主图URL格式错误'
    };
  }
  
  // 详情图验证
  if (detailImgs && Array.isArray(detailImgs)) {
    for (const img of detailImgs) {
      if (!validateImageUrl(img)) {
        return {
          success: false,
          message: '详情图URL格式错误'
        };
      }
    }
  }

  // 生成商品ID
  const goodsId = generateGoodsId();
  
  // 初始化商品数据（数据清理）
  const goodsData = {
    goodsId,
    goodsName: goodsName.trim(),
    price: parsedPrice,
    specs: specs.map(spec => ({
      size: spec.size.trim(),
      stock: parseInt(spec.stock || 0)
    })),
    mainImg,
    detailImgs: Array.isArray(detailImgs) ? detailImgs.filter(img => validateImageUrl(img)) : [],
    sales: 0,
    isOnSale: true,
    createTime: db.serverDate(),
    updateTime: db.serverDate()
  };

  // 添加到数据库
  await db.collection('products').add({
    data: goodsData
  });

  return {
    success: true,
    goodsId
  };
}

/**
 * 查询商品列表
 * @param {Object} data 查询参数
 * @returns {Object} 商品列表
 */
async function getGoodsList(data) {
  const { page = 1, size = 10, sort = 'sales' } = data;
  
  // 分页参数验证
  const parsedPage = parseInt(page);
  const parsedSize = parseInt(size);
  
  if (isNaN(parsedPage) || parsedPage < 1 || parsedPage > 1000) {
    return {
      success: false,
      message: '页码必须为1-1000之间的整数'
    };
  }
  
  if (isNaN(parsedSize) || parsedSize < 1 || parsedSize > 100) {
    return {
      success: false,
      message: '每页数量必须为1-100之间的整数'
    };
  }
  
  // 排序参数验证
  const validSortOptions = ['sales', 'price_asc', 'price_desc'];
  if (!validSortOptions.includes(sort)) {
    return {
      success: false,
      message: '无效的排序选项'
    };
  }
  
  // 分页参数处理
  const skip = (parsedPage - 1) * parsedSize;
  const limit = parsedSize;
  
  // 构建查询条件
  const query = db.collection('products');
  
  // 构建排序条件
  let orderBy = { sales: -1 };
  if (sort === 'price_asc') {
    orderBy = { price: 1 };
  } else if (sort === 'price_desc') {
    orderBy = { price: -1 };
  }
  
  // 查询商品总数
  const totalResult = await query.count();
  const total = totalResult.total;
  
  // 查询商品列表
  const listResult = await query
    .where({ isOnSale: true })
    .orderBy(Object.keys(orderBy)[0], Object.values(orderBy)[0])
    .skip(skip)
    .limit(limit)
    .get();

  return {
    success: true,
    list: listResult.data,
    total,
    page: parsedPage,
    size: parsedSize
  };
}
