// 支付异常处理和错误恢复机制云函数
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()
const _ = db.command

// 配置参数
const RECOVERY_CONFIG = {
  maxRetryAttempts: 3,           // 最大重试次数
  retryInterval: 5000,           // 重试间隔（毫秒）
  timeoutThreshold: 300000,       // 超时阈值（5分钟）
  suspiciousAmountThreshold: 0.1,  // 可疑金额阈值（10%）
  errorThresholdPerHour: 10,      // 每小时错误阈值
  autoRecoveryEnabled: true        // 是否启用自动恢复
}

/**
 * 支付异常处理和恢复主函数
 * @param {Object} event 请求参数
 * @param {string} event.action 操作类型
 * @param {Object} event.data 请求数据
 */
exports.main = async (event, context) => {
  const { action, data } = event

  try {
    switch (action) {
      case 'handlePaymentError':
        return await handlePaymentError(data)
      case 'autoRecovery':
        return await autoRecovery(data)
      case 'retryFailedPayment':
        return await retryFailedPayment(data)
      case 'detectAnomalies':
        return await detectPaymentAnomalies(data)
      case 'investigateSuspiciousOrder':
        return await investigateSuspiciousOrder(data)
      case 'batchRecovery':
        return await batchRecovery(data)
      case 'healthCheck':
        return await paymentSystemHealthCheck(data)
      case 'generateRecoveryReport':
        return await generateRecoveryReport(data)
      default:
        throw new Error(`不支持的操作类型: ${action}`)
    }
  } catch (error) {
    console.error('支付异常处理失败:', error)
    
    // 记录系统级错误
    await logSystemError('paymentRecovery', action, data, error)
    
    return {
      code: 'ERROR',
      message: error.message,
      data: null
    }
  }
}

/**
 * 处理支付错误
 * @param {Object} errorData 错误数据
 */
async function handlePaymentError(errorData) {
  const {
    orderId,
    orderNo,
    errorType,
    errorMessage,
    errorDetails,
    paymentMethod,
    userId
  } = errorData

  try {
    // 1. 记录原始错误
    const errorRecord = await logPaymentError({
      orderId,
      orderNo,
      errorType,
      errorMessage,
      errorDetails,
      paymentMethod,
      userId,
      status: 'new'
    })

    // 2. 分析错误类型并决定处理策略
    const analysis = await analyzeError(errorRecord.id, errorData)

    // 3. 根据分析结果执行相应处理
    let recoveryResult
    switch (analysis.strategy) {
      case 'AUTO_RETRY':
        recoveryResult = await executeAutoRetry(errorRecord.id, errorData)
        break
      case 'MANUAL_INVESTIGATION':
        recoveryResult = await escalateToManualReview(errorRecord.id, errorData)
        break
      case 'AUTO_CANCEL':
        recoveryResult = await autoCancelOrder(errorRecord.id, errorData)
        break
      case 'WAIT_CALLBACK':
        recoveryResult = await waitForCallback(errorRecord.id, errorData)
        break
      default:
        recoveryResult = await escalateToManualReview(errorRecord.id, errorData)
    }

    // 4. 更新错误记录状态
    await updateErrorStatus(errorRecord.id, 'processed', recoveryResult)

    return {
      code: 'SUCCESS',
      message: '错误处理完成',
      data: {
        errorId: errorRecord.id,
        strategy: analysis.strategy,
        result: recoveryResult
      }
    }

  } catch (error) {
    console.error('处理支付错误失败:', error)
    throw error
  }
}

/**
 * 自动恢复
 * @param {Object} data 恢复数据
 */
async function autoRecovery(data) {
  const { 
    orderIds, 
    timeRange = 60, 
    paymentMethod, 
    errorTypes 
  } = data

  try {
    // 1. 查找需要恢复的错误订单
    const errors = await findRecoverableErrors(timeRange, paymentMethod, errorTypes)
    
    if (errors.length === 0) {
      return {
        code: 'SUCCESS',
        message: '没有需要恢复的错误',
        data: {
          totalErrors: 0,
          recoveredOrders: 0,
          failedRecoveries: 0
        }
      }
    }

    const results = {
      recovered: [],
      failed: [],
      skipped: []
    }

    // 2. 逐个处理错误
    for (const error of errors) {
      try {
        const recoveryResult = await processRecoveryForError(error)
        
        if (recoveryResult.success) {
          results.recovered.push({
            errorId: error._id,
            orderId: error.orderId,
            action: recoveryResult.action
          })
        } else {
          results.failed.push({
            errorId: error._id,
            orderId: error.orderId,
            reason: recoveryResult.reason
          })
        }
      } catch (error) {
        results.failed.push({
          errorId: error._id,
          orderId: error.orderId,
          reason: error.message
        })
      }

      // 添加延迟避免API限流
      await new Promise(resolve => setTimeout(resolve, 1000))
    }

    // 3. 生成恢复报告
    const report = await generateRecoveryReport(results)

    return {
      code: 'SUCCESS',
      message: '自动恢复完成',
      data: {
        totalErrors: errors.length,
        recoveredCount: results.recovered.length,
        failedCount: results.failed.length,
        skippedCount: results.skipped.length,
        results: results,
        report: report
      }
    }

  } catch (error) {
    console.error('自动恢复失败:', error)
    throw error
  }
}

