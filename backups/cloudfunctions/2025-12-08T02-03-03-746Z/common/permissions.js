/**
 * 数据库权限配置
 */

const PERMISSIONS = {
  // 用户信息集合权限
  userInfo: {
    read: true,
    write: true,
    create: true,
    update: true,
    delete: false, // 不允许删除用户，只能注销
    fields: {
      // 公开字段
      public: ['openId', 'nickName', 'avatarUrl', 'createTime', 'lastLoginTime'],
      // 私有字段（仅自己可读写）
      private: ['phone', 'address', 'realName', 'idCard', 'email'],
      // 管理员字段
      admin: ['role', 'status', 'notes', 'adminRemark']
    }
  },
  
  // 商品集合权限
  goods: {
    read: true, // 所有用户可读
    write: false, // 默认不可写
    create: false, // 默认不可创建
    update: false, // 默认不可更新
    delete: false, // 默认不可删除
    admin: {
      read: true,
      write: true,
      create: true,
      update: true,
      delete: true
    },
    fields: {
      public: ['_id', 'name', 'price', 'image', 'description', 'category', 'tags', 'createTime', 'updateTime', 'status'],
      private: ['cost', 'supplier', 'inventory', 'sales', 'profit'],
      admin: ['adminFields', 'internalNotes']
    }
  },
  
  // 订单集合权限
  orders: {
    read: 'owner', // 仅订单所有者和管理员可读
    write: 'owner', // 仅订单所有者和管理员可写
    create: true, // 登录用户可创建
    update: 'owner', // 仅订单所有者和管理员可更新
    delete: 'admin', // 仅管理员可删除
    fields: {
      owner: ['_id', 'orderNo', 'products', 'totalAmount', 'status', 'createTime', 'updateTime', 'userId'],
      admin: ['adminFields', 'internalNotes', 'profit', 'cost'],
      system: ['paymentId', 'transactionId', 'refunds']
    }
  },
  
  // 支付日志集合权限
  paymentLogs: {
    read: 'admin', // 仅管理员可读
    write: 'system', // 仅系统可写
    create: 'system', // 仅系统可创建
    update: 'admin', // 仅管理员可更新
    delete: 'admin', // 仅管理员可删除
    fields: {
      public: ['_id', 'orderId', 'amount', 'method', 'status', 'createTime'],
      private: ['transactionId', 'paymentData', 'callbackData'],
      admin: ['errorLogs', 'debugInfo', 'systemData']
    }
  },
  
  // 支付令牌集合权限
  paymentTokens: {
    read: 'system', // 仅系统可读
    write: 'system', // 仅系统可写
    create: 'system', // 仅系统可创建
    update: 'system', // 仅系统可更新
    delete: 'system', // 仅系统可删除
    ttl: 900 // 15分钟过期
  },
  
  // 错误日志集合权限
  errorLogs: {
    read: 'admin', // 仅管理员可读
    write: 'system', // 仅系统可写
    create: 'system', // 仅系统可创建
    update: 'admin', // 仅管理员可更新
    delete: 'admin', // 仅管理员可删除
    ttl: 604800 // 7天过期
  }
};

// 权限检查函数
const checkPermission = (user, resource, action, data = {}) => {
  const permission = PERMISSIONS[resource];
  if (!permission) {
    return { allowed: false, reason: 'Resource not found' };
  }
  
  // 检查用户角色
  const userRole = user.role || 'user';
  
  // 管理员权限
  if (userRole === 'admin' && permission.admin) {
    return { allowed: true, scope: 'admin' };
  }
  
  // 检查具体权限
  const permValue = permission[action];
  
  // 布尔值权限
  if (typeof permValue === 'boolean') {
    return { allowed: permValue };
  }
  
  // 字符串权限（'owner', 'admin', 'system'）
  if (typeof permValue === 'string') {
    switch (permValue) {
      case 'owner':
        // 检查是否是资源所有者
        if (data.userId === user.openId || data.userId === user._id) {
          return { allowed: true, scope: 'owner' };
        }
        return { allowed: false, reason: 'Permission denied: owner required' };
        
      case 'admin':
        // 检查是否是管理员
        if (userRole === 'admin') {
          return { allowed: true, scope: 'admin' };
        }
        return { allowed: false, reason: 'Permission denied: admin required' };
        
      case 'system':
        // 系统权限，仅云函数内部调用
        return { allowed: false, reason: 'Permission denied: system only' };
        
      default:
        return { allowed: false, reason: 'Unknown permission type' };
    }
  }
  
  return { allowed: false, reason: 'Permission not configured' };
};

// 字段权限过滤
const filterFields = (data, user, resource, scope = 'public') => {
  const permission = PERMISSIONS[resource];
  if (!permission || !permission.fields) {
    return data;
  }
  
  const userRole = user.role || 'user';
  let allowedFields = [];
  
  // 根据用户角色和作用域确定允许的字段
  if (userRole === 'admin') {
    allowedFields = [
      ...permission.fields.public,
      ...permission.fields.private,
      ...permission.fields.admin
    ];
  } else if (scope === 'owner') {
    allowedFields = [
      ...permission.fields.public,
      ...permission.fields.private
    ];
  } else {
    allowedFields = permission.fields.public;
  }
  
  // 过滤数据
  const filteredData = {};
  allowedFields.forEach(field => {
    if (data.hasOwnProperty(field)) {
      filteredData[field] = data[field];
    }
  });
  
  return filteredData;
};

module.exports = {
  PERMISSIONS,
  checkPermission,
  filterFields
};