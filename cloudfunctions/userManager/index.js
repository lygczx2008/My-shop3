/**
 * 用户管理云函数
 * 提供用户地址管理功能
 */

const cloud = require('wx-server-sdk');

// 初始化云开发环境
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const _ = db.command;

/**
 * 生成唯一地址ID
 * @returns {string} 地址ID
 */
const generateAddrId = () => {
  return `addr_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * 用户管理主入口
 */
exports.main = async (event, context) => {
  const { action, ...data } = event;
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;

  try {
    switch (action) {
      case 'saveAddress':
        return await saveAddress(data, openid);
      case 'getAddressList':
        return await getAddressList(openid);
      default:
        return {
          success: false,
          message: '无效的操作类型'
        };
    }
  } catch (error) {
    console.error('用户管理云函数错误:', error);
    return {
      success: false,
      message: '服务器内部错误',
      error: error.message
    };
  }
};

/**
 * 保存用户地址
 * @param {Object} data 地址数据
 * @param {string} openid 用户OpenID
 * @returns {Object} 操作结果
 */
async function saveAddress(data, openid) {
  // 参数校验
  const { name, phone, region, detail, isDefault = false } = data;
  
  if (!name || !phone || !region || !Array.isArray(region) || !region.length || !detail) {
    return {
      success: false,
      message: '缺少必要参数或参数格式错误'
    };
  }

  // 验证手机号格式
  const phoneRegex = /^1[3-9]\d{9}$/;
  if (!phoneRegex.test(phone)) {
    return {
      success: false,
      message: '手机号格式错误'
    };
  }

  // 查询用户信息
  const userInfoResult = await db.collection('userInfo').where({
    _openid: openid
  }).get();

  let userInfo = userInfoResult.data[0];
  const addrId = generateAddrId();

  // 初始化新地址
  const newAddress = {
    addrId,
    name,
    phone,
    region,
    detail,
    isDefault,
    createTime: db.serverDate(),
    updateTime: db.serverDate()
  };

  if (userInfo) {
    // 用户已存在，更新地址列表
    let addressList = userInfo.addressList || [];
    
    // 如果设置为默认地址，取消其他默认地址
    if (isDefault) {
      addressList = addressList.map(addr => ({
        ...addr,
        isDefault: false
      }));
    }
    
    // 检查是否是更新现有地址
    const addrIndex = addressList.findIndex(addr => addr.addrId === data.addrId);
    if (addrIndex >= 0) {
      // 更新现有地址
      addressList[addrIndex] = {
        ...addressList[addrIndex],
        name,
        phone,
        region,
        detail,
        isDefault,
        updateTime: db.serverDate()
      };
    } else {
      // 添加新地址
      addressList.push(newAddress);
    }

    // 更新用户信息
    await db.collection('userInfo').doc(userInfo._id).update({
      data: {
        addressList,
        updateTime: db.serverDate()
      }
    });
  } else {
    // 用户不存在，创建新用户
    await db.collection('userInfo').add({
      data: {
        _openid: openid,
        addressList: [newAddress],
        createTime: db.serverDate(),
        updateTime: db.serverDate()
      }
    });
  }

  return {
    success: true,
    addrId
  };
}

/**
 * 获取用户地址列表
 * @param {string} openid 用户OpenID
 * @returns {Object} 地址列表
 */
async function getAddressList(openid) {
  // 查询用户信息
  const userInfoResult = await db.collection('userInfo').where({
    _openid: openid
  }).get();

  if (userInfoResult.data.length === 0) {
    return {
      success: true,
      list: []
    };
  }

  const userInfo = userInfoResult.data[0];
  const addressList = userInfo.addressList || [];

  return {
    success: true,
    list: addressList
  };
}
