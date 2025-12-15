// 支付状态同步机制云函数
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

/**
 * 支付状态同步主函数
 * @param {Object} event 请求参数
 * @param {string} event.action 操作类型
 * @param {Object} event.data 请求数据
 */
exports.main = async (event, context) => {
  const { action, data } = event

  try {
    switch (action) {
      case 'syncSingleOrder':
        return await syncSingleOrder(data)
      case 'syncBatchOrders':
        return await syncBatchOrders(data)
      case 'startMonitoring':
        return await startOrderMonitoring(data)
      case 'stopMonitoring':
        return await stopOrderMonitoring(data)
      case 'checkOrderStatus':
        return await checkOrderStatus(data)
      case 'syncPendingOrders':
        return await syncAllPendingOrders(data)
      case 'handleTimeout':
        return await handleTimeoutOrders(data)
      default:
        throw new Error(`不支持的操作类型: ${action}`)
    }
  } catch (error) {
    console.error('支付状态同步失败:', error)
    
    await logSyncError(action, data, error)
    
    return {
      code: 'ERROR',
      message: error.message,
      data: null
    }
  }
}

/**
 * 同步单个订单状态
 * @param {Object} data 订单数据
 */
async function syncSingleOrder(data) {
  const { orderId, orderNo, paymentMethod } = data

  try {
    if (!orderId && !orderNo) {
      throw new Error('缺少订单标识')
    }

    // 1. 查找订单
    const order = await findOrder(orderId, orderNo)
    if (!order) {
      throw new Error('订单不存在')
    }

    // 2. 检查订单状态
    if (order.status === 'paid' || order.status === 'completed') {
      return {
        code: 'SUCCESS',
        message: '订单已完成支付',
        data: {
          orderId: order._id,
          orderNo: order.orderNo,
          status: order.status
        }
      }
    }

    // 3. 根据支付方式查询状态
    const paymentResult = await queryPaymentStatus(order)
    
    // 4. 根据查询结果更新订单状态
    await updateOrderStatus(order, paymentResult)

    // 5. 记录同步日志
    await logSyncAction('single', {
      orderId: order._id,
      orderNo: order.orderNo,
      paymentMethod: order.paymentMethod,
      oldStatus: order.status,
      newStatus: paymentResult.status,
      result: paymentResult
    })

    return {
      code: 'SUCCESS',
      message: '同步成功',
      data: {
        orderId: order._id,
        orderNo: order.orderNo,
        status: paymentResult.status,
        paymentResult: paymentResult
      }
    }

  } catch (error) {
    console.error('同步单个订单失败:', error)
    throw error
  }
}

/**
 * 批量同步订单状态
 * @param {Object} data 批量数据
 */
async function syncBatchOrders(data) {
  const { orderIds, paymentMethod, batchSize = 10 } = data

  try {
    if (!orderIds || !Array.isArray(orderIds)) {
      throw new Error('订单ID列表无效')
    }

    const results = []
    const errors = []

    // 分批处理，避免并发过高
    for (let i = 0; i < orderIds.length; i += batchSize) {
      const batch = orderIds.slice(i, i + batchSize)
      
      const batchPromises = batch.map(async (orderId) => {
        try {
          const result = await syncSingleOrder({ orderId, paymentMethod })
          return { orderId, success: true, data: result.data }
        } catch (error) {
          return { orderId, success: false, error: error.message }
        }
      })

      const batchResults = await Promise.allSettled(batchPromises)
      
      batchResults.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          results.push(result.value)
        } else {
          errors.push({
            orderId: batch[index],
            error: result.reason.message
          })
        }
      })

      // 添加延迟，避免API限流
      await new Promise(resolve => setTimeout(resolve, 100))
    }

    return {
      code: 'SUCCESS',
      message: '批量同步完成',
      data: {
        totalCount: orderIds.length,
        successCount: results.length,
        errorCount: errors.length,
        results: results,
        errors: errors
      }
    }

  } catch (error) {
    console.error('批量同步订单失败:', error)
    throw error
  }
}

