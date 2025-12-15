// 统一支付回调处理云函数
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

/**
 * 统一支付回调处理
 * 支持微信支付、支付宝支付等多种支付方式的回调处理
 */
exports.main = async (event, context) => {
  const { paymentType, ...paymentData } = event

  try {
    // 1. 验证支付类型
    if (!paymentType || !['wechat', 'alipay'].includes(paymentType)) {
      return {
        code: 'FAIL',
        message: '不支持的支付类型'
      }
    }

    // 2. 根据支付类型处理回调
    let result
    switch (paymentType) {
      case 'wechat':
        result = await handleWechatCallback(paymentData)
        break
      case 'alipay':
        result = await handleAlipayCallback(paymentData)
        break
      default:
        throw new Error(`未实现的支付类型: ${paymentType}`)
    }

    // 3. 记录回调日志
    await logCallback(paymentType, paymentData, result)

    return result

  } catch (error) {
    console.error('支付回调处理失败:', error)
    
    // 记录错误
    await logCallbackError(paymentType, paymentData, error)
    
    return {
      code: 'FAIL',
      message: '回调处理失败'
    }
  }
}

/**
 * 处理微信支付回调
 */
async function handleWechatCallback(data) {
  const {
    outTradeNo,      // 商户订单号
    transactionId,   // 微信支付订单号
    totalFee,       // 支付金额（分）
    resultCode,     // 业务结果
    returnCode,     // 返回状态码
    timeEnd,        // 支付完成时间
    openid,         // 用户openid
    appId           // 小程序ID
  } = data

  try {
    // 1. 验证签名
    if (!await validateWechatSignature(data)) {
      throw new Error('微信支付签名验证失败')
    }

    // 2. 验证支付结果
    if (returnCode !== 'SUCCESS' || resultCode !== 'SUCCESS') {
      return await handlePaymentFailed(outTradeNo, {
        paymentType: 'wechat',
        transactionId,
        errorCode: `${returnCode}_${resultCode}`,
        errorMessage: getWechatErrorMessage(returnCode, resultCode)
      })
    }

    // 3. 查找订单
    const order = await findOrder(outTradeNo)
    if (!order) {
      throw new Error(`订单不存在: ${outTradeNo}`)
    }

    // 4. 验证订单状态
    if (order.status !== 'pending') {
      return {
        code: 'SUCCESS',
        message: '订单已处理'
      }
    }

    // 5. 验证支付金额
    const expectedAmount = Math.round(order.actualAmount * 100)
    if (expectedAmount !== parseInt(totalFee)) {
      return await handleAmountMismatch(order, expectedAmount, parseInt(totalFee), {
        paymentType: 'wechat',
        transactionId,
        actualAmount: totalFee
      })
    }

    // 6. 更新订单状态
    await updateOrderPaymentSuccess(order, {
      paymentType: 'wechat',
      transactionId,
      paymentTime: timeEnd ? new Date(timeEnd) : new Date(),
      paymentData: data
    })

    return {
      code: 'SUCCESS',
      message: '支付成功'
    }

  } catch (error) {
    console.error('微信支付回调处理失败:', error)
    throw error
  }
}

/**
 * 处理支付宝支付回调
 */
async function handleAlipayCallback(data) {
  const {
    out_trade_no,    // 商户订单号
    trade_no,        // 支付宝交易号
    total_amount,    // 支付金额
    trade_status,    // 交易状态
    gmt_payment,     // 支付时间
    buyer_id,        // 买家支付宝用户ID
    app_id          // 应用ID
  } = data

  try {
    // 1. 验证签名
    if (!await validateAlipaySignature(data)) {
      throw new Error('支付宝支付签名验证失败')
    }

    // 2. 验证应用ID
    const expectedAppId = '2021001172654234' // 替换为实际应用ID
    if (app_id !== expectedAppId) {
      throw new Error('支付宝应用ID不匹配')
    }

    // 3. 验证交易状态
    if (trade_status !== 'TRADE_SUCCESS' && trade_status !== 'TRADE_FINISHED') {
      return await handlePaymentFailed(out_trade_no, {
        paymentType: 'alipay',
        transactionId: trade_no,
        errorCode: trade_status,
        errorMessage: getAlipayErrorMessage(trade_status)
      })
    }

    // 4. 查找订单
    const order = await findOrder(out_trade_no)
    if (!order) {
      throw new Error(`订单不存在: ${out_trade_no}`)
    }

    // 5. 验证订单状态
    if (order.status !== 'pending') {
      return {
        code: 'SUCCESS',
        message: '订单已处理'
      }
    }

    // 6. 验证支付金额
    const expectedAmount = parseFloat(order.actualAmount)
    const actualAmount = parseFloat(total_amount)
    if (Math.abs(expectedAmount - actualAmount) > 0.01) {
      return await handleAmountMismatch(order, expectedAmount, actualAmount, {
        paymentType: 'alipay',
        transactionId: trade_no,
        actualAmount: total_amount
      })
    }

    // 7. 更新订单状态
    await updateOrderPaymentSuccess(order, {
      paymentType: 'alipay',
      transactionId: trade_no,
      paymentTime: gmt_payment ? new Date(gmt_payment) : new Date(),
      paymentData: data,
      buyerId: buyer_id
    })

    return {
      code: 'SUCCESS',
      message: '支付成功'
    }

  } catch (error) {
    console.error('支付宝支付回调处理失败:', error)
    throw error
  }
}

