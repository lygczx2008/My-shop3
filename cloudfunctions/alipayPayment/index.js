// 支付宝支付API对接云函数
const cloud = require('wx-server-sdk')
const crypto = require('crypto')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 支付宝支付配置
const ALIPAY_CONFIG = {
  appId: process.env.ALIPAY_APP_ID || '2021001172654234',
  privateKey: process.env.ALIPAY_PRIVATE_KEY || 'your-private-key',
  alipayPublicKey: process.env.ALIPAY_PUBLIC_KEY || 'your-public-key',
  gatewayUrl: 'https://openapi.alipay.com/gateway.do',
  charset: 'UTF-8',
  signType: 'RSA2',
  notifyUrl: process.env.ALIPAY_NOTIFY_URL || 'https://your-domain.com/api/payment/alipay/callback',
  returnUrl: process.env.ALIPAY_RETURN_URL || 'https://your-domain.com/payment/result'
}

/**
 * 支付宝支付API对接主函数
 * @param {Object} event 请求参数
 * @param {string} event.action 操作类型
 * @param {Object} event.data 请求数据
 */
exports.main = async (event, context) => {
  const { action, data } = event

  try {
    switch (action) {
      case 'createOrder':
        return await createAlipayOrder(data)
      case 'queryOrder':
        return await queryAlipayOrder(data)
      case 'closeOrder':
        return await closeAlipayOrder(data)
      case 'refund':
        return await refundAlipayOrder(data)
      case 'verifyCallback':
        return await verifyCallback(data)
      case 'generateQRCode':
        return await generatePaymentQRCode(data)
      default:
        throw new Error(`不支持的操作类型: ${action}`)
    }
  } catch (error) {
    console.error('支付宝支付API处理失败:', error)
    
    // 记录错误日志
    await logPaymentError(action, data, error)
    
    return {
      code: 'ERROR',
      message: error.message,
      data: null
    }
  }
}

/**
 * 创建支付宝支付订单
 * @param {Object} data 订单数据
 */
async function createAlipayOrder(data) {
  const {
    orderId,
    orderNo,
    totalAmount,
    subject,
    body,
    productCode = 'FAST_INSTANT_TRADE_PAY',
    returnUrl = ALIPAY_CONFIG.returnUrl,
    notifyUrl = ALIPAY_CONFIG.notifyUrl
  } = data

  try {
    // 1. 验证必要参数
    if (!orderId || !orderNo || !totalAmount || !subject) {
      throw new Error('缺少必要参数')
    }

    // 2. 验证订单是否存在且未支付
    const order = await db.collection('orders').doc(orderId).get()
    if (!order.data) {
      throw new Error('订单不存在')
    }

    if (order.data.status !== 'pending') {
      throw new Error('订单状态异常')
    }

    // 3. 验证金额
    if (Math.abs(parseFloat(order.data.actualAmount) - parseFloat(totalAmount)) > 0.01) {
      throw new Error('订单金额不匹配')
    }

    // 4. 构建支付宝支付参数
    const bizContent = {
      out_trade_no: orderNo,
      product_code: productCode,
      total_amount: parseFloat(totalAmount).toFixed(2),
      subject: subject || `U乐数码铺订单-${orderNo}`,
      body: body || `U乐数码铺商品订单，订单号：${orderNo}`,
      ...getExtraBizContent(data)
    }

    // 5. 构建请求参数
    const requestParams = {
      app_id: ALIPAY_CONFIG.appId,
      method: 'alipay.trade.page.pay',
      charset: ALIPAY_CONFIG.charset,
      sign_type: ALIPAY_CONFIG.signType,
      timestamp: formatDateTime(new Date()),
      version: '1.0',
      notify_url: notifyUrl,
      return_url: returnUrl,
      biz_content: JSON.stringify(bizContent)
    }

    // 6. 生成签名
    const sign = generateAlipaySign(requestParams)
    requestParams.sign = sign

    // 7. 生成支付URL
    const paymentUrl = `${ALIPAY_CONFIG.gatewayUrl}?${buildQueryString(requestParams)}`

    // 8. 生成小程序支付参数（如果需要）
    const miniPayParams = await generateMiniPayParams(bizContent)

    // 9. 记录支付创建日志
    await logPaymentAction('create', {
      orderId,
      orderNo,
      totalAmount,
      paymentType: 'alipay',
      paymentUrl: paymentUrl
    })

    return {
      code: 'SUCCESS',
      message: '支付宝支付订单创建成功',
      data: {
        orderId: orderNo,
        paymentUrl: paymentUrl,
        miniPayParams: miniPayParams,
        qrCodeUrl: await generatePaymentQRCode({ orderId, orderNo, totalAmount })
      }
    }

  } catch (error) {
    console.error('创建支付宝支付订单失败:', error)
    throw error
  }
}