/**
 * 开始订单监控
 * @param {Object} data 监控数据
 */
async function startOrderMonitoring(data) {
  const { orderId, orderNo, paymentMethod, duration = 300000 } = data // 默认5分钟

  try {
    if (!orderId && !orderNo) {
      throw new Error('缺少订单标识')
    }

    // 1. 查找订单
    const order = await findOrder(orderId, orderNo)
    if (!order) {
      throw new Error('订单不存在')
    }

    // 2. 创建监控任务
    const monitoringData = {
      orderId: order._id,
      orderNo: order.orderNo,
      paymentMethod: paymentMethod || order.paymentMethod,
      status: 'active',
      startTime: db.serverDate(),
      endTime: new Date(Date.now() + duration),
      checkCount: 0,
      maxChecks: Math.floor(duration / 3000), // 每3秒检查一次
      interval: 3000
    }

    // 3. 保存监控任务
    await db.collection('paymentMonitoring').add({
      data: monitoringData
    })

    // 4. 启动定时器（在实际部署中可能需要使用消息队列）
    setTimeout(() => {
      executeMonitoring(monitoringData)
    }, 1000)

    // 5. 记录监控日志
    await logSyncAction('monitor_start', monitoringData)

    return {
      code: 'SUCCESS',
      message: '监控已启动',
      data: monitoringData
    }

  } catch (error) {
    console.error('启动订单监控失败:', error)
    throw error
  }
}

/**
 * 停止订单监控
 * @param {Object} data 停止数据
 */
async function stopOrderMonitoring(data) {
  const { orderId, orderNo, reason = '用户手动停止' } = data

  try {
    if (!orderId && !orderNo) {
      throw new Error('缺少订单标识')
    }

    // 1. 查找监控任务
    const monitoringRes = await db.collection('paymentMonitoring')
      .where(_.or([
        { orderId: orderId },
        { orderNo: orderNo }
      ]))
      .get()

    if (monitoringRes.data.length === 0) {
      throw new Error('监控任务不存在')
    }

    const monitoring = monitoringRes.data[0]

    // 2. 更新监控状态
    await db.collection('paymentMonitoring').doc(monitoring._id).update({
      data: {
        status: 'stopped',
        endTime: db.serverDate(),
        stopReason: reason
      }
    })

    // 3. 记录监控日志
    await logSyncAction('monitor_stop', {
      monitoringId: monitoring._id,
      orderId: monitoring.orderId,
      orderNo: monitoring.orderNo,
      reason: reason
    })

    return {
      code: 'SUCCESS',
      message: '监控已停止',
      data: {
        monitoringId: monitoring._id,
        status: 'stopped'
      }
    }

  } catch (error) {
    console.error('停止订单监控失败:', error)
    throw error
  }
}

/**
 * 检查订单状态
 * @param {Object} data 检查数据
 */
async function checkOrderStatus(data) {
  const { orderId, orderNo } = data

  try {
    const order = await findOrder(orderId, orderNo)
    if (!order) {
      throw new Error('订单不存在')
    }

    const paymentResult = await queryPaymentStatus(order)

    return {
      code: 'SUCCESS',
      message: '检查成功',
      data: {
        orderId: order._id,
        orderNo: order.orderNo,
        currentStatus: order.status,
        paymentStatus: paymentResult.status,
        isPaid: paymentResult.status === 'SUCCESS',
        lastUpdated: paymentResult.updateTime
      }
    }

  } catch (error) {
    console.error('检查订单状态失败:', error)
    throw error
  }
}

/**
 * 同步所有待支付订单
 * @param {Object} data 同步参数
 */
