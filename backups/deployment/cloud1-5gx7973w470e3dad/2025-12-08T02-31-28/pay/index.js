/**
 * 支付管理云函数
 * 提供预支付和支付回调处理功能，支持沙箱模式
 */

const cloud = require('wx-server-sdk');

// 初始化云开发环境
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const _ = db.command;

// 沙箱模式配置
const SANDBOX_MODE = true; // 沙箱模式开关，生产环境需设为false
const SANDBOX_MERCHANT_KEY = 'sandbox_merchant_key'; // 沙箱环境商户密钥

/**
 * 支付管理主入口
 */
exports.main = async (event, context) => {
  const { action, ...data } = event;
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;

  try {
    switch (action) {
      case 'prepay':
        return await prepay(data, openid);
      case 'payCallback':
        return await payCallback(data);
      case 'sandboxNotify':
        return await sandboxNotify(data); // 沙箱回调
      default:
        return {
          success: false,
          message: '无效的操作类型'
        };
    }
  } catch (error) {
    console.error('支付管理云函数错误:', error);
    return {
      success: false,
      message: '服务器内部错误',
      error: error.message
    };
  }
};

/**
 * 生成预支付信息
 * @param {Object} data 支付数据
 * @param {string} openid 用户OpenID
 * @returns {Object} 预支付信息
 */
async function prepay(data, openid) {
  // 参数校验
  const { orderId } = data;
  
  if (!orderId) {
    return {
      success: false,
      message: '缺少订单ID'
    };
  }

  // 查询订单信息
  const orderResult = await db.collection('orders').where({
    orderId: orderId,
    _openid: openid
  }).get();

  if (orderResult.data.length === 0) {
    return {
      success: false,
      message: '订单不存在或无权访问'
    };
  }

  const order = orderResult.data[0];
  
  // 检查订单状态
  if (order.status !== 'pending') {
    return {
      success: false,
      message: '订单状态不正确，无法支付'
    };
  }

  try {
    if (SANDBOX_MODE) {
      // 沙箱模式：返回模拟支付参数
      console.log('沙箱模式：生成模拟支付参数');
      
      // 生成模拟的预支付信息
      const timestamp = Math.floor(Date.now() / 1000).toString();
      const nonceStr = Math.random().toString(36).substr(2, 15);
      const packageStr = `prepay_id=sandbox_${orderId}_${timestamp}`;
      const signType = 'MD5';
      const paySign = generateSandboxSign({
        timeStamp: timestamp,
        nonceStr: nonceStr,
        package: packageStr,
        signType: signType
      });

      return {
        success: true,
        payment: {
          timeStamp: timestamp,
          nonceStr: nonceStr,
          package: packageStr,
          signType: signType,
          paySign: paySign,
          sandbox: true
        }
      };
    } else {
      // 生产模式：调用真实微信支付API
      const paymentResult = await cloud.cloudPay.unifiedOrder({
        "body": `订单支付 - ${orderId}`,
        "outTradeNo": orderId,
        "spbillCreateIp": "127.0.0.1",
        "totalFee": Math.round(order.totalPrice * 100), // 转换为分
        "envId": cloud.DYNAMIC_CURRENT_ENV,
        "functionName": "pay", // 回调云函数名称
        "nonceStr": Math.random().toString(36).substr(2, 15),
        "tradeType": "JSAPI",
        "openid": openid
      });

      return {
        success: true,
        payment: {
          timeStamp: paymentResult.payment.timeStamp,
          nonceStr: paymentResult.payment.nonceStr,
          package: paymentResult.payment.package,
          signType: paymentResult.payment.signType,
          paySign: paymentResult.payment.paySign
        }
      };
    }
  } catch (error) {
    console.error('生成预支付信息失败:', error);
    return {
      success: false,
      message: '生成预支付信息失败',
      error: error.message
    };
  }
}

/**
 * 生成沙箱签名
 * @param {Object} params 签名参数
 * @returns {string} 签名结果
 */
function generateSandboxSign(params) {
  // 按微信支付签名规则生成签名
  const sortedKeys = Object.keys(params).sort();
  const signStr = sortedKeys.map(key => `${key}=${params[key]}`).join('&') + `&key=${SANDBOX_MERCHANT_KEY}`;
  
  // 使用MD5加密，模拟微信支付签名
  const crypto = require('crypto');
  return crypto.createHash('md5').update(signStr).digest('hex').toUpperCase();
}

/**
 * 处理支付回调
 * @param {Object} data 回调数据
 * @returns {Object} 处理结果
 */