/**
 * 重试失败的支付
 * @param {Object} retryData 重试数据
 */
async function retryFailedPayment(retryData) {
  const {
    orderId,
    orderNo,
    maxAttempts = RECOVERY_CONFIG.maxRetryAttempts
  } = retryData

  try {
    // 1. 查找订单和错误记录
    const [order, errorRecord] = await Promise.all([
      findOrder(orderId, orderNo),
      findLatestError(orderId, orderNo)
    ])

    if (!order) {
      throw new Error('订单不存在')
    }

    // 2. 检查重试次数限制
    if (errorRecord && errorRecord.retryCount >= maxAttempts) {
      throw new Error('超过最大重试次数')
    }

    // 3. 检查订单状态
    if (order.status === 'paid' || order.status === 'completed') {
      return {
        code: 'SUCCESS',
        message: '订单已完成支付，无需重试',
        data: {
          orderId: order._id,
          status: order.status
        }
      }
    }

    // 4. 执行重试
    const retryResult = await executePaymentRetry(order, errorRecord)

    // 5. 记录重试结果
    await logRetryAttempt(errorRecord ? errorRecord._id : null, retryResult)

    return {
      code: 'SUCCESS',
      message: '重试执行完成',
      data: retryResult
    }

  } catch (error) {
    console.error('重试失败支付失败:', error)
    throw error
  }
}

/**
 * 检测支付异常
 * @param {Object} data 检测数据
 */
async function detectPaymentAnomalies(data) {
  const { 
    timeRange = 24, 
    detectionTypes = ['amount', 'frequency', 'status'] 
  } = data

  try {
    const anomalies = []

    // 1. 检测金额异常
    if (detectionTypes.includes('amount')) {
      const amountAnomalies = await detectAmountAnomalies(timeRange)
      anomalies.push(...amountAnomalies)
    }

    // 2. 检测频率异常
    if (detectionTypes.includes('frequency')) {
      const frequencyAnomalies = await detectFrequencyAnomalies(timeRange)
      anomalies.push(...frequencyAnomalies)
    }

    // 3. 检测状态异常
    if (detectionTypes.includes('status')) {
      const statusAnomalies = await detectStatusAnomalies(timeRange)
      anomalies.push(...statusAnomalies)
    }

    // 4. 检测时间异常
    const timeAnomalies = await detectTimeAnomalies(timeRange)
    anomalies.push(...timeAnomalies)

    // 5. 分类和处理异常
    const classifiedAnomalies = await classifyAnomalies(anomalies)

    return {
      code: 'SUCCESS',
      message: '异常检测完成',
      data: {
        detectionTimeRange: timeRange,
        totalAnomalies: anomalies.length,
        classifiedAnomalies: classifiedAnomalies,
        details: anomalies
      }
    }

  } catch (error) {
    console.error('检测支付异常失败:', error)
    throw error
  }
}

/**
 * 调查可疑订单
 * @param {Object} data 调查数据
 */
async function investigateSuspiciousOrder(data) {
  const { orderId, orderNo } = data

  try {
    // 1. 查找订单
    const order = await findOrder(orderId, orderNo)
    if (!order) {
      throw new Error('订单不存在')
    }

    // 2. 收集调查数据
    const investigation = await collectInvestigationData(order)

    // 3. 分析可疑程度
    const analysis = await analyzeSuspiciousLevel(investigation)

    // 4. 生成调查报告
    const report = await generateInvestigationReport(order, investigation, analysis)

    // 5. 根据可疑程度执行相应动作
    let action = await executeSuspiciousOrderAction(order, analysis)

    // 6. 记录调查结果
    await saveInvestigationResult(orderId, investigation, analysis, action)

    return {
      code: 'SUCCESS',
      message: '调查完成',
      data: {
        orderId: order._id,
        orderNo: order.orderNo,
        suspiciousLevel: analysis.level,
        riskScore: analysis.riskScore,
        action: action,
        report: report
      }
    }

  } catch (error) {
    console.error('调查可疑订单失败:', error)
    throw error
  }
}