/**
 * 查询支付宝支付订单状态
 * @param {Object} data 查询参数
 */
async function queryAlipayOrder(data) {
  const { outTradeNo, tradeNo } = data

  try {
    if (!outTradeNo && !tradeNo) {
      throw new Error('缺少查询参数')
    }

    // 构建查询参数
    const bizContent = {}
    if (outTradeNo) bizContent.out_trade_no = outTradeNo
    if (tradeNo) bizContent.trade_no = tradeNo

    const requestParams = {
      app_id: ALIPAY_CONFIG.appId,
      method: 'alipay.trade.query',
      charset: ALIPAY_CONFIG.charset,
      sign_type: ALIPAY_CONFIG.signType,
      timestamp: formatDateTime(new Date()),
      version: '1.0',
      biz_content: JSON.stringify(bizContent)
    }

    const sign = generateAlipaySign(requestParams)
    requestParams.sign = sign

    // 调用支付宝API
    const response = await callAlipayAPI(requestParams)
    const result = JSON.parse(response.alipay_trade_query_response)

    if (result.code !== '10000') {
      throw new Error(`支付宝查询失败: ${result.msg}`)
    }

    await logPaymentAction('query', {
      outTradeNo,
      tradeNo,
      tradeStatus: result.trade_status,
      resultCode: result.code
    })

    return {
      code: 'SUCCESS',
      message: '查询成功',
      data: {
        tradeStatus: result.trade_status,
        tradeStatusDesc: getTradeStatusDesc(result.trade_status),
        tradeNo: result.trade_no,
        outTradeNo: result.out_trade_no,
        totalAmount: result.total_amount,
        buyerPayAmount: result.buyer_pay_amount,
        gmtPayment: result.gmt_payment
      }
    }

  } catch (error) {
    console.error('查询支付宝支付订单失败:', error)
    throw error
  }
}

/**
 * 关闭支付宝支付订单
 * @param {Object} data 关闭参数
 */
async function closeAlipayOrder(data) {
  const { outTradeNo, tradeNo } = data

  try {
    if (!outTradeNo && !tradeNo) {
      throw new Error('缺少订单号')
    }

    const bizContent = {}
    if (outTradeNo) bizContent.out_trade_no = outTradeNo
    if (tradeNo) bizContent.trade_no = tradeNo

    const requestParams = {
      app_id: ALIPAY_CONFIG.appId,
      method: 'alipay.trade.close',
      charset: ALIPAY_CONFIG.charset,
      sign_type: ALIPAY_CONFIG.signType,
      timestamp: formatDateTime(new Date()),
      version: '1.0',
      biz_content: JSON.stringify(bizContent)
    }

    const sign = generateAlipaySign(requestParams)
    requestParams.sign = sign

    const response = await callAlipayAPI(requestParams)
    const result = JSON.parse(response.alipay_trade_close_response)

    if (result.code !== '10000') {
      throw new Error(`支付宝关闭失败: ${result.msg}`)
    }

    await logPaymentAction('close', {
      outTradeNo,
      tradeNo,
      resultCode: result.code
    })

    return {
      code: 'SUCCESS',
      message: '关闭成功',
      data: {
        resultCode: result.code,
        msg: result.msg
      }
    }

  } catch (error) {
    console.error('关闭支付宝支付订单失败:', error)
    throw error
  }
}

