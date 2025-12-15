// productManager - 商品管理云函数

const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const _ = db.command;

// 商品管理工具类
class ProductManager {
  // 生成唯一SKU
  static generateSKU(prefix = 'PRD') {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(Math.random() * 100).toString().padStart(2, '0');
    return `${prefix}${timestamp}${random}`;
  }

  // 价格验证
  static validatePrice(price) {
    const num = parseFloat(price);
    return !isNaN(num) && num > 0 && num <= 999999.99;
  }

  // 库存验证
  static validateStock(stock) {
    const num = parseInt(stock);
    return !isNaN(num) && num >= 0 && num <= 99999;
  }

  // 商品数据验证
  static validateProductData(data) {
    const errors = [];
    
    // 必填字段验证
    if (!data.name || data.name.trim().length < 2) {
      errors.push('商品名称至少2个字符');
    }
    
    if (!data.category || data.category.trim().length === 0) {
      errors.push('请选择商品分类');
    }
    
    if (!data.sku || data.sku.trim().length === 0) {
      errors.push('SKU编码不能为空');
    }
    
    // 价格验证
    if (!this.validatePrice(data.price)) {
      errors.push('请输入有效的价格');
    }
    
    // 库存验证
    if (!this.validateStock(data.stock)) {
      errors.push('请输入有效的库存数量');
    }
    
    // 图片验证
    if (!data.images || !Array.isArray(data.images) || data.images.length === 0) {
      errors.push('请至少上传一张商品图片');
    }
    
    if (data.images && data.images.length > 9) {
      errors.push('最多上传9张商品图片');
    }
    
    return errors;
  }

  // 处理商品数据
  static processProductData(data, userId) {
    const now = new Date();
    
    return {
      name: data.name.trim(),
      category: data.category.trim(),
      sku: data.sku.trim(),
      description: data.description ? data.description.trim() : '',
      price: parseFloat(data.price),
      originalPrice: data.originalPrice ? parseFloat(data.originalPrice) : null,
      stock: parseInt(data.stock),
      images: data.images,
      tags: Array.isArray(data.tags) ? data.tags.slice(0, 10) : [],
      attributes: Array.isArray(data.attributes) ? data.attributes : [],
      status: data.status || 'active',
      createTime: data.createTime || now,
      updateTime: now,
      createBy: userId,
      updateBy: userId
    };
  }
}

// 云函数主入口
exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext();
  const { action, data } = event;

  console.log('商品管理云函数调用', { action, data, userId: OPENID });

  try {
    let result;

    switch (action) {
      case 'create':
        result = await createProduct(data, OPENID);
        break;
      
      case 'update':
        result = await updateProduct(data, OPENID);
        break;
      
      case 'delete':
        result = await deleteProduct(data, OPENID);
        break;
      
      case 'get':
        result = await getProduct(data, OPENID);
        break;
      
      case 'list':
        result = await listProducts(data, OPENID);
        break;
      
      case 'batchUpdate':
        result = await batchUpdateProducts(data, OPENID);
        break;
      
      case 'batchDelete':
        result = await batchDeleteProducts(data, OPENID);
        break;
      
      case 'getStats':
        result = await getStats(OPENID);
        break;
      
      case 'generateSKU':
        result = { sku: ProductManager.generateSKU(data.prefix) };
        break;
      
      default:
        throw new Error('不支持的操作类型');
    }

    return {
      success: true,
      data: result,
      message: '操作成功'
    };

  } catch (error) {
    console.error('商品管理云函数错误:', error);
    
    return {
      success: false,
      error: error.message || '操作失败',
      code: error.code || 'OPERATION_FAILED'
    };
  }
};

// 创建商品
async function createProduct(data, userId) {
  // 验证商品数据
  const validationErrors = ProductManager.validateProductData(data);
  if (validationErrors.length > 0) {
    throw new Error(validationErrors.join('; '));
  }

  // 处理商品数据
  const productData = ProductManager.processProductData(data, userId);
  
  // 检查SKU唯一性
  const existingSKU = await db.collection('products')
    .where({ sku: productData.sku })
    .get();
  
  if (existingSKU.data.length > 0) {
    throw new Error('SKU编码已存在，请更换');
  }

  // 创建商品
  const result = await db.collection('products').add({
    data: productData
  });

  return {
    id: result._id,
    ...productData
  };
}