/**
 * 批量恢复
 * @param {Object} data 批量数据
 */
async function batchRecovery(data) {
  const { 
    batchType = 'errors',
    batchSize = 50,
    filters = {}
  } = data

  try {
    let results = []

    switch (batchType) {
      case 'errors':
        results = await batchRecoveryErrors(batchSize, filters)
        break
      case 'suspicious':
        results = await batchRecoverySuspicious(batchSize, filters)
        break
      case 'timeout':
        results = await batchRecoveryTimeout(batchSize, filters)
        break
      case 'callback':
        results = await batchRecoveryCallback(batchSize, filters)
        break
      default:
        throw new Error(`不支持的批量恢复类型: ${batchType}`)
    }

    return {
      code: 'SUCCESS',
      message: '批量恢复完成',
      data: results
    }

  } catch (error) {
    console.error('批量恢复失败:', error)
    throw error
  }
}

/**
 * 支付系统健康检查
 * @param {Object} data 检查数据
 */
async function paymentSystemHealthCheck(data) {
  const { checkTypes = ['api', 'database', 'callback', 'error_rate'] } = data

  try {
    const healthResults = {}

    // 1. API健康检查
    if (checkTypes.includes('api')) {
      healthResults.api = await checkAPIHealth()
    }

    // 2. 数据库健康检查
    if (checkTypes.includes('database')) {
      healthResults.database = await checkDatabaseHealth()
    }

    // 3. 回调健康检查
    if (checkTypes.includes('callback')) {
      healthResults.callback = await checkCallbackHealth()
    }

    // 4. 错误率检查
    if (checkTypes.includes('error_rate')) {
      healthResults.errorRate = await checkErrorRate()
    }

    // 5. 综合健康评分
    const overallHealth = calculateOverallHealth(healthResults)

    return {
      code: 'SUCCESS',
      message: '健康检查完成',
      data: {
        timestamp: new Date(),
        overallHealth: overallHealth,
        details: healthResults,
        recommendations: generateHealthRecommendations(healthResults)
      }
    }

  } catch (error) {
    console.error('支付系统健康检查失败:', error)
    throw error
  }
}

/**
 * 生成恢复报告
 * @param {Object} data 报告数据
 */
async function generateRecoveryReport(data) {
  try {
    const { 
      timeRange = 24, 
      format = 'summary' 
    } = data

    // 1. 收集数据
    const reportData = await collectReportData(timeRange)

    // 2. 生成统计信息
    const statistics = generateStatistics(reportData)

    // 3. 生成趋势分析
    const trends = generateTrends(reportData)

    // 4. 生成建议
    const recommendations = generateRecommendations(statistics, trends)

    const report = {
      timeRange: timeRange,
      generatedAt: new Date(),
      format: format,
      statistics: statistics,
      trends: trends,
      recommendations: recommendations,
      rawData: format === 'detailed' ? reportData : undefined
    }

    // 5. 保存报告
    await saveReport('recovery', report)

    return {
      code: 'SUCCESS',
      message: '报告生成完成',
      data: report
    }

  } catch (error) {
    console.error('生成恢复报告失败:', error)
    throw error
  }
}

/**
 * 分析错误
 * @param {string} errorId 错误ID
 * @param {Object} errorData 错误数据
 */
async function analyzeError(errorId, errorData) {
  try {
    const { errorType, errorMessage, paymentMethod } = errorData

    // 错误类型到处理策略的映射
    const strategyMap = {
      'NETWORK_TIMEOUT': 'AUTO_RETRY',
      'API_ERROR': 'AUTO_RETRY',
      'SIGNATURE_INVALID': 'MANUAL_INVESTIGATION',
      'AMOUNT_MISMATCH': 'MANUAL_INVESTIGATION',
      'ORDER_NOT_FOUND': 'AUTO_CANCEL',
      'PAYMENT_TIMEOUT': 'WAIT_CALLBACK',
      'USER_CANCEL': 'AUTO_CANCEL',
      'BALANCE_INSUFFICIENT': 'MANUAL_INVESTIGATION',
      'RISK_CONTROL': 'MANUAL_INVESTIGATION',
      'SYSTEM_MAINTENANCE': 'WAIT_CALLBACK'
    }

    const strategy = strategyMap[errorType] || 'MANUAL_INVESTIGATION'

    // 基于错误类型和历史数据调整策略
    const adjustedStrategy = await adjustStrategyBasedOnHistory(
      errorId, 
      strategy, 
      paymentMethod
    )

    return {
      originalStrategy: strategy,
      adjustedStrategy: adjustedStrategy,
      confidence: calculateStrategyConfidence(errorData),
      reasoning: generateStrategyReasoning(errorData, adjustedStrategy)
    }

  } catch (error) {
    console.error('分析错误失败:', error)
    return {
      adjustedStrategy: 'MANUAL_INVESTIGATION',
      confidence: 0.5,
      reasoning: '分析失败，默认人工处理'
    }
  }
}