/**
 * 查找订单
 */
async function findOrder(orderNo) {
  try {
    const orderRes = await db.collection('orders')
      .where({
        orderNo: orderNo
      })
      .get()

    return orderRes.data.length > 0 ? orderRes.data[0] : null

  } catch (error) {
    console.error('查找订单失败:', error)
    return null
  }
}

/**
 * 更新订单支付成功状态
 */
async function updateOrderPaymentSuccess(order, paymentInfo) {
  const transaction = await db.startTransaction()
  
  try {
    const updateTime = db.serverDate()
    
    // 1. 更新订单状态
    await transaction.collection('orders').doc(order._id).update({
      data: {
        status: 'paid',
        paymentMethod: paymentInfo.paymentType,
        transactionId: paymentInfo.transactionId,
        paymentTime: paymentInfo.paymentTime,
        paymentData: paymentInfo.paymentData,
        updateTime: updateTime
      }
    })

    // 2. 记录支付日志
    await transaction.collection('paymentLogs').add({
      data: {
        orderId: order._id,
        orderNo: order.orderNo,
        userId: order.userId,
        paymentType: paymentInfo.paymentType,
        transactionId: paymentInfo.transactionId,
        amount: order.actualAmount,
        status: 'success',
        createTime: updateTime
      }
    })

    // 3. 提交事务
    await transaction.commit()

    // 4. 异步处理支付成功后的业务逻辑
    setTimeout(() => {
      processPostPaymentActions(order, paymentInfo)
    }, 0)

    return true

  } catch (error) {
    await transaction.rollback()
    console.error('更新订单状态失败:', error)
    throw error
  }
}

/**
 * 处理支付失败
 */
async function handlePaymentFailed(orderNo, errorInfo) {
  try {
    const order = await findOrder(orderNo)
    if (!order) {
      return {
        code: 'FAIL',
        message: '订单不存在'
      }
    }

    await db.collection('orders').where({ orderNo }).update({
      data: {
        status: 'failed',
        paymentError: errorInfo,
        updateTime: db.serverDate()
      }
    })

    // 记录支付失败日志
    await db.collection('paymentLogs').add({
      data: {
        orderId: order._id,
        orderNo: orderNo,
        userId: order.userId,
        paymentType: errorInfo.paymentType,
        transactionId: errorInfo.transactionId,
        status: 'failed',
        errorCode: errorInfo.errorCode,
        errorMessage: errorInfo.errorMessage,
        createTime: db.serverDate()
      }
    })

    return {
      code: 'FAIL',
      message: errorInfo.errorMessage || '支付失败'
    }

  } catch (error) {
    console.error('处理支付失败异常:', error)
    return {
      code: 'FAIL',
      message: '支付失败处理异常'
    }
  }
}

/**
 * 处理金额不匹配
 */
async function handleAmountMismatch(order, expectedAmount, actualAmount, paymentInfo) {
  try {
    // 1. 标记订单为可疑状态
    await db.collection('orders').doc(order._id).update({
      data: {
        status: 'suspicious',
        suspiciousReason: `金额不匹配: 期望${expectedAmount}, 实际${actualAmount}`,
        suspiciousData: {
          expectedAmount,
          actualAmount,
          paymentInfo
        },
        updateTime: db.serverDate()
      }
    })

    // 2. 记录可疑订单
    await db.collection('suspiciousOrders').add({
      data: {
        orderId: order._id,
        orderNo: order.orderNo,
        userId: order.userId,
        reason: 'amount_mismatch',
        expectedAmount,
        actualAmount,
        paymentInfo,
        createTime: db.serverDate()
      }
    })

    // 3. 发送警报通知
    await sendSuspiciousAlert(order._id, `支付金额不匹配: 期望${expectedAmount}, 实际${actualAmount}`)

    return {
      code: 'FAIL',
      message: '支付金额不匹配'
    }

  } catch (error) {
    console.error('处理金额不匹配失败:', error)
    return {
      code: 'FAIL',
      message: '金额验证失败'
    }
  }
}

/**
 * 处理支付成功后的业务逻辑
 */
