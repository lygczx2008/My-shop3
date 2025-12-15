const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

/**
 * 支付错误处理云函数
 * 用于统一处理支付过程中的各种异常情况
 */
exports.main = async (event, context) => {
  const { action, data } = event
  
  try {
    switch (action) {
      case 'logError':
        return await logPaymentError(data)
      case 'retryPayment':
        return await retryPayment(data)
      case 'getErrorDetails':
        return await getErrorDetails(data)
      case 'markSuspicious':
        return await markSuspiciousOrder(data)
      default:
        return {
          code: 400,
          message: '未知操作类型'
        }
    }
  } catch (error) {
    console.error('支付错误处理失败：', error)
    
    // 记录处理错误本身
    await db.collection('systemErrors').add({
      data: {
        type: 'paymentErrorHandler',
        error: error.message,
        stack: error.stack,
        createTime: db.serverDate()
      }
    })
    
    return {
      code: 500,
      message: '支付错误处理异常'
    }
  }
}

/**
 * 记录支付错误
 */
async function logPaymentError(errorData) {
  const { orderId, errorType, errorMessage, paymentData } = errorData
  
  const errorLog = {
    orderId: orderId,
    errorType: errorType || 'unknown',
    errorMessage: errorMessage,
    paymentData: paymentData || {},
    createTime: db.serverDate(),
    status: 'unresolved'
  }
  
  await db.collection('paymentErrors').add({
    data: errorLog
  })
  
  // 发送错误通知（可选）
  await sendErrorNotification(errorLog)
  
  return {
    code: 200,
    message: '错误记录成功',
    data: errorLog
  }
}

/**
 * 重试支付
 */
async function retryPayment(retryData) {
  const { orderId, retryCount = 0 } = retryData
  
  // 检查重试次数限制
  if (retryCount >= 3) {
    return {
      code: 400,
      message: '超过最大重试次数'
    }
  }
  
  // 获取订单信息
  const orderRes = await db.collection('orders').doc(orderId).get()
  if (!orderRes.data) {
    return {
      code: 404,
      message: '订单不存在'
    }
  }
  
  const order = orderRes.data
  
  // 检查订单状态
  if (order.status !== 'pending') {
    return {
      code: 400,
      message: '订单状态异常'
    }
  }
  
  // 调用云支付函数重新生成支付参数
  try {
    const paymentResult = await cloud.callFunction({
      name: 'createOrder',
      data: {
        orderId: orderId,
        retry: true,
        retryCount: retryCount + 1
      }
    })
    
    return {
      code: 200,
      message: '重试成功',
      data: paymentResult.result
    }
  } catch (error) {
    // 记录重试失败
    await logPaymentError({
      orderId: orderId,
      errorType: 'retry_failed',
      errorMessage: `重试支付失败: ${error.message}`,
      paymentData: { retryCount: retryCount + 1 }
    })
    
    return {
      code: 500,
      message: '重试支付失败'
    }
  }
}

/**
 * 获取错误详情
 */
async function getErrorDetails(queryData) {
  const { orderId, errorId } = queryData
  
  let query = db.collection('paymentErrors')
  
  if (errorId) {
    query = query.doc(errorId)
  } else if (orderId) {
    query = query.where({
      orderId: orderId
    }).orderBy('createTime', 'desc').limit(10)
  } else {
    return {
      code: 400,
      message: '缺少查询参数'
    }
  }
  
  const result = await query.get()
  
  return {
    code: 200,
    message: '查询成功',
    data: result.data
  }
}

/**
 * 标记可疑订单
 */
async function markSuspiciousOrder(suspiciousData) {
  const { orderId, reason, evidence } = suspiciousData
  
  // 更新订单状态
  await db.collection('orders').doc(orderId).update({
    data: {
      status: 'suspicious',
      suspiciousReason: reason,
      suspiciousEvidence: evidence || {},
      updateTime: db.serverDate()
    }
  })
  
  // 记录可疑订单
  await db.collection('suspiciousOrders').add({
    data: {
      orderId: orderId,
      reason: reason,
      evidence: evidence || {},
      createTime: db.serverDate()
    }
  })
  
  // 发送管理员通知
  await sendSuspiciousAlert(orderId, reason)
  
  return {
    code: 200,
    message: '订单已标记为可疑'
  }
}

/**
 * 发送错误通知
 */
async function sendErrorNotification(errorLog) {
  try {
    // 这里可以实现邮件、短信、微信模板消息等通知方式
    // 示例：发送到管理员
    await db.collection('adminNotifications').add({
      data: {
        type: 'payment_error',
        title: '支付错误通知',
        content: `订单 ${errorLog.orderId} 支付失败：${errorLog.errorMessage}`,
        priority: 'high',
        createTime: db.serverDate(),
        read: false
      }
    })
  } catch (error) {
    console.error('发送错误通知失败：', error)
  }
}

/**
 * 发送可疑订单警报
 */
async function sendSuspiciousAlert(orderId, reason) {
  try {
    await db.collection('adminNotifications').add({
      data: {
        type: 'suspicious_order',
        title: '可疑订单警报',
        content: `订单 ${orderId} 被标记为可疑：${reason}`,
        priority: 'urgent',
        createTime: db.serverDate(),
        read: false
      }
    })
  } catch (error) {
    console.error('发送可疑订单警报失败：', error)
  }
}