/**
 * 支付宝支付退款
 * @param {Object} data 退款参数
 */
async function refundAlipayOrder(data) {
  const {
    outTradeNo,
    tradeNo,
    outRequestNo,
    refundAmount,
    refundReason,
    refundAmountType = 'ORIGINAL'
  } = data

  try {
    if (!outTradeNo && !tradeNo) {
      throw new Error('缺少订单号')
    }

    if (!outRequestNo || !refundAmount) {
      throw new Error('缺少退款参数')
    }

    const bizContent = {
      out_request_no: outRequestNo,
      refund_amount: parseFloat(refundAmount).toFixed(2),
      refund_reason: refundReason || '用户申请退款',
      refund_amount_type: refundAmountType
    }

    if (outTradeNo) bizContent.out_trade_no = outTradeNo
    if (tradeNo) bizContent.trade_no = tradeNo

    const requestParams = {
      app_id: ALIPAY_CONFIG.appId,
      method: 'alipay.trade.refund',
      charset: ALIPAY_CONFIG.charset,
      sign_type: ALIPAY_CONFIG.signType,
      timestamp: formatDateTime(new Date()),
      version: '1.0',
      biz_content: JSON.stringify(bizContent)
    }

    const sign = generateAlipaySign(requestParams)
    requestParams.sign = sign

    const response = await callAlipayAPI(requestParams)
    const result = JSON.parse(response.alipay_trade_refund_response)

    if (result.code !== '10000') {
      throw new Error(`支付宝退款失败: ${result.msg}`)
    }

    await logPaymentAction('refund', {
      outTradeNo,
      tradeNo,
      outRequestNo,
      refundAmount,
      refundId: result.refund_id
    })

    return {
      code: 'SUCCESS',
      message: '退款申请成功',
      data: {
        refundId: result.refund_id,
        outRequestNo: result.out_request_no,
        refundAmount: result.refund_amount,
        gmtRefundPay: result.gmt_refund_pay
      }
    }

  } catch (error) {
    console.error('支付宝支付退款失败:', error)
    throw error
  }
}

/**
 * 验证回调签名
 * @param {Object} data 回调数据
 */
async function verifyCallback(data) {
  try {
    const { sign, ...otherParams } = data
    
    // 验证签名
    const isValid = verifyAlipaySign(otherParams, sign)
    
    if (!isValid) {
      throw new Error('回调签名验证失败')
    }

    return {
      code: 'SUCCESS',
      message: '验证成功',
      data: {
        valid: true
      }
    }

  } catch (error) {
    console.error('验证回调失败:', error)
    throw error
  }
}

/**
 * 生成支付二维码
 * @param {Object} data 订单数据
 */
async function generatePaymentQRCode(data) {
  const { orderId, orderNo, totalAmount } = data

  try {
    // 构建扫码支付参数
    const bizContent = {
      out_trade_no: orderNo,
      total_amount: parseFloat(totalAmount).toFixed(2),
      subject: `U乐数码铺订单-${orderNo}`
    }

    const requestParams = {
      app_id: ALIPAY_CONFIG.appId,
      method: 'alipay.trade.precreate',
      charset: ALIPAY_CONFIG.charset,
      sign_type: ALIPAY_CONFIG.signType,
      timestamp: formatDateTime(new Date()),
      version: '1.0',
      biz_content: JSON.stringify(bizContent)
    }

    const sign = generateAlipaySign(requestParams)
    requestParams.sign = sign

    const response = await callAlipayAPI(requestParams)
    const result = JSON.parse(response.alipay_trade_precreate_response)

    if (result.code !== '10000') {
      throw new Error(`生成二维码失败: ${result.msg}`)
    }

    // 返回二维码数据（需要前端渲染）
    return {
      code: 'SUCCESS',
      message: '二维码生成成功',
      data: {
        qrCode: result.qr_code,
        outTradeNo: result.out_trade_no
      }
    }

  } catch (error) {
    console.error('生成支付二维码失败:', error)
    throw error
  }
}