// 更新商品
async function updateProduct(data, userId) {
  if (!data.id) {
    throw new Error('商品ID不能为空');
  }

  // 验证商品数据
  const validationErrors = ProductManager.validateProductData(data);
  if (validationErrors.length > 0) {
    throw new Error(validationErrors.join('; '));
  }

  // 获取原商品信息
  const originalProduct = await db.collection('products')
    .doc(data.id)
    .get();
  
  if (!originalProduct.data) {
    throw new Error('商品不存在');
  }

  // 如果SKU发生变化，检查唯一性
  if (originalProduct.data.sku !== data.sku.trim()) {
    const existingSKU = await db.collection('products')
      .where({ 
        sku: data.sku.trim(),
        _id: _.neq(data.id)
      })
      .get();
    
    if (existingSKU.data.length > 0) {
      throw new Error('SKU编码已存在，请更换');
    }
  }

  // 处理商品数据
  const productData = ProductManager.processProductData(data, userId);
  delete productData.createTime; // 保持创建时间不变
  delete productData.createBy;   // 保持创建者不变

  // 更新商品
  await db.collection('products')
    .doc(data.id)
    .update({
      data: productData
    });

  return {
    id: data.id,
    ...productData
  };
}

// 删除商品
async function deleteProduct(data, userId) {
  if (!data.id) {
    throw new Error('商品ID不能为空');
  }

  // 获取商品信息
  const product = await db.collection('products')
    .doc(data.id)
    .get();
  
  if (!product.data) {
    throw new Error('商品不存在');
  }

  // 删除商品
  await db.collection('products')
    .doc(data.id)
    .remove();

  return { id: data.id, deleted: true };
}

// 获取单个商品
async function getProduct(data, userId) {
  if (!data.id) {
    throw new Error('商品ID不能为空');
  }

  const result = await db.collection('products')
    .doc(data.id)
    .get();

  if (!result.data) {
    throw new Error('商品不存在');
  }

  return result.data;
}

// 获取商品列表
async function listProducts(data, userId) {
  const {
    page = 1,
    pageSize = 20,
    keyword = '',
    category = '',
    status = '',
    sortBy = 'updateTime',
    sortOrder = 'desc'
  } = data;

  // 构建查询条件
  let query = db.collection('products');

  // 搜索条件
  if (keyword) {
    query = query.where(_.or([
      { name: db.RegExp({
        regexp: keyword,
        options: 'i'
      })},
      { sku: db.RegExp({
        regexp: keyword,
        options: 'i'
      })},
      { category: db.RegExp({
        regexp: keyword,
        options: 'i'
      })}
    ]));
  }

  // 分类筛选
  if (category) {
    query = query.where({ category });
  }

  // 状态筛选
  if (status && status !== 'all') {
    query = query.where({ status });
  }

  // 排序
  const sortDirection = sortOrder === 'desc' ? 'desc' : 'asc';
  query = query.orderBy(sortBy, sortDirection);

  // 分页
  const skipCount = (page - 1) * pageSize;
  query = query.skip(skipCount).limit(pageSize);

  const result = await query.get();
  
  // 获取总数
  const countResult = await query.field({}).count();

  return {
    list: result.data,
    total: countResult.total,
    page: page,
    pageSize: pageSize,
    hasMore: result.data.length === pageSize
  };
}

// 批量更新商品状态
async function batchUpdateProducts(data, userId) {
  if (!data.ids || !Array.isArray(data.ids) || data.ids.length === 0) {
    throw new Error('请选择要操作的商品');
  }

  if (!data.status) {
    throw new Error('状态不能为空');
  }

  const now = new Date();

  // 批量更新
  const batch = db.batch();
  data.ids.forEach(id => {
    batch.collection('products').doc(id).update({
      data: {
        status: data.status,
        updateTime: now,
        updateBy: userId
      }
    });
  });

  const result = await batch.commit();

  return {
    updatedCount: data.ids.length,
    status: data.status
  };
}

// 批量删除商品
async function batchDeleteProducts(data, userId) {
  if (!data.ids || !Array.isArray(data.ids) || data.ids.length === 0) {
    throw new Error('请选择要删除的商品');
  }

  // 批量删除
  const batch = db.batch();
  data.ids.forEach(id => {
    batch.collection('products').doc(id).remove();
  });

  const result = await batch.commit();

  return {
    deletedCount: data.ids.length
  };
}

// 获取统计信息
async function getStats(userId) {
  const [
    totalResult,
    activeResult,
    inactiveResult,
    pendingResult
  ] = await Promise.all([
    db.collection('products').count(),
    db.collection('products').where({ status: 'active' }).count(),
    db.collection('products').where({ status: 'inactive' }).count(),
    db.collection('products').where({ status: 'pending' }).count()
  ]);

  return {
    total: totalResult.total,
    active: activeResult.total,
    inactive: inactiveResult.total,
    pending: pendingResult.total
  };
}