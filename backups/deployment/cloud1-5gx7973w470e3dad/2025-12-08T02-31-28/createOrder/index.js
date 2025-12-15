// 云函数入口文件
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

/**
 * 创建订单
 * @param {event} 请求参数
 * @param {string} event.userId 用户ID
 * @param {Array} event.products 商品列表
 * @param {Object} event.address 收货地址
 * @param {string} event.paymentMethod 支付方式
 * @param {number} event.totalAmount 订单总金额
 * @param {number} event.shippingFee 运费
 * @param {number} event.actualAmount 实付金额
 */
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const {
    userId,
    products,
    address,
    paymentMethod,
    totalAmount,
    shippingFee,
    actualAmount
  } = event

  try {
    // 1. 验证用户身份
    if (!userId) {
      return {
        code: 400,
        message: '用户信息无效'
      }
    }

    // 2. 验证商品信息
    if (!products || products.length === 0) {
      return {
        code: 400,
        message: '商品信息无效'
      }
    }

    // 3. 检查商品库存并更新
    for (let product of products) {
      const productRes = await db.collection('products').doc(product.productId).get()
      
      if (!productRes.data) {
        return {
          code: 404,
          message: `商品 ${product.name} 不存在`
        }
      }

      const productData = productRes.data
      
      // 检查商品是否上架
      if (!productData.isActive) {
        return {
          code: 400,
          message: `商品 ${product.name} 已下架`
        }
      }

      // 检查库存
      if (productData.stock < product.quantity) {
        return {
          code: 400,
          message: `商品 ${product.name} 库存不足`
        }
      }

      // 更新库存和销量
      await db.collection('products').doc(product.productId).update({
        data: {
          stock: productData.stock - product.quantity,
          sales: productData.sales + product.quantity,
          updateTime: db.serverDate()
        }
      })
    }

    // 4. 清理购物车中的已下单商品
    const dbCmd = db.command
    const productIds = products.map(p => p.productId)
    
    await db.collection('cart').where({
      userId: userId,
      productId: dbCmd.in(productIds)
    }).remove()

    // 5. 生成订单号
    const orderNo = generateOrderNo()

    // 6. 创建订单
    const orderData = {
      orderNo: orderNo,
      userId: userId,
      status: 'pending', // 待支付
      products: products,
      totalAmount: totalAmount,
      shippingFee: shippingFee || 0,
      actualAmount: actualAmount,
      address: address,
      paymentMethod: paymentMethod || 'wechat',
      createTime: db.serverDate(),
      updateTime: db.serverDate()
    }

    const orderRes = await db.collection('orders').add({
      data: orderData
    })

    const orderId = orderRes._id

    // 7. 更新用户订单统计
    await db.collection('users').where({
      _id: userId
    }).update({
      data: {
        totalOrders: _.inc(1),
        totalAmount: _.inc(actualAmount),
        updateTime: db.serverDate()
      }
    })

    // 8. 创建支付参数（如果使用支付）
    let paymentParams = null
    let alipayParams = null
    
    if (paymentMethod === 'wechat') {
      try {
        const paymentRes = await cloud.pay.unifiedOrder({
          body: `U乐数码铺订单-${orderNo}`,
          outTradeNo: orderNo,
          totalFee: Math.round(actualAmount * 100), // 分为单位
          spbillCreateIp: wxContext.CLIENTIP,
          notify_url: 'https://your-domain.com/pay/callback', // 支付回调地址
          tradeType: 'JSAPI',
          openid: wxContext.OPENID
        })

        paymentParams = {
          timeStamp: paymentRes.timeStamp,
          nonceStr: paymentRes.nonceStr,
          package: paymentRes.package,
          signType: paymentRes.signType,
          paySign: paymentRes.paySign
        }
      } catch (payError) {
        console.error('创建微信支付参数失败：', payError)
        // 支付参数创建失败，但订单已创建，需要关闭订单
        await db.collection('orders').doc(orderId).update({
          data: {
            status: 'cancelled',
            cancelReason: '微信支付参数创建失败',
            cancelTime: db.serverDate(),
            updateTime: db.serverDate()
          }
        })
        
        return {
          code: 500,
          message: '微信支付参数创建失败'
        }
      }
    } else if (paymentMethod === 'alipay') {
      try {
        // 支付宝支付参数创建（模拟）
        const alipayOrderNo = `ALI${Date.now()}${Math.floor(Math.random() * 1000)}`
        const paymentUrl = `https://openapi.alipay.com/gateway.do?` +
          `service=alipay.trade.page.pay&` +
          `app_id=2021001172654234&` +
          `charset=UTF-8&` +
          `sign_type=RSA2&` +
          `timestamp=${Date.now()}&` +
          `version=1.0&` +
          `notify_url=https://your-domain.com/alipay/callback&` +
          `return_url=https://your-domain.com/alipay/return&` +
          `biz_content=${encodeURIComponent(JSON.stringify({
            out_trade_no: alipayOrderNo,
            product_code: 'FAST_INSTANT_TRADE_PAY',
            total_amount: actualAmount,
            subject: `U乐数码铺订单-${orderNo}`,
            body: `U乐数码铺商品订单，订单号：${orderNo}`,
            extend_params: {
              sys_service_provider_id: '2088511835512086'
            }
          }))}`

        alipayParams = {
          type: 'h5', // h5, mini, native
          orderNo: alipayOrderNo,
          paymentUrl: paymentUrl,
          alipayAppId: '2021001172654234',
          path: `/pages/payment/index?orderNo=${alipayOrderNo}`,
          extraData: {},
          queryString: `service=alipay.trade.page.pay&app_id=2021001172654234&charset=UTF-8&sign_type=RSA2&timestamp=${Date.now()}&version=1.0&biz_content=${encodeURIComponent(JSON.stringify({
            out_trade_no: alipayOrderNo,
            product_code: 'FAST_INSTANT_TRADE_PAY',
            total_amount: actualAmount,
            subject: `U乐数码铺订单-${orderNo}`,
            body: `U乐数码铺商品订单，订单号：${orderNo}`
          }))}`
        }
      } catch (alipayError) {
        console.error('创建支付宝支付参数失败：', alipayError)
        // 支付参数创建失败，但订单已创建，需要关闭订单
        await db.collection('orders').doc(orderId).update({
          data: {
            status: 'cancelled',
            cancelReason: '支付宝支付参数创建失败',
            cancelTime: db.serverDate(),
            updateTime: db.serverDate()
          }
        })
        
        return {
          code: 500,
          message: '支付宝支付参数创建失败'
        }
      }
    }

    return {
      code: 200,
      message: '订单创建成功',
      data: {
        orderId: orderId,
        orderNo: orderNo,
        paymentParams: paymentParams,
        alipayParams: alipayParams
      }
    }

  } catch (error) {
    console.error('创建订单失败：', error)
    return {
      code: 500,
      message: '订单创建失败'
    }
  }
}

/**
 * 生成订单号
 * 格式：US + 年月日时分秒 + 4位随机数
 */
function generateOrderNo() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const hours = String(now.getHours()).padStart(2, '0')
  const minutes = String(now.getMinutes()).padStart(2, '0')
  const seconds = String(now.getSeconds()).padStart(2, '0')
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0')
  
  return `US${year}${month}${day}${hours}${minutes}${seconds}${random}`
}