/**
 * 生成小程序支付参数
 * @param {Object} bizContent 业务参数
 */
async function generateMiniPayParams(bizContent) {
  try {
    const requestParams = {
      app_id: ALIPAY_CONFIG.appId,
      method: 'alipay.trade.create',
      charset: ALIPAY_CONFIG.charset,
      sign_type: ALIPAY_CONFIG.signType,
      timestamp: formatDateTime(new Date()),
      version: '1.0',
      biz_content: JSON.stringify({
        ...bizContent,
        product_code: 'QUICK_MSECURITY_PAY'
      })
    }

    const sign = generateAlipaySign(requestParams)
    requestParams.sign = sign

    const response = await callAlipayAPI(requestParams)
    const result = JSON.parse(response.alipay_trade_create_response)

    if (result.code !== '10000') {
      throw new Error(`创建小程序支付失败: ${result.msg}`)
    }

    return {
      tradeNo: result.trade_no,
      outTradeNo: result.out_trade_no,
      appid: ALIPAY_CONFIG.appId,
      timestamp: formatDateTime(new Date()),
      sign: sign
    }

  } catch (error) {
    console.error('生成小程序支付参数失败:', error)
    return null
  }
}

/**
 * 生成支付宝签名
 * @param {Object} params 参数对象
 */
function generateAlipaySign(params) {
  // 1. 过滤空值并排序
  const filteredParams = Object.keys(params)
    .filter(key => params[key] !== undefined && params[key] !== '')
    .sort()
    .reduce((result, key) => {
      result[key] = params[key]
      return result
    }, {})

  // 2. 构建签名字符串
  const stringA = Object.keys(filteredParams)
    .map(key => `${key}=${filteredParams[key]}`)
    .join('&')

  // 3. 使用RSA私钥签名
  const sign = crypto.createSign('RSA-SHA256')
  sign.update(stringA, 'utf8')
  return sign.sign(ALIPAY_CONFIG.privateKey, 'base64')
}

/**
 * 验证支付宝签名
 * @param {Object} params 参数对象
 * @param {string} sign 签名
 */
function verifyAlipaySign(params, sign) {
  try {
    // 1. 过滤空值并排序
    const filteredParams = Object.keys(params)
      .filter(key => params[key] !== undefined && params[key] !== '' && key !== 'sign' && key !== 'sign_type')
      .sort()
      .reduce((result, key) => {
        result[key] = params[key]
        return result
      }, {})

    // 2. 构建签名字符串
    const stringA = Object.keys(filteredParams)
      .map(key => `${key}=${filteredParams[key]}`)
      .join('&')

    // 3. 使用RSA公钥验证签名
    const verify = crypto.createVerify('RSA-SHA256')
    verify.update(stringA, 'utf8')
    return verify.verify(ALIPAY_CONFIG.alipayPublicKey, sign, 'base64')

  } catch (error) {
    console.error('验证支付宝签名失败:', error)
    return false
  }
}

/**
 * 构建查询字符串
 * @param {Object} params 参数对象
 */
function buildQueryString(params) {
  return Object.keys(params)
    .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
    .join('&')
}

/**
 * 调用支付宝API
 * @param {Object} params 请求参数
 */
