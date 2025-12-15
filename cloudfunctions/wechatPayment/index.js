// 微信支付API对接云函数
const cloud = require('wx-server-sdk')
const crypto = require('crypto')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 微信支付配置
const WECHAT_PAY_CONFIG = {
  appId: process.env.WECHAT_APP_ID || 'your-app-id',
  mchId: process.env.WECHAT_MCH_ID || 'your-mch-id',
  apiKey: process.env.WECHAT_API_KEY || 'your-api-key',
  notifyUrl: process.env.WECHAT_NOTIFY_URL || 'https://your-domain.com/api/payment/wechat/callback',
  tradeType: 'JSAPI' // 小程序支付
}

/**
 * 微信支付API对接主函数
 * @param {Object} event 请求参数
 * @param {string} event.action 操作类型
 * @param {Object} event.data 请求数据
 */
exports.main = async (event, context) => {
  const { action, data } = event
  const wxContext = cloud.getWXContext()

  try {
    switch (action) {
      case 'createOrder':
        return await createWechatOrder(data, wxContext)
      case 'queryOrder':
        return await queryWechatOrder(data)
      case 'closeOrder':
        return await closeWechatOrder(data)
      case 'refund':
        return await refundWechatOrder(data)
      case 'verifyCallback':
        return await verifyCallback(data)
      default:
        throw new Error(`不支持的操作类型: ${action}`)
    }
  } catch (error) {
    console.error('微信支付API处理失败:', error)
    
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
 * 创建微信支付订单
 * @param {Object} data 订单数据
 * @param {Object} wxContext 微信上下文
 */
async function createWechatOrder(data, wxContext) {
  const {
    orderId,
    orderNo,
    totalAmount,
    description,
    openid,
    tradeType = 'JSAPI'
  } = data

  try {
    // 1. 验证必要参数
    if (!orderId || !orderNo || !totalAmount || !openid) {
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

    // 4. 构建微信支付参数
    const paymentParams = {
      appid: WECHAT_PAY_CONFIG.appId,
      mch_id: WECHAT_PAY_CONFIG.mchId,
      nonce_str: generateNonceStr(),
      body: description || `U乐数码铺订单-${orderNo}`,
      out_trade_no: orderNo,
      total_fee: Math.round(parseFloat(totalAmount) * 100), // 转换为分
      spbill_create_ip: wxContext.CLIENTIP || '127.0.0.1',
      notify_url: WECHAT_PAY_CONFIG.notifyUrl,
      trade_type: tradeType,
      openid: openid,
      ...getExtraParams(data)
    }

    // 5. 生成签名
    const sign = generateWechatSign(paymentParams)

    // 6. 构建XML请求
    const xmlRequest = buildXmlRequest({ ...paymentParams, sign })

    // 7. 调用微信支付API
    const response = await callWechatAPI('https://api.mch.weixin.qq.com/pay/unifiedorder', xmlRequest)

    // 8. 解析响应
    const result = parseXmlResponse(response)

    if (result.return_code !== 'SUCCESS') {
      throw new Error(`微信支付API错误: ${result.return_msg}`)
    }

    if (result.result_code !== 'SUCCESS') {
      throw new Error(`微信支付业务错误: ${result.err_code_des}`)
    }

    // 9. 验证响应签名
    if (!verifyWechatSign(result)) {
      throw new Error('微信支付响应签名验证失败')
    }

    // 10. 生成小程序支付参数
    const jsApiParams = generateJsApiParams(result)

    // 11. 记录支付创建日志
    await logPaymentAction('create', {
      orderId,
      orderNo,
      totalAmount,
      prepayId: result.prepay_id,
      paymentType: 'wechat'
    })

    return {
      code: 'SUCCESS',
      message: '微信支付订单创建成功',
      data: {
        orderId: orderNo,
        prepayId: result.prepay_id,
        jsApiParams: jsApiParams,
        paymentUrl: result.code_url // 用于扫码支付
      }
    }

  } catch (error) {
    console.error('创建微信支付订单失败:', error)
    throw error
  }
}

/**
 * 查询微信支付订单状态
 * @param {Object} data 查询参数
 */
async function queryWechatOrder(data) {
  const { outTradeNo, transactionId } = data

  try {
    if (!outTradeNo && !transactionId) {
      throw new Error('缺少查询参数')
    }

    const queryParams = {
      appid: WECHAT_PAY_CONFIG.appId,
      mch_id: WECHAT_PAY_CONFIG.mchId,
      nonce_str: generateNonceStr(),
      out_trade_no: outTradeNo,
      transaction_id: transactionId
    }

    const sign = generateWechatSign(queryParams)
    const xmlRequest = buildXmlRequest({ ...queryParams, sign })

    const response = await callWechatAPI('https://api.mch.weixin.qq.com/pay/orderquery', xmlRequest)
    const result = parseXmlResponse(response)

    if (!verifyWechatSign(result)) {
      throw new Error('查询结果签名验证失败')
    }

    await logPaymentAction('query', {
      outTradeNo,
      transactionId,
      tradeState: result.trade_state,
      resultCode: result.result_code
    })

    return {
      code: 'SUCCESS',
      message: '查询成功',
      data: {
        tradeState: result.trade_state,
        tradeStateDesc: getTradeStateDesc(result.trade_state),
        transactionId: result.transaction_id,
        totalFee: result.total_fee,
        timeEnd: result.time_end
      }
    }

  } catch (error) {
    console.error('查询微信支付订单失败:', error)
    throw error
  }
}

/**
 * 关闭微信支付订单
 * @param {Object} data 关闭参数
 */
async function closeWechatOrder(data) {
  const { outTradeNo } = data

  try {
    if (!outTradeNo) {
      throw new Error('缺少订单号')
    }

    const closeParams = {
      appid: WECHAT_PAY_CONFIG.appId,
      mch_id: WECHAT_PAY_CONFIG.mchId,
      out_trade_no: outTradeNo,
      nonce_str: generateNonceStr()
    }

    const sign = generateWechatSign(closeParams)
    const xmlRequest = buildXmlRequest({ ...closeParams, sign })

    const response = await callWechatAPI('https://api.mch.weixin.qq.com/pay/closeorder', xmlRequest)
    const result = parseXmlResponse(response)

    if (!verifyWechatSign(result)) {
      throw new Error('关闭结果签名验证失败')
    }

    await logPaymentAction('close', {
      outTradeNo,
      resultCode: result.result_code
    })

    return {
      code: 'SUCCESS',
      message: '关闭成功',
      data: {
        resultCode: result.result_code,
        returnMsg: result.return_msg
      }
    }

  } catch (error) {
    console.error('关闭微信支付订单失败:', error)
    throw error
  }
}

/**
 * 微信支付退款
 * @param {Object} data 退款参数
 */
async function refundWechatOrder(data) {
  const { outTradeNo, outRefundNo, totalFee, refundFee, reason } = data

  try {
    if (!outTradeNo || !outRefundNo || !totalFee || !refundFee) {
      throw new Error('缺少退款参数')
    }

    const refundParams = {
      appid: WECHAT_PAY_CONFIG.appId,
      mch_id: WECHAT_PAY_CONFIG.mchId,
      nonce_str: generateNonceStr(),
      out_trade_no: outTradeNo,
      out_refund_no: outRefundNo,
      total_fee: totalFee,
      refund_fee: refundFee,
      refund_desc: reason || '用户申请退款'
    }

    const sign = generateWechatSign(refundParams)
    const xmlRequest = buildXmlRequest({ ...refundParams, sign })

    const response = await callWechatAPI('https://api.mch.weixin.qq.com/secapi/pay/refund', xmlRequest, true) // 需要证书
    const result = parseXmlResponse(response)

    if (!verifyWechatSign(result)) {
      throw new Error('退款结果签名验证失败')
    }

    await logPaymentAction('refund', {
      outTradeNo,
      outRefundNo,
      totalFee,
      refundFee,
      refundId: result.refund_id
    })

    return {
      code: 'SUCCESS',
      message: '退款申请成功',
      data: {
        refundId: result.refund_id,
        refundChannel: result.refund_channel_0,
        refundStatus: result.refund_status_0,
        refundAccount: result.refund_account
      }
    }

  } catch (error) {
    console.error('微信支付退款失败:', error)
    throw error
  }
}

/**
 * 验证回调签名
 * @param {Object} data 回调数据
 */
async function verifyCallback(data) {
  try {
    // 验证签名
    const isValid = verifyWechatSign(data)
    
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
 * 生成随机字符串
 * @param {number} length 长度
 */
function generateNonceStr(length = 32) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

/**
 * 生成微信支付签名
 * @param {Object} params 参数对象
 */
function generateWechatSign(params) {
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

  // 3. 添加商户密钥
  const stringSignTemp = `${stringA}&key=${WECHAT_PAY_CONFIG.apiKey}`

  // 4. MD5加密并转大写
  return crypto.createHash('md5').update(stringSignTemp, 'utf8').digest('hex').toUpperCase()
}

/**
 * 验证微信支付签名
 * @param {Object} params 参数对象
 */
function verifyWechatSign(params) {
  const { sign, ...otherParams } = params
  const generatedSign = generateWechatSign(otherParams)
  return sign === generatedSign
}

/**
 * 构建XML请求
 * @param {Object} params 参数对象
 */
function buildXmlRequest(params) {
  let xml = '<xml>'
  for (const key in params) {
    if (params[key] !== undefined && params[key] !== '') {
      xml += `<${key}>${params[key]}</${key}>`
    }
  }
  xml += '</xml>'
  return xml
}

/**
 * 解析XML响应
 * @param {string} xml XML字符串
 */
function parseXmlResponse(xml) {
  // 简单的XML解析（生产环境建议使用xml2js等库）
  const result = {}
  
  // 提取CDATA内容和普通标签内容
  const regex = /<(\w+)><!\[CDATA\[(.*?)\]\]><\/\w+>|<(\w+)>(.*?)<\/\w+>/g
  let match
  
  while ((match = regex.exec(xml)) !== null) {
    const key = match[1] || match[3]
    const value = match[2] || match[4]
    result[key] = value
  }
  
  return result
}

/**
 * 调用微信支付API
 * @param {string} url API地址
 * @param {string} xmlData XML数据
 * @param {boolean} useCert 是否使用证书
 */
async function callWechatAPI(url, xmlData, useCert = false) {
  // 这里需要使用https模块调用微信支付API
  // 由于云函数环境限制，建议使用wx.request或第三方HTTP客户端
  
  // 模拟API调用
  const mockResponse = `
    <xml>
      <return_code><![CDATA[SUCCESS]]></return_code>
      <return_msg><![CDATA[OK]]></return_msg>
      <appid><![CDATA[${WECHAT_PAY_CONFIG.appId}]]></appid>
      <mch_id><![CDATA[${WECHAT_PAY_CONFIG.mchId}]]></mch_id>
      <nonce_str><![CDATA[${generateNonceStr()}]]></nonce_str>
      <prepay_id><![CDATA[wx${Date.now()}]]></prepay_id>
      <trade_type><![CDATA[JSAPI]]></trade_type>
      <sign><![CDATA[${generateWechatSign({
        return_code: 'SUCCESS',
        appid: WECHAT_PAY_CONFIG.appId,
        mch_id: WECHAT_PAY_CONFIG.mchId,
        nonce_str: generateNonceStr(),
        prepay_id: `wx${Date.now()}`,
        trade_type: 'JSAPI'
      })}]]></sign>
    </xml>
  `
  
  // 模拟网络延迟
  await new Promise(resolve => setTimeout(resolve, 1000))
  
  return mockResponse
}

/**
 * 生成小程序支付参数
 * @param {Object} result 微信支付统一下单结果
 */
function generateJsApiParams(result) {
  const params = {
    appId: WECHAT_PAY_CONFIG.appId,
    timeStamp: Math.floor(Date.now() / 1000).toString(),
    nonceStr: generateNonceStr(),
    package: `prepay_id=${result.prepay_id}`,
    signType: 'MD5'
  }
  
  params.paySign = generateWechatSign(params)
  
  return params
}

/**
 * 获取交易状态描述
 * @param {string} tradeState 交易状态
 */
function getTradeStateDesc(tradeState) {
  const stateMap = {
    'SUCCESS': '支付成功',
    'REFUND': '转入退款',
    'NOTPAY': '未支付',
    'CLOSED': '已关闭',
    'REVOKED': '已撤销',
    'USERPAYING': '用户支付中',
    'PAYERROR': '支付失败'
  }
  
  return stateMap[tradeState] || '未知状态'
}

/**
 * 获取额外参数
 * @param {Object} data 请求数据
 */
function getExtraParams(data) {
  const extra = {}
  
  // 商品详情
  if (data.goodsDetail) {
    extra.detail = JSON.stringify(data.goodsDetail)
  }
  
  // 附加数据
  if (data.attach) {
    extra.attach = data.attach
  }
  
  // 商品标记
  if (data.goodsTag) {
    extra.goods_tag = data.goodsTag
  }
  
  // 限制支付方式
  if (data.limitPay) {
    extra.limit_pay = data.limitPay
  }
  
  return extra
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
        paymentType: 'wechat',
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
        paymentType: 'wechat',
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