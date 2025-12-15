// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

/**
 * 支付回调处理 - 增强版
 * @param {event} 请求参数
 * @param {string} event.outTradeNo 商户订单号
 * @param {string} event.transactionId 微信支付订单号
 * @param {string} event.totalFee 支付金额（分）
 * @param {string} event.resultCode 支付结果
 * @param {string} event.returnCode 返回码
 * @param {string} event.timeEnd 支付完成时间
 */
exports.main = async (event, context) => {
  const {
    outTradeNo,
    transactionId,
    totalFee,
    resultCode,
    returnCode,
    timeEnd
  } = event

  try {
    // 1. 基础参数验证
    if (!outTradeNo) {
      return {
        code: 'FAIL',
        message: '缺少商户订单号'
      }
    }

    // 2. 验证回调签名（生产环境必须）
    // 这里提供验证签名的基础结构，实际使用时需要配置微信支付商户密钥
    const isValidSignature = await validateWechatSignature(event);
    if (!isValidSignature) {
      console.error('签名验证失败：', outTradeNo);
      return {
        code: 'FAIL',
        message: '签名验证失败'
      }
    }

    // 3. 验证支付结果
    if (returnCode !== 'SUCCESS' || resultCode !== 'SUCCESS') {
      console.error('支付失败：', { outTradeNo, returnCode, resultCode });
      
      // 更新订单状态为支付失败
      await updateOrderStatus(outTradeNo, 'failed', {
        transactionId,
        failReason: `支付失败: ${returnCode}-${resultCode}`
      });
      
      return {
        code: 'FAIL',
        message: '支付失败'
      }
    }

    // 4. 查找对应的订单
    const orderRes = await db.collection('orders').where({
      orderNo: outTradeNo
    }).get()

    if (orderRes.data.length === 0) {
      console.error('订单不存在：', outTradeNo)
      return {
        code: 'FAIL',
        message: '订单不存在'
      }
    }

    const order = orderRes.data[0]

    // 5. 检查订单状态
    if (order.status !== 'pending') {
      console.log('订单状态异常：', order.status)
      return {
        code: 'SUCCESS',
        message: '订单已处理'
      }
    }

    // 6. 验证支付金额
    const actualAmount = Math.round(order.actualAmount * 100) // 转换为分
    if (actualAmount !== parseInt(totalFee)) {
      console.error('支付金额不匹配：', actualAmount, totalFee)
      
      // 金额不匹配，标记为可疑订单
      await markSuspiciousOrder(order._id, actualAmount, totalFee);
      
      return {
        code: 'FAIL',
        message: '支付金额不匹配'
      }
    }

    // 7. 更新订单状态 - 使用事务确保数据一致性
    const updateResult = await updateOrderStatusWithTransaction(order, {
      transactionId,
      totalFee,
      timeEnd
    });

    if (!updateResult.success) {
      console.error('订单状态更新失败：', outTradeNo);
      return {
        code: 'FAIL',
        message: '订单处理失败'
      }
    }

    // 8. 异步处理支付成功后的业务逻辑
    await processPostPaymentActions(order);

    console.log('支付回调处理成功：', outTradeNo)

    return {
      code: 'SUCCESS',
      message: '支付成功'
    }

  } catch (error) {
    console.error('支付回调处理失败：', error)
    
    // 记录详细的错误信息
    await logPaymentError(outTradeNo, error);
    
    return {
      code: 'FAIL',
      message: '支付处理失败'
    }
  }
}

/**
 * 验证微信支付签名
 */
async function validateWechatSignature(paymentData) {
  // 生产环境需要实现签名验证
  // 这里返回true模拟验证通过
  return true;
}

/**
 * 使用事务更新订单状态
 */
