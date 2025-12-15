// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

/**
 * 更新订单状态
 * @param {event} 请求参数
 * @param {string} event.orderId 订单ID
 * @param {string} event.status 新状态
 * @param {string} event.trackingNumber 物流单号（发货时需要）
 * @param {string} event.trackingCompany 物流公司（发货时需要）
 * @param {string} event.cancelReason 取消原因（取消时需要）
 */
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const {
    orderId,
    status,
    trackingNumber,
    trackingCompany,
    cancelReason
  } = event

  try {
    // 1. 验证参数
    if (!orderId || !status) {
      return {
        code: 400,
        message: '参数不完整'
      }
    }

    // 2. 查询订单信息
    const orderRes = await db.collection('orders').doc(orderId).get()
    
    if (!orderRes.data) {
      return {
        code: 404,
        message: '订单不存在'
      }
    }

    const order = orderRes.data
    const updateTime = db.serverDate()
    let updateData = {
      status: status,
      updateTime: updateTime
    }

    // 3. 根据状态添加相应字段
    switch (status) {
      case 'shipped':
        if (!trackingNumber || !trackingCompany) {
          return {
            code: 400,
            message: '发货时需要物流信息'
          }
        }
        updateData.shippingTime = updateTime
        updateData.trackingNumber = trackingNumber
        updateData.trackingCompany = trackingCompany
        
        // 发送发货通知
        await sendShippingNotification(order, trackingNumber, trackingCompany)
        break

      case 'completed':
        updateData.completedTime = updateTime
        
        // 发送完成通知
        await sendCompletedNotification(order)
        break

      case 'cancelled':
        if (!cancelReason) {
          return {
            code: 400,
            message: '取消时需要取消原因'
          }
        }
        updateData.cancelTime = updateTime
        updateData.cancelReason = cancelReason
        
        // 退款库存
        await restoreStock(order)
        
        // 发送取消通知
        await sendCancelNotification(order, cancelReason)
        break

      default:
        return {
          code: 400,
          message: '无效的订单状态'
        }
    }

    // 4. 更新订单状态
    await db.collection('orders').doc(orderId).update({
      data: updateData
    })

    // 5. 记录状态变更日志
    await db.collection('orderStatusLogs').add({
      data: {
        orderId: orderId,
        orderNo: order.orderNo,
        userId: order.userId,
        oldStatus: order.status,
        newStatus: status,
        operatorId: wxContext.OPENID,
        operatorName: '商家',
        reason: cancelReason || '',
        trackingNumber: trackingNumber || '',
        trackingCompany: trackingCompany || '',
        createTime: updateTime
      }
    })

    return {
      code: 200,
      message: '订单状态更新成功',
      data: {
        orderId: orderId,
        status: status
      }
    }

  } catch (error) {
    console.error('更新订单状态失败：', error)
    return {
      code: 500,
      message: '订单状态更新失败'
    }
  }
}

/**
 * 恢复库存
 * @param {Object} order 订单信息
 */
async function restoreStock(order) {
  try {
    for (let product of order.products) {
      const productRes = await db.collection('products').doc(product.productId).get()
      const productData = productRes.data
      
      if (productData) {
        await db.collection('products').doc(product.productId).update({
          data: {
            stock: productData.stock + product.quantity,
            sales: productData.sales - product.quantity,
            updateTime: db.serverDate()
          }
        })
      }
    }
  } catch (error) {
    console.error('恢复库存失败：', error)
  }
}

/**
 * 发送发货通知
 * @param {Object} order 订单信息
 * @param {string} trackingNumber 物流单号
 * @param {string} trackingCompany 物流公司
 */
async function sendShippingNotification(order, trackingNumber, trackingCompany) {
  try {
    const userRes = await db.collection('users').doc(order.userId).get()
    const user = userRes.data

    if (user && user.openId) {
      await cloud.openapi.subscribeMessage.send({
        touser: user.openId,
        templateId: 'your-shipping-template-id', // 替换为发货通知模板ID
        page: `pages/orders/orderDetail?id=${order._id}`,
        data: {
          thing1: {
            value: '您的订单已发货'
          },
          character_string2: {
            value: order.orderNo
          },
          thing3: {
            value: trackingCompany
          },
          character_string4: {
            value: trackingNumber
          }
        }
      })
    }
  } catch (error) {
    console.error('发送发货通知失败：', error)
  }
}

/**
 * 发送完成通知
 * @param {Object} order 订单信息
 */
async function sendCompletedNotification(order) {
  try {
    const userRes = await db.collection('users').doc(order.userId).get()
    const user = userRes.data

    if (user && user.openId) {
      await cloud.openapi.subscribeMessage.send({
        touser: user.openId,
        templateId: 'your-completed-template-id', // 替换为完成通知模板ID
        page: `pages/orders/orderDetail?id=${order._id}`,
        data: {
          thing1: {
            value: '订单已完成'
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
  } catch (error) {
    console.error('发送完成通知失败：', error)
  }
}

/**
 * 发送取消通知
 * @param {Object} order 订单信息
 * @param {string} cancelReason 取消原因
 */
async function sendCancelNotification(order, cancelReason) {
  try {
    const userRes = await db.collection('users').doc(order.userId).get()
    const user = userRes.data

    if (user && user.openId) {
      await cloud.openapi.subscribeMessage.send({
        touser: user.openId,
        templateId: 'your-cancel-template-id', // 替换为取消通知模板ID
        page: `pages/orders/orderDetail?id=${order._id}`,
        data: {
          thing1: {
            value: '订单已取消'
          },
          character_string2: {
            value: order.orderNo
          },
          thing3: {
            value: cancelReason
          },
          time4: {
            value: formatDate(new Date())
          }
        }
      })
    }
  } catch (error) {
    console.error('发送取消通知失败：', error)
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