async function syncAllPendingOrders(data) {
  const { paymentMethod, limit = 50, timeRange = 24 } = data // 默认同步24小时内的订单

  try {
    // 1. 查询待支付订单
    const startTime = new Date(Date.now() - timeRange * 60 * 60 * 1000)
    
    let query = db.collection('orders')
      .where({
        status: 'pending',
        createTime: _.gte(startTime)
      })
      .orderBy('createTime', 'desc')

    if (paymentMethod) {
      query = query.where({ paymentMethod })
    }

    const ordersRes = await query.limit(limit).get()
    const orders = ordersRes.data

    if (orders.length === 0) {
      return {
        code: 'SUCCESS',
        message: '没有待同步的订单',
        data: {
          totalCount: 0,
          syncCount: 0
        }
      }
    }

    // 2. 批量同步
    const orderIds = orders.map(order => order._id)
    const syncResult = await syncBatchOrders({ orderIds, paymentMethod })

    // 3. 统计结果
    const paidOrders = syncResult.data.results.filter(result => 
      result.data && (result.data.status === 'paid' || result.data.status === 'completed')
    )

    return {
      code: 'SUCCESS',
      message: '同步完成',
      data: {
        totalCount: orders.length,
        syncCount: syncResult.data.successCount,
        paidCount: paidOrders.length,
        failedCount: syncResult.data.errorCount,
        results: syncResult.data.results,
        errors: syncResult.data.errors
      }
    }

  } catch (error) {
    console.error('同步待支付订单失败:', error)
    throw error
  }
}

/**
 * 处理超时订单
 * @param {Object} data 处理参数
 */
async function handleTimeoutOrders(data) {
  const { timeoutMinutes = 30 } = data // 默认30分钟超时

  try {
    // 1. 查找超时订单
    const timeoutTime = new Date(Date.now() - timeoutMinutes * 60 * 1000)
    
    const ordersRes = await db.collection('orders')
      .where({
        status: 'pending',
        createTime: _.lte(timeoutTime)
      })
      .get()

    const orders = ordersRes.data
    const results = []

    // 2. 处理每个超时订单
    for (const order of orders) {
      try {
        // 最后检查一次支付状态
        const paymentResult = await queryPaymentStatus(order)
        
        if (paymentResult.status === 'SUCCESS') {
          // 已支付，更新状态
          await updateOrderStatus(order, paymentResult)
          results.push({
            orderId: order._id,
            orderNo: order.orderNo,
            action: 'paid',
            success: true
          })
        } else {
          // 未支付，关闭订单
          await closeTimeoutOrder(order, timeoutMinutes)
          results.push({
            orderId: order._id,
            orderNo: order.orderNo,
            action: 'closed',
            success: true,
            reason: '超时自动关闭'
          })
        }
      } catch (error) {
        results.push({
          orderId: order._id,
          orderNo: order.orderNo,
          action: 'error',
          success: false,
          error: error.message
        })
      }
    }

    return {
      code: 'SUCCESS',
      message: '超时订单处理完成',
      data: {
        totalCount: orders.length,
        results: results
      }
    }

  } catch (error) {
    console.error('处理超时订单失败:', error)
    throw error
  }
}

/**
 * 执行监控任务
 * @param {Object} monitoringData 监控数据
 */
async function executeMonitoring(monitoringData) {
  const { orderId, orderNo, paymentMethod, interval, maxChecks } = monitoringData

  let checkCount = 0

  const checkStatus = async () => {
    try {
      checkCount++

      // 检查是否超过最大检查次数
      if (checkCount > maxChecks) {
        await stopOrderMonitoring({ orderId, reason: '超过最大检查次数' })
        return
      }

      // 查询订单状态
      const order = await findOrder(orderId, orderNo)
      if (!order || order.status === 'cancelled') {
        await stopOrderMonitoring({ orderId, reason: '订单已取消' })
        return
      }

      // 如果已支付，停止监控
      if (order.status === 'paid' || order.status === 'completed') {
        await stopOrderMonitoring({ orderId, reason: '订单已完成支付' })
        return
      }

      // 查询支付状态
      const paymentResult = await queryPaymentStatus(order)
      
      if (paymentResult.status === 'SUCCESS') {
        await updateOrderStatus(order, paymentResult)
        await stopOrderMonitoring({ orderId, reason: '支付完成' })
        return
      }

      // 更新监控检查次数
      await db.collection('paymentMonitoring')
        .where({ orderId })
        .update({
          data: {
            checkCount: checkCount,
            lastCheckTime: db.serverDate()
          }
        })

      // 继续下次检查
      setTimeout(checkStatus, interval)

    } catch (error) {
      console.error('监控检查失败:', error)
      await stopOrderMonitoring({ orderId, reason: `监控异常: ${error.message}` })
    }
  }

  // 启动检查
  setTimeout(checkStatus, interval)
}