/**
 * 执行自动重试
 * @param {string} errorId 错误ID
 * @param {Object} errorData 错误数据
 */
async function executeAutoRetry(errorId, errorData) {
  try {
    const { orderId, orderNo, paymentMethod } = errorData

    // 1. 检查重试次数
    const errorRecord = await db.collection('paymentErrors').doc(errorId).get()
    const retryCount = (errorRecord.data.retryCount || 0) + 1

    if (retryCount > RECOVERY_CONFIG.maxRetryAttempts) {
      return {
        success: false,
        action: 'exhausted_retries',
        reason: '超过最大重试次数'
      }
    }

    // 2. 更新重试次数
    await db.collection('paymentErrors').doc(errorId).update({
      data: {
        retryCount: retryCount,
        lastRetryTime: db.serverDate()
      }
    })

    // 3. 延迟后重试
    await new Promise(resolve => 
      setTimeout(resolve, RECOVERY_CONFIG.retryInterval * retryCount)
    )

    // 4. 调用重试支付函数
    const retryResult = await cloud.callFunction({
      name: 'paymentRecovery',
      data: {
        action: 'retryFailedPayment',
        data: {
          orderId,
          orderNo,
          maxAttempts: RECOVERY_CONFIG.maxRetryAttempts
        }
      }
    })

    return {
      success: true,
      action: 'auto_retry',
      retryCount: retryCount,
      result: retryResult.result
    }

  } catch (error) {
    console.error('执行自动重试失败:', error)
    return {
      success: false,
      action: 'retry_failed',
      reason: error.message
    }
  }
}

/**
 * 检测金额异常
 * @param {number} timeRange 时间范围（小时）
 */
async function detectAmountAnomalies(timeRange) {
  try {
    const startTime = new Date(Date.now() - timeRange * 60 * 60 * 1000)
    
    // 查询最近支付记录
    const paymentsRes = await db.collection('paymentLogs')
      .where({
        createTime: _.gte(startTime)
      })
      .get()

    const payments = paymentsRes.data
    const anomalies = []

    if (payments.length < 10) {
      return anomalies // 数据量太少，无法检测
    }

    // 计算统计信息
    const amounts = payments.map(p => parseFloat(p.amount))
    const mean = amounts.reduce((sum, amount) => sum + amount, 0) / amounts.length
    const stdDev = Math.sqrt(
      amounts.reduce((sum, amount) => sum + Math.pow(amount - mean, 2), 0) / amounts.length
    )

    // 检测异常值（超过2个标准差）
    payments.forEach(payment => {
      const amount = parseFloat(payment.amount)
      const zScore = Math.abs(amount - mean) / stdDev
      
      if (zScore > 2) {
        anomalies.push({
          type: 'amount_anomaly',
          orderId: payment.orderId,
          amount: amount,
          zScore: zScore,
          mean: mean,
          stdDev: stdDev,
          severity: zScore > 3 ? 'high' : 'medium'
        })
      }
    })

    return anomalies

  } catch (error) {
    console.error('检测金额异常失败:', error)
    return []
  }
}

/**
 * 计算总体健康评分
 * @param {Object} healthResults 健康检查结果
 */
function calculateOverallHealth(healthResults) {
  const scores = []

  if (healthResults.api) scores.push(healthResults.api.score)
  if (healthResults.database) scores.push(healthResults.database.score)
  if (healthResults.callback) scores.push(healthResults.callback.score)
  if (healthResults.errorRate) scores.push(healthResults.errorRate.score)

  if (scores.length === 0) return { score: 0, status: 'unknown' }

  const averageScore = scores.reduce((sum, score) => sum + score, 0) / scores.length

  let status = 'healthy'
  if (averageScore < 60) status = 'unhealthy'
  else if (averageScore < 80) status = 'warning'

  return {
    score: Math.round(averageScore),
    status: status,
    checks: scores.length
  }
}