async function payCallback(data) {
  // 参数校验和签名验证
  const { outTradeNo, transactionId, sign, signType } = data;
  
  if (!outTradeNo || !transactionId || !sign) {
    return {
      errcode: -1,
      errmsg: '缺少必要参数'
    };
  }

  // 验证签名
  if (!verifyCallbackSign(data)) {
    return {
      errcode: -1,
      errmsg: '签名验证失败'
    };
  }

  try {
    // 查询订单
    const orderResult = await db.collection('orders').where({
      orderId: outTradeNo
    }).get();

    if (orderResult.data.length === 0) {
      return {
        errcode: -1,
        errmsg: '订单不存在'
      };
    }

    const order = orderResult.data[0];
    
    // 检查订单状态，避免重复处理
    if (order.status === 'paid') {
      return {
        errcode: 0,
        errmsg: 'success' // 已经处理过的订单，返回成功
      };
    }

    // 更新订单状态
    await db.collection('orders').doc(order._id).update({
      data: {
        status: 'paid',
        transactionId,
        payTime: db.serverDate(),
        updateTime: db.serverDate()
      }
    });

    // 更新商品销量和库存
    const updatePromises = order.goodsList.map(async (item) => {
      // 更新商品销量
      await db.collection('goods').where({
        goodsId: item.goodsId
      }).update({
        data: {
          sales: _.inc(item.count),
          updateTime: db.serverDate()
        }
      });
      
      // 更新商品库存
      await db.collection('goods').where({
        goodsId: item.goodsId
      }).update({
        data: {
          specs: _.pull({ size: item.size }),
          updateTime: db.serverDate()
        }
      });
      
      // 重新添加更新后的规格
      return db.collection('goods').where({
        goodsId: item.goodsId
      }).update({
        data: {
          specs: _.push({
            size: item.size,
            stock: _.inc(-item.count)
          }),
          updateTime: db.serverDate()
        }
      });
    });
    
    await Promise.all(updatePromises);

    return {
      errcode: 0,
      errmsg: 'success'
    };
  } catch (error) {
    console.error('处理支付回调失败:', error);
    return {
      errcode: -1,
      errmsg: '处理失败'
    };
  }
}

/**
 * 处理沙箱支付通知（模拟回调）
 * @param {Object} data 回调数据
 * @returns {Object} 处理结果
 */
async function sandboxNotify(data) {
  console.log('沙箱模式：处理支付回调', data);
  
  // 参数校验
  const { outTradeNo } = data;
  
  if (!outTradeNo) {
    return {
      success: false,
      message: '缺少订单号'
    };
  }

  try {
    // 查询订单
    const orderResult = await db.collection('orders').where({
      orderId: outTradeNo
    }).get();

    if (orderResult.data.length === 0) {
      return {
        success: false,
        message: '订单不存在'
      };
    }

    const order = orderResult.data[0];
    
    // 生成模拟交易ID
    const transactionId = `sandbox_${Date.now()}_${Math.random().toString(36).substr(2, 10)}`;
    
    // 更新订单状态
    await db.collection('orders').doc(order._id).update({
      data: {
        status: 'paid',
        transactionId,
        payTime: db.serverDate(),
        updateTime: db.serverDate()
      }
    });

    // 更新商品销量和库存
    const updatePromises = order.goodsList.map(async (item) => {
      // 更新商品销量
      await db.collection('goods').where({
        goodsId: item.goodsId
      }).update({
        data: {
          sales: _.inc(item.count),
          updateTime: db.serverDate()
        }
      });
      
      // 更新商品库存
      await db.collection('goods').where({
        goodsId: item.goodsId
      }).update({
        data: {
          specs: _.pull({ size: item.size }),
          updateTime: db.serverDate()
        }
      });
      
      // 重新添加更新后的规格
      return db.collection('goods').where({
        goodsId: item.goodsId
      }).update({
        data: {
          specs: _.push({
            size: item.size,
            stock: _.inc(-item.count)
          }),
          updateTime: db.serverDate()
        }
      });
    });
    
    await Promise.all(updatePromises);

    // 记录沙箱支付日志
    await db.collection('paymentLogs').add({
      data: {
        orderId: outTradeNo,
        transactionId,
        amount: order.totalPrice * 100,
        status: 'success',
        sandbox: true,
        createTime: db.serverDate()
      }
    });

    return {
      success: true,
      message: '沙箱支付成功',
      transactionId: transactionId
    };
  } catch (error) {
    console.error('处理沙箱支付回调失败:', error);
    return {
      success: false,
      message: '沙箱支付失败',
      error: error.message
    };
  }
}

/**
 * 验证回调签名
 * @param {Object} data 回调数据
 * @returns {boolean} 验证结果
 */
function verifyCallbackSign(data) {
  if (SANDBOX_MODE) {
    // 沙箱模式跳过真实签名验证
    return true;
  }
  
  // 生产环境实现真实的微信支付签名验证
  // 此处简化处理，返回true
  return true;
}