/**
 * 查找订单
 * @param {string} orderId 订单ID
 * @param {string} orderNo 订单号
 */
async function findOrder(orderId, orderNo) {
  try {
    let query = db.collection('orders')
    
    if (orderId) {
      query = query.doc(orderId)
    } else if (orderNo) {
      query = query.where({ orderNo })
    } else {
      return null
    }

    const result = orderId ? await query.get() : await query.get()
    
    return orderId ? result.data : (result.data.length > 0 ? result.data[0] : null)

  } catch (error) {
    console.error('查找订单失败:', error)
    return null
  }
}

/**
 * 查询支付状态
 * @param {Object} order 订单信息
 */
async function queryPaymentStatus(order) {
  try {
    let result

    switch (order.paymentMethod) {
      case 'wechat':
        result = await queryWechatPaymentStatus(order)
        break
      case 'alipay':
        result = await queryAlipayPaymentStatus(order)
        break
      default:
        throw new Error(`不支持的支付方式: ${order.paymentMethod}`)
    }

    return result

  } catch (error) {
    console.error('查询支付状态失败:', error)
    return {
      status: 'UNKNOWN',
      error: error.message,
      updateTime: new Date()
    }
  }
}

/**
 * 查询微信支付状态
 * @param {Object} order 订单信息
 */
async function queryWechatPaymentStatus(order) {
  try {
    const response = await cloud.callFunction({
      name: 'wechatPayment',
      data: {
        action: 'queryOrder',
        data: {
          outTradeNo: order.orderNo
        }
      }
    })

    const result = response.result.data
    const status = getWechatStatusMapping(result.tradeState)

    return {
      status: status,
      tradeNo: result.transactionId,
      updateTime: result.timeEnd ? new Date(result.timeEnd) : new Date()
    }

  } catch (error) {
    console.error('查询微信支付状态失败:', error)
    throw error
  }
}

/**
 * 查询支付宝支付状态
 * @param {Object} order 订单信息
 */
async function queryAlipayPaymentStatus(order) {
  try {
    const response = await cloud.callFunction({
      name: 'alipayPayment',
      data: {
        action: 'queryOrder',
        data: {
          outTradeNo: order.orderNo
        }
      }
    })

    const result = response.result.data
    const status = getAlipayStatusMapping(result.tradeStatus)

    return {
      status: status,
      tradeNo: result.tradeNo,
      updateTime: result.gmtPayment ? new Date(result.gmtPayment) : new Date()
    }

  } catch (error) {
    console.error('查询支付宝支付状态失败:', error)
    throw error
  }
}

/**
 * 更新订单状态
 * @param {Object} order 订单信息
 * @param {Object} paymentResult 支付结果
 */
async function updateOrderStatus(order, paymentResult) {
  try {
    const transaction = await db.startTransaction()

    try {
      const updateTime = db.serverDate()
      let updateData = {
        updateTime: updateTime
      }

      if (paymentResult.status === 'SUCCESS') {
        updateData = {
          ...updateData,
          status: 'paid',
          transactionId: paymentResult.tradeNo,
          paymentTime: paymentResult.updateTime || updateTime
        }
      } else if (paymentResult.status === 'FAILED') {
        updateData = {
          ...updateData,
          status: 'failed',
          paymentError: paymentResult.error
        }
      }

      await transaction.collection('orders').doc(order._id).update({
        data: updateData
      })

      // 记录状态变更日志
      await transaction.collection('orderStatusLogs').add({
        data: {
          orderId: order._id,
          orderNo: order.orderNo,
          userId: order.userId,
          oldStatus: order.status,
          newStatus: updateData.status,
          changeType: 'sync',
          paymentData: paymentResult,
          createTime: updateTime
        }
      })

      await transaction.commit()

    } catch (error) {
      await transaction.rollback()
      throw error
    }

  } catch (error) {
    console.error('更新订单状态失败:', error)
    throw error
  }
}