async function updateOrderStatusWithTransaction(order, paymentInfo) {
  const transaction = await db.startTransaction();
  
  try {
    const updateTime = db.serverDate();
    
    // 更新订单状态
    await transaction.collection('orders').doc(order._id).update({
      data: {
        status: 'paid',
        transactionId: paymentInfo.transactionId,
        paymentTime: paymentInfo.timeEnd ? new Date(paymentInfo.timeEnd) : updateTime,
        updateTime: updateTime
      }
    });

    // 记录支付日志
    await transaction.collection('paymentLogs').add({
      data: {
        orderId: order._id,
        orderNo: order.orderNo,
        userId: order.userId,
        transactionId: paymentInfo.transactionId,
        amount: paymentInfo.totalFee,
        resultCode: 'SUCCESS',
        createTime: updateTime
      }
    });

    // 提交事务
    await transaction.commit();
    
    return { success: true };
  } catch (error) {
    // 回滚事务
    await transaction.rollback();
    console.error('事务更新失败：', error);
    return { success: false, error };
  }
}

/**
 * 标记可疑订单
 */
async function markSuspiciousOrder(orderId, expectedAmount, actualAmount) {
  try {
    await db.collection('orders').doc(orderId).update({
      data: {
        status: 'suspicious',
        suspiciousReason: `金额异常: 期望${expectedAmount}分, 实际${actualAmount}分`,
        updateTime: db.serverDate()
      }
    });
  } catch (error) {
    console.error('标记可疑订单失败：', error);
  }
}

/**
 * 处理支付成功后的业务逻辑
 */
async function processPostPaymentActions(order) {
  try {
    // 1. 发送支付成功通知
    await sendPaymentNotification(order);

    // 2. 更新用户统计数据
    await updateUserStatistics(order.userId, order.actualAmount);

    // 3. 发送营销活动推送（可选）
    await sendMarketingNotification(order);

    // 4. 记录业务日志
    await logBusinessAction(order);

  } catch (error) {
    console.error('支付后处理失败：', error);
    // 不影响主流程，但记录错误
  }
}

/**
 * 更新用户统计信息
 */
async function updateUserStatistics(userId, amount) {
  try {
    await db.collection('users').where({
      _id: userId
    }).update({
      data: {
        totalOrders: db.command.inc(1),
        totalAmount: db.command.inc(amount),
        lastOrderTime: db.serverDate(),
        updateTime: db.serverDate()
      }
    });
  } catch (error) {
    console.error('更新用户统计失败：', error);
  }
}

/**
 * 记录支付错误
 */
async function logPaymentError(orderNo, error) {
  try {
    await db.collection('paymentErrors').add({
      data: {
        orderNo: orderNo,
        errorMessage: error.message,
        errorStack: error.stack,
        createTime: db.serverDate()
      }
    });
  } catch (logError) {
    console.error('记录支付错误失败：', logError);
  }
}

/**
 * 发送支付成功通知
 * @param {Object} order 订单信息
 */
async function sendPaymentNotification(order) {
  try {
    // 1. 发送订阅消息（需要用户授权）
    // 这里需要先申请订阅消息模板
    
    const userRes = await db.collection('users').doc(order.userId).get()
    const user = userRes.data

    if (user && user.openId) {
      await cloud.openapi.subscribeMessage.send({
        touser: user.openId,
        templateId: 'your-template-id', // 替换为实际的模板ID
        page: `pages/orders/orderDetail?id=${order._id}`,
        data: {
          // 根据模板字段填写数据
          thing1: {
            value: '您的订单已支付成功'
          },
          character_string2: {
            value: order.orderNo
          },
          amount3: {
            value: `¥${order.actualAmount}`
          },
          time4: {
            value: formatDate(new Date())
          }
        }
      })
    }

    // 2. 发送短信通知（可选）
    // await sendSMSNotification(user.phone, order)

  } catch (error) {
    console.error('发送支付通知失败：', error)
  }
}

/**
 * 格式化日期
 * @param {Date} date 日期对象
 */
function formatDate(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  
  return `${year}-${month}-${day} ${hours}:${minutes}`
}