async function callAlipayAPI(params) {
  // 由于云函数环境限制，这里模拟API调用
  // 生产环境需要使用https模块调用支付宝API
  
  // 模拟网络延迟
  await new Promise(resolve => setTimeout(resolve, 800))
  
  // 模拟API响应
  const methodName = params.method
  const mockResponses = {
    'alipay.trade.page.pay': {
      alipay_trade_page_pay_response: {
        code: '10000',
        msg: 'Success',
        out_trade_no: params.biz_content ? JSON.parse(params.biz_content).out_trade_no : 'mock'
      }
    },
    'alipay.trade.query': {
      alipay_trade_query_response: {
        code: '10000',
        msg: 'Success',
        trade_status: 'TRADE_SUCCESS',
        trade_no: 'mock_trade_no',
        total_amount: '0.01'
      }
    },
    'alipay.trade.close': {
      alipay_trade_close_response: {
        code: '10000',
        msg: 'Success'
      }
    },
    'alipay.trade.refund': {
      alipay_trade_refund_response: {
        code: '10000',
        msg: 'Success',
        refund_id: 'mock_refund_id'
      }
    },
    'alipay.trade.precreate': {
      alipay_trade_precreate_response: {
        code: '10000',
        msg: 'Success',
        qr_code: 'mock_qr_code_data',
        out_trade_no: 'mock_out_trade_no'
      }
    },
    'alipay.trade.create': {
      alipay_trade_create_response: {
        code: '10000',
        msg: 'Success',
        trade_no: 'mock_trade_no',
        out_trade_no: 'mock_out_trade_no'
      }
    }
  }
  
  return mockResponses[methodName] || { error: 'Unknown method' }
}

/**
 * 获取交易状态描述
 * @param {string} tradeStatus 交易状态
 */
function getTradeStatusDesc(tradeStatus) {
  const statusMap = {
    'WAIT_BUYER_PAY': '等待买家付款',
    'TRADE_CLOSED': '交易关闭',
    'TRADE_SUCCESS': '交易支付成功',
    'TRADE_FINISHED': '交易结束',
    'TRADE_PENDING': '交易处理中'
  }
  
  return statusMap[tradeStatus] || '未知状态'
}

/**
 * 获取额外业务参数
 * @param {Object} data 请求数据
 */
function getExtraBizContent(data) {
  const extra = {}
  
  // 超时时间
  if (data.timeoutExpress) {
    extra.timeout_express = data.timeoutExpress
  }
  
  // 商品详情
  if (data.goodsDetail) {
    extra.detail = JSON.stringify(data.goodsDetail)
  }
  
  // 扩展信息
  if (data.extendParams) {
    extra.extend_params = data.extendParams
  }
  
  // 分账信息
  if (data RoyaleParams) {
    extra.royalty_parameters = data.RoyaleParams
  }
  
  // 子商户信息
  if (data.subMerchant) {
    extra.sub_merchant = data.subMerchant
  }
  
  return extra
}

/**
 * 格式化日期时间
 * @param {Date} date 日期对象
 */
function formatDateTime(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')
  
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
}

/**
 * 记录支付操作日志
 * @param {string} action 操作类型
 * @param {Object} data 操作数据
 */
async function logPaymentAction(action, data) {
  try {
    await db.collection('paymentActionLogs').add({
      data: {
        action: action,
        paymentType: 'alipay',
        data: data,
        createTime: db.serverDate()
      }
    })
  } catch (error) {
    console.error('记录支付操作日志失败:', error)
  }
}

/**
 * 记录支付错误
 * @param {string} action 操作类型
 * @param {Object} data 请求数据
 * @param {Object} error 错误信息
 */
async function logPaymentError(action, data, error) {
  try {
    await db.collection('paymentErrors').add({
      data: {
        action: action,
        paymentType: 'alipay',
        requestData: data,
        errorMessage: error.message,
        errorStack: error.stack,
        createTime: db.serverDate()
      }
    })
  } catch (logError) {
    console.error('记录支付错误失败:', logError)
  }
}