async function processPostPaymentActions(order, paymentInfo) {
  try {
    // 1. 更新用户统计
    await updateUserStatistics(order.userId, order.actualAmount)

    // 2. 发送支付成功通知
    await sendPaymentSuccessNotification(order, paymentInfo)

    // 3. 处理库存和销量（已在创建订单时处理）
    // 4. 处理优惠券、积分等（如果有的话）
    // 5. 触发营销活动
    await triggerMarketingActions(order, paymentInfo)

  } catch (error) {
    console.error('支付后处理失败:', error)
  }
}

/**
 * 验证微信支付签名
 * 生产环境需要实现真实的签名验证
 */
async function validateWechatSignature(data) {
  // TODO: 实现微信支付签名验证
  // 1. 获取微信支付配置
  // 2. 构建签名字符串
  // 3. 计算签名
  // 4. 对比签名
  return true // 模拟验证通过
}

/**
 * 验证支付宝支付签名
 * 生产环境需要实现真实的签名验证
 */
async function validateAlipaySignature(data) {
  // TODO: 实现支付宝签名验证
  // 1. 获取支付宝公钥
  // 2. 验证签名
  return true // 模拟验证通过
}

/**
 * 更新用户统计信息
 */
async function updateUserStatistics(userId, amount) {
  try {
    await db.collection('users').where({ _id: userId }).update({
      data: {
        totalOrders: _.inc(1),
        totalAmount: _.inc(amount),
        lastOrderTime: db.serverDate(),
        updateTime: db.serverDate()
      }
    })
  } catch (error) {
    console.error('更新用户统计失败:', error)
  }
}

/**
 * 发送支付成功通知
 */
async function sendPaymentSuccessNotification(order, paymentInfo) {
  try {
    const userRes = await db.collection('users').doc(order.userId).get()
    const user = userRes.data

    if (user && user.openId) {
      // 发送订阅消息
      await cloud.openapi.subscribeMessage.send({
        touser: user.openId,
        templateId: 'your-payment-success-template', // 替换为实际模板ID
        page: `pages/orders/orderDetail?id=${order._id}`,
        data: {
          thing1: { value: '支付成功' },
          character_string2: { value: order.orderNo },
          amount3: { value: `¥${order.actualAmount}` },
          time4: { value: formatDate(new Date()) }
        }
      })
    }
  } catch (error) {
    console.error('发送支付成功通知失败:', error)
  }
}

/**
 * 触发营销活动
 */
async function triggerMarketingActions(order, paymentInfo) {
  try {
    // 1. 检查是否符合优惠条件
    // 2. 发放优惠券
    // 3. 更新会员等级
    // 4. 记录营销数据
    await db.collection('marketingLogs').add({
      data: {
        orderId: order._id,
        userId: order.userId,
        action: 'payment_success',
        data: {
          amount: order.actualAmount,
          paymentType: paymentInfo.paymentType
        },
        createTime: db.serverDate()
      }
    })
  } catch (error) {
    console.error('触发营销活动失败:', error)
  }
}

/**
 * 发送可疑订单警报
 */
async function sendSuspiciousAlert(orderId, reason) {
  try {
    await db.collection('adminAlerts').add({
      data: {
        type: 'suspicious_order',
        orderId: orderId,
        reason: reason,
        priority: 'high',
        createTime: db.serverDate(),
        read: false
      }
    })
  } catch (error) {
    console.error('发送可疑订单警报失败:', error)
  }
}

/**
 * 记录回调日志
 */
async function logCallback(paymentType, data, result) {
  try {
    await db.collection('callbackLogs').add({
      data: {
        paymentType: paymentType,
        requestData: data,
        result: result,
        createTime: db.serverDate()
      }
    })
  } catch (error) {
    console.error('记录回调日志失败:', error)
  }
}

/**
 * 记录回调错误
 */
async function logCallbackError(paymentType, data, error) {
  try {
    await db.collection('callbackErrors').add({
      data: {
        paymentType: paymentType,
        requestData: data,
        errorMessage: error.message,
        errorStack: error.stack,
        createTime: db.serverDate()
      }
    })
  } catch (logError) {
    console.error('记录回调错误失败:', logError)
  }
}

/**
 * 获取微信支付错误信息
 */
function getWechatErrorMessage(returnCode, resultCode) {
  const errorMap = {
    'FAIL_SUCCESS': '支付失败',
    'FAIL_FAIL': '支付失败',
    'SUCCESS_FAIL': '支付处理失败'
  }
  
  return errorMap[`${returnCode}_${resultCode}`] || '支付状态异常'
}

/**
 * 获取支付宝错误信息
 */
function getAlipayErrorMessage(tradeStatus) {
  const errorMap = {
    'WAIT_BUYER_PAY': '等待买家付款',
    'TRADE_CLOSED': '交易关闭',
    'TRADE_PENDING': '交易处理中'
  }
  
  return errorMap[tradeStatus] || '交易状态异常'
}

/**
 * 格式化日期
 */
function formatDate(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  
  return `${year}-${month}-${day} ${hours}:${minutes}`
}