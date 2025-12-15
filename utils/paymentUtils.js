/**
 * 支付工具类
 * 提供支付相关的通用方法和工具函数
 */

class PaymentUtils {
  
  /**
   * 验证支付参数
   */
  static validatePaymentParams(params) {
    const requiredFields = ['timeStamp', 'nonceStr', 'package', 'signType', 'paySign']
    
    for (const field of requiredFields) {
      if (!params[field]) {
        throw new Error(`缺少支付参数: ${field}`)
      }
    }
    
    // 验证时间戳格式
    if (!/^\d+$/.test(params.timeStamp)) {
      throw new Error('时间戳格式错误')
    }
    
    // 验证签名类型
    if (!['MD5', 'HMAC-SHA256'].includes(params.signType)) {
      throw new Error('不支持的签名类型')
    }
    
    return true
  }

  /**
   * 调用微信支付API
   * @param {Object} paymentParams 支付参数
   * @returns {Promise} 支付结果Promise
   */
  static requestPayment(paymentParams) {
    return new Promise((resolve, reject) => {
      try {
        // 验证支付参数
        this.validatePaymentParams(paymentParams)
        
        // 调用微信支付API
        wx.requestPayment({
          timeStamp: paymentParams.timeStamp,
          nonceStr: paymentParams.nonceStr,
          package: paymentParams.package,
          signType: paymentParams.signType,
          paySign: paymentParams.paySign,
          success: (res) => {
            // 支付成功
            resolve({
              success: true,
              result: res
            })
          },
          fail: (error) => {
            // 支付失败，处理错误信息
            const errorInfo = this.handlePaymentError(error)
            reject({
              success: false,
              error: errorInfo
            })
          },
          complete: (res) => {
            // 支付完成，无论成功失败
            console.log('微信支付调用完成:', res)
          }
        })
      } catch (error) {
        // 参数验证失败
        reject({
          success: false,
          error: {
            code: 'INVALID_PARAMS',
            message: error.message,
            userMessage: '支付参数错误'
          }
        })
      }
    })
  }

  /**
   * 从云函数获取支付参数
   * @param {Object} orderInfo 订单信息
   * @returns {Promise} 支付参数Promise
   */
  static async getPaymentParamsFromCloud(orderInfo) {
    try {
      // 调用云函数获取支付参数
      const result = await wx.cloud.callFunction({
        name: 'getPaymentParams',
        data: {
          orderInfo: orderInfo
        }
      })
      
      if (result.result && result.result.success) {
        return result.result.paymentParams
      } else {
        throw new Error(result.result.message || '获取支付参数失败')
      }
    } catch (error) {
      console.error('获取支付参数失败:', error)
      throw error
    }
  }

  /**
   * 生成订单号
   */
  static generateOrderNo() {
    const timestamp = new Date().getTime().toString()
    const random = Math.random().toString(36).substr(2, 6).toUpperCase()
    return `ORD${timestamp}${random}`
  }

  /**
   * 格式化金额（分转元）
   */
  static formatAmount(fen) {
    return (fen / 100).toFixed(2)
  }

  /**
   * 解析金额（元转分）
   */
  static parseAmount(yuan) {
    return Math.round(yuan * 100)
  }

  /**
   * 检查支付环境
   */
  static checkPaymentEnvironment() {
    return new Promise((resolve, reject) => {
      // 检查微信支付是否可用
      if (typeof wx.requestPayment !== 'function') {
        reject(new Error('当前环境不支持微信支付'))
        return
      }

      // 检查网络连接
      wx.getNetworkType({
        success: (res) => {
          if (res.networkType === 'none') {
            reject(new Error('网络连接不可用'))
          } else {
            resolve(true)
          }
        },
        fail: () => {
          reject(new Error('网络状态检查失败'))
        }
      })
    })
  }

  /**
   * 处理支付错误
   */
  static handlePaymentError(error) {
    const errorMap = {
      'cancel': {
        code: 'USER_CANCEL',
        message: '用户取消支付',
        userMessage: '支付已取消'
      },
      'network': {
        code: 'NETWORK_ERROR',
        message: '网络错误',
        userMessage: '网络连接异常，请检查网络'
      },
      'invalid': {
        code: 'INVALID_PARAMS',
        message: '支付参数无效',
        userMessage: '支付参数错误'
      },
      'fail': {
        code: 'PAYMENT_FAILED',
        message: '支付失败',
        userMessage: '支付失败，请重试'
      }
    }

    let errorInfo = {
      code: 'UNKNOWN_ERROR',
      message: '未知错误',
      userMessage: '支付遇到问题，请联系客服'
    }

    // 根据错误消息匹配错误类型，按优先级匹配
    const errorMsg = error.errMsg || error.message || ''
    const lowerCaseErrorMsg = errorMsg.toLowerCase()
    
    // 按优先级顺序检查错误类型
    const errorKeys = ['cancel', 'network', 'invalid', 'fail']
    for (const key of errorKeys) {
      if (lowerCaseErrorMsg.includes(key)) {
        errorInfo = errorMap[key]
        break
      }
    }

    return errorInfo
  }

  /**
   * 加密敏感数据
   */
  static encryptSensitiveData(data, key) {
    // 简单的Base64加密，生产环境应使用更安全的加密方式
    try {
      const jsonStr = JSON.stringify(data)
      return wx.base64.encode(jsonStr)
    } catch (error) {
      console.error('数据加密失败：', error)
      return data
    }
  }

  /**
   * 解密敏感数据
   */
  static decryptSensitiveData(encryptedData, key) {
    try {
      const jsonStr = wx.base64.decode(encryptedData)
      return JSON.parse(jsonStr)
    } catch (error) {
      console.error('数据解密失败：', error)
      return encryptedData
    }
  }

  /**
   * 生成支付签名（模拟）
   * 生产环境需要调用后端API生成签名
   */
  static generatePaymentSign(params, appKey) {
    // 按参数名ASCII码从小到大排序
    const sortedParams = Object.keys(params)
      .sort()
      .map(key => `${key}=${params[key]}`)
      .join('&')
    
    // 拼接API密钥
    const signString = `${sortedParams}&key=${appKey}`
    
    // 生产环境应使用微信支付提供的签名算法
    // 这里返回模拟签名
    return 'SIMULATED_SIGNATURE'
  }

  /**
   * 验证支付回调签名
   */
  static verifyCallbackSign(callbackData, appKey) {
    // 生产环境需要实现微信支付回调签名验证
    // 这里返回true模拟验证通过
    return true
  }

  /**
   * 获取支付统计信息
   */
  static async getPaymentStatistics(timeRange = 'today') {
    const db = wx.cloud.database()
    const now = new Date()
    let startTime, endTime

    // 设置时间范围
    switch (timeRange) {
      case 'today':
        startTime = new Date(now.getFullYear(), now.getMonth(), now.getDate())
        endTime = now
        break
      case 'week':
        startTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        endTime = now
        break
      case 'month':
        startTime = new Date(now.getFullYear(), now.getMonth(), 1)
        endTime = now
        break
      default:
        startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000)
        endTime = now
    }

    try {
      // 查询成功支付记录
      const successRes = await db.collection('paymentLogs')
        .where({
          resultCode: 'SUCCESS',
          createTime: db.command.gte(startTime).and(db.command.lte(endTime))
        })
        .get()

      // 查询失败支付记录
      const failRes = await db.collection('paymentLogs')
        .where({
          resultCode: 'FAIL',
          createTime: db.command.gte(startTime).and(db.command.lte(endTime))
        })
        .get()

      // 计算统计信息
      const successCount = successRes.data.length
      const failCount = failRes.data.length
      const totalAmount = successRes.data.reduce((sum, item) => sum + (parseInt(item.amount) || 0), 0)

      return {
        successCount,
        failCount,
        totalAmount: totalAmount / 100, // 转换为元
        successRate: successCount + failCount > 0 ? (successCount / (successCount + failCount) * 100).toFixed(2) : 0,
        timeRange
      }
    } catch (error) {
      console.error('获取支付统计信息失败：', error)
      throw error
    }
  }

  /**
   * 检查重复支付
   */
  static async checkDuplicatePayment(orderId, amount) {
    const db = wx.cloud.database()
    
    try {
      // 查询同一订单的最近支付记录
      const res = await db.collection('paymentLogs')
        .where({
          orderId: orderId,
          resultCode: 'SUCCESS'
        })
        .orderBy('createTime', 'desc')
        .limit(1)
        .get()

      if (res.data.length > 0) {
        const lastPayment = res.data[0]
        const timeDiff = new Date() - new Date(lastPayment.createTime)
        
        // 如果5分钟内同一订单有成功支付记录，认为是重复支付
        if (timeDiff < 5 * 60 * 1000) {
          return {
            isDuplicate: true,
            lastPayment: lastPayment,
            message: '检测到重复支付'
          }
        }
      }

      return {
        isDuplicate: false,
        message: '无重复支付'
      }
    } catch (error) {
      console.error('检查重复支付失败：', error)
      return {
        isDuplicate: false,
        message: '检查失败'
      }
    }
  }
}

module.exports = PaymentUtils