/**
 * 辅助函数：记录支付错误
 */
async function logPaymentError(errorData) {
  try {
    return await db.collection('paymentErrors').add({
      data: {
        ...errorData,
        createTime: db.serverDate(),
        status: 'new'
      }
    })
  } catch (error) {
    console.error('记录支付错误失败:', error)
    throw error
  }
}

/**
 * 辅助函数：查找订单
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
 * 辅助函数：查找最新错误
 */
async function findLatestError(orderId, orderNo) {
  try {
    let query = db.collection('paymentErrors')
    
    if (orderId) {
      query = query.where({ orderId })
    } else if (orderNo) {
      query = query.where({ orderNo })
    } else {
      return null
    }

    const result = await query
      .orderBy('createTime', 'desc')
      .limit(1)
      .get()

    return result.data.length > 0 ? result.data[0] : null

  } catch (error) {
    console.error('查找最新错误失败:', error)
    return null
  }
}

/**
 * 辅助函数：记录系统错误
 */
async function logSystemError(module, action, data, error) {
  try {
    await db.collection('systemErrors').add({
      data: {
        module: module,
        action: action,
        requestData: data,
        errorMessage: error.message,
        errorStack: error.stack,
        createTime: db.serverDate()
      }
    })
  } catch (logError) {
    console.error('记录系统错误失败:', logError)
  }
}

// 其他辅助函数的简化实现...
async function updateErrorStatus(errorId, status, result) {
  return await db.collection('paymentErrors').doc(errorId).update({
    data: { status, result, updateTime: db.serverDate() }
  })
}

async function executePaymentRetry(order, errorRecord) {
  // 简化实现
  return {
    success: true,
    action: 'payment_retried',
    orderId: order._id
  }
}

async function escalateToManualReview(errorId, errorData) {
  return {
    success: true,
    action: 'escalated_to_manual',
    errorId: errorId
  }
}

async function autoCancelOrder(errorId, errorData) {
  return {
    success: true,
    action: 'auto_cancelled',
    errorId: errorId
  }
}

async function waitForCallback(errorId, errorData) {
  return {
    success: true,
    action: 'waiting_callback',
    errorId: errorId
  }
}

function calculateStrategyConfidence(errorData) {
  return 0.8
}

function generateStrategyReasoning(errorData, strategy) {
  return `基于错误类型 ${errorData.errorType} 选择策略 ${strategy}`
}

async function adjustStrategyBasedOnHistory(errorId, strategy, paymentMethod) {
  return strategy
}

async function findRecoverableErrors(timeRange, paymentMethod, errorTypes) {
  return []
}

async function processRecoveryForError(error) {
  return { success: true, action: 'recovered' }
}

async function logRetryAttempt(errorId, result) {
  console.log('重试结果:', result)
}

async function detectFrequencyAnomalies(timeRange) { return [] }
async function detectStatusAnomalies(timeRange) { return [] }
async function detectTimeAnomalies(timeRange) { return [] }
async function classifyAnomalies(anomalies) { return anomalies }
async function collectInvestigationData(order) { return {} }
async function analyzeSuspiciousLevel(investigation) { return { level: 'low', riskScore: 20 } }
async function generateInvestigationReport(order, investigation, analysis) { return {} }
async function executeSuspiciousOrderAction(order, analysis) { return { action: 'monitor' } }
async function saveInvestigationResult(orderId, investigation, analysis, action) { }
async function batchRecoveryErrors(batchSize, filters) { return {} }
async function batchRecoverySuspicious(batchSize, filters) { return {} }
async function batchRecoveryTimeout(batchSize, filters) { return {} }
async function batchRecoveryCallback(batchSize, filters) { return {} }
async function checkAPIHealth() { return { score: 95, status: 'healthy' } }
async function checkDatabaseHealth() { return { score: 90, status: 'healthy' } }
async function checkCallbackHealth() { return { score: 85, status: 'healthy' } }
async function checkErrorRate() { return { score: 92, status: 'healthy' } }
function generateHealthRecommendations(healthResults) { return [] }
async function collectReportData(timeRange) { return {} }
function generateStatistics(reportData) { return {} }
function generateTrends(reportData) { return {} }
function generateRecommendations(statistics, trends) { return [] }
async function saveReport(type, report) { }