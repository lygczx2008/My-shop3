/**
 * 订单管理云函数
 * 提供订单创建和查询功能
 */

const cloud = require('wx-server-sdk');

// 初始化云开发环境
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const _ = db.command;

/**
 * 生成唯一订单ID
 * @returns {string} 订单ID
 */
const generateOrderId = () => {
  return `order_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * 订单管理主入口
 */
exports.main = async (event, context) => {
  const { action, ...data } = event;
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;

  try {
    switch (action) {
      case 'createOrder':
        return await createOrder(data, openid);
      case 'getUserOrders':
        return await getUserOrders(data, openid);
      default:
        return {
          success: false,
          message: '无效的操作类型'
        };
    }
  } catch (error) {
    console.error('订单管理云函数错误:', error);
    return {
      success: false,
      message: '服务器内部错误',
      error: error.message
    };
  }
};

/**
 * 验证地址信息
 * @param {Object} address 地址信息
 * @returns {boolean} 是否为有效地址
 */
function validateAddress(address) {
  if (!address || typeof address !== 'object') return false;
  
  const { name, phone, province, city, district, detail } = address;
  
  // 基础字段验证
  if (!name || !phone || !province || !city || !district || !detail) {
    return false;
  }
  
  // 姓名验证（1-20个字符）
  if (typeof name !== 'string' || name.length < 1 || name.length > 20) {
    return false;
  }
  
  // 手机号验证（中国大陆手机号格式）
  if (!/^1[3-9]\d{9}$/.test(phone)) {
    return false;
  }
  
  // 地址详情验证（5-200个字符）
  if (typeof detail !== 'string' || detail.length < 5 || detail.length > 200) {
    return false;
  }
  
  return true;
}

/**
 * 创建订单
 * @param {Object} data 订单数据
 * @param {string} openid 用户OpenID
 * @returns {Object} 操作结果
 */
async function createOrder(data, openid) {
  // 参数校验 - 更严格的输入验证
  const { goodsList, address } = data;
  
  // 基础必填字段验证
  if (!goodsList || !Array.isArray(goodsList) || !goodsList.length || !address) {
    return {
      success: false,
      message: '缺少必要参数或参数格式错误'
    };
  }
  
  // 商品列表验证
  for (const item of goodsList) {
    if (!item.goodsId || !item.size || !item.count) {
      return {
        success: false,
        message: '商品列表中缺少必要参数'
      };
    }
    
    // 商品ID格式验证（以goods_开头）
    if (typeof item.goodsId !== 'string' || !/^goods_/.test(item.goodsId)) {
      return {
        success: false,
        message: '商品ID格式错误'
      };
    }
    
    // 规格验证
    if (typeof item.size !== 'string' || item.size.length < 1 || item.size.length > 20) {
      return {
        success: false,
        message: '商品规格格式错误'
      };
    }
    
    // 数量验证（1-99件）
    const count = parseInt(item.count);
    if (isNaN(count) || count < 1 || count > 99) {
      return {
        success: false,
        message: '商品数量必须为1-99之间的整数'
      };
    }
  }
  
  // 地址验证
  if (!validateAddress(address)) {
    return {
      success: false,
      message: '地址信息格式错误或不完整'
    };
  }

  // 生成订单ID
  const orderId = generateOrderId();
  
  // 查询商品信息，计算订单总价
  let totalPrice = 0;
  const productPromises = goodsList.map(async (item) => {
    const goods = await db.collection('goods').where({
      goodsId: item.goodsId
    }).get();
    
    if (goods.data.length === 0) {
      throw new Error(`商品不存在: ${item.goodsId}`);
    }
    
    const product = goods.data[0];
    const spec = product.specs.find(s => s.size === item.size);
    
    if (!spec) {
      throw new Error(`商品规格不存在: ${item.goodsId} - ${item.size}`);
    }
    
    const count = parseInt(item.count);
    if (spec.stock < count) {
      throw new Error(`商品库存不足: ${item.goodsId} - ${item.size}`);
    }
    
    const itemPrice = product.price * count;
    totalPrice += itemPrice;
    
    return {
      goodsId: item.goodsId,
      size: item.size,
      count: count,
      price: product.price,
      name: product.goodsName,
      mainImg: product.mainImg
    };
  });
  
  const productList = await Promise.all(productPromises);
  
  // 初始化订单数据（数据清理）
  const orderData = {
    orderId,
    goodsList: productList,
    totalPrice,
    address: {
      name: address.name.trim(),
      phone: address.phone.trim(),
      province: address.province.trim(),
      city: address.city.trim(),
      district: address.district.trim(),
      detail: address.detail.trim(),
      isDefault: address.isDefault || false
    },
    status: 'pending', // 订单状态：pending-待支付，paid-已支付，shipped-已发货，completed-已完成，cancelled-已取消
    _openid: openid,
    createTime: db.serverDate(),
    updateTime: db.serverDate()
  };

  // 添加到数据库
  await db.collection('orders').add({
    data: orderData
  });

  return {
    success: true,
    orderId
  };
}

/**
 * 查询用户订单
 * @param {Object} data 查询参数
 * @param {string} openid 用户OpenID
 * @returns {Object} 订单列表
 */
async function getUserOrders(data, openid) {
  const { status = 'all', page = 1, size = 10 } = data;
  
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
  
  // 状态参数验证
  const validStatus = ['all', 'pending', 'paid', 'shipped', 'completed', 'cancelled'];
  if (!validStatus.includes(status)) {
    return {
      success: false,
      message: '无效的订单状态'
    };
  }
  
  // 构建查询条件
  let query = db.collection('orders').where({
    _openid: openid
  });
  
  // 按状态筛选
  if (status !== 'all') {
    query = query.where({
      status: status
    });
  }
  
  // 分页处理
  const skip = (parsedPage - 1) * parsedSize;
  const limit = parsedSize;
  
  // 查询订单总数
  const totalResult = await query.count();
  const total = totalResult.total;
  
  // 查询订单列表
  const result = await query
    .orderBy('createTime', 'desc')
    .skip(skip)
    .limit(limit)
    .get();

  return {
    success: true,
    list: result.data,
    total,
    page: parsedPage,
    size: parsedSize
  };
}