/**
 * 关闭超时订单
 * @param {Object} order 订单信息
 * @param {number} timeoutMinutes 超时分钟数
 */
async function closeTimeoutOrder(order, timeoutMinutes) {
  try {
    // 1. 关闭支付订单
    if (order.paymentMethod === 'wechat') {
      await cloud.callFunction({
        name: 'wechatPayment',
        data: {
          action: 'closeOrder',
          data: {
            outTradeNo: order.orderNo
          }
        }
      })
    } else if (order.paymentMethod === 'alipay') {
      await cloud.callFunction({
        name: 'alipayPayment',
        data: {
          action: 'closeOrder',
          data: {
            outTradeNo: order.orderNo
          }
        }
      })
    }

    // 2. 更新订单状态
    await db.collection('orders').doc(order._id).update({
      data: {
        status: 'cancelled',
        cancelReason: `订单超时自动关闭（${timeoutMinutes}分钟未支付）`,
        cancelTime: db.serverDate(),
        updateTime: db.serverDate()
      }
    })

    // 3. 恢复库存
    await restoreStock(order)

  } catch (error) {
    console.error('关闭超时订单失败:', error)
    throw error
  }
}

/**
 * 恢复库存
 * @param {Object} order 订单信息
 */
async function restoreStock(order) {
  try {
    for (const product of order.products) {
      const productRes = await db.collection('products').doc(product.productId).get()
      const productData = productRes.data

      if (productData) {
        await db.collection('products').doc(product.productId).update({
          data: {
            stock: _.inc(product.quantity),
            sales: _.inc(-product.quantity),
            updateTime: db.serverDate()
          }
        })
      }
    }
  } catch (error) {
    console.error('恢复库存失败:', error)
  }
}

/**
 * 获取微信状态映射
 * @param {string} tradeState 交易状态
 */
function getWechatStatusMapping(tradeState) {
  const statusMap = {
    'SUCCESS': 'SUCCESS',
    'REFUND': 'REFUND',
    'NOTPAY': 'PENDING',
    'CLOSED': 'CLOSED',
    'REVOKED': 'CLOSED',
    'USERPAYING': 'PENDING',
    'PAYERROR': 'FAILED'
  }

  return statusMap[tradeState] || 'UNKNOWN'
}

/**
 * 获取支付宝状态映射
 * @param {string} tradeStatus 交易状态
 */
function getAlipayStatusMapping(tradeStatus) {
  const statusMap = {
    'WAIT_BUYER_PAY': 'PENDING',
    'TRADE_CLOSED': 'CLOSED',
    'TRADE_SUCCESS': 'SUCCESS',
    'TRADE_FINISHED': 'SUCCESS',
    'TRADE_PENDING': 'PENDING'
  }

  return statusMap[tradeStatus] || 'UNKNOWN'
}

/**
 * 记录同步操作日志
 * @param {string} action 操作类型
 * @param {Object} data 操作数据
 */
async function logSyncAction(action, data) {
  try {
    await db.collection('paymentSyncLogs').add({
      data: {
        action: action,
        data: data,
        createTime: db.serverDate()
      }
    })
  } catch (error) {
    console.error('记录同步操作日志失败:', error)
  }
}

/**
 * 记录同步错误
 * @param {string} action 操作类型
 * @param {Object} data 请求数据
 * @param {Object} error 错误信息
 */
async function logSyncError(action, data, error) {
  try {
    await db.collection('paymentSyncErrors').add({
      data: {
        action: action,
        requestData: data,
        errorMessage: error.message,
        errorStack: error.stack,
        createTime: db.serverDate()
      }
    })
  } catch (logError) {
    console.error('记录同步错误失败:', logError)
  }
}