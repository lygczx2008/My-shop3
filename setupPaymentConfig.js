/**
 * 微信支付环境变量配置指南
 * 
 * 使用说明：
 * 1. 在微信支付商户平台获取以下信息
 * 2. 在云开发控制台设置环境变量
 * 3. 部署相关云函数
 */

const WECHAT_PAY_REQUIRED_VARS = {
  // 必需的环境变量
  WECHAT_PAY_MCHID: {
    description: '微信支付商户号',
    example: '1234567890',
    source: '微信支付商户平台 - 账户中心 - 商户信息'
  },
  
  WECHAT_PAY_KEY: {
    description: '微信支付API密钥',
    example: 'your32characterapikey1234567890ab',
    source: '微信支付商户平台 - 账户中心 - API安全'
  },
  
  WECHAT_PAY_CERT_PATH: {
    description: '微信支付证书路径（如需要）',
    example: '/cert/apiclient_cert.pem',
    source: '微信支付商户平台 - 账户中心 - API安全 - 下载证书'
  },
  
  WECHAT_NOTIFY_URL: {
    description: '支付结果通知URL',
    example: 'https://your-domain.com/api/payment/wechat/callback',
    source: '项目部署后的回调地址'
  }
};

const ALIPAY_REQUIRED_VARS = {
  // 支付宝环境变量
  ALIPAY_APP_ID: {
    description: '支付宝应用ID',
    example: '2021001234567890',
    source: '支付宝开放平台 - 应用详情'
  },
  
  ALIPAY_PRIVATE_KEY: {
    description: '应用私钥',
    example: 'MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC...',
    source: '支付宝开放平台 - 应用详情 - 密钥管理'
  },
  
  ALIPAY_PUBLIC_KEY: {
    description: '支付宝公钥',
    example: 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAv...',
    source: '支付宝开放平台 - 应用详情 - 密钥管理'
  }
};

// 云函数环境变量配置模板
const CLOUD_FUNCTIONS_CONFIG = {
  wechatPayment: {
    required_vars: ['WECHAT_PAY_MCHID', 'WECHAT_PAY_KEY'],
    optional_vars: ['WECHAT_NOTIFY_URL', 'WECHAT_PAY_CERT_PATH'],
    timeout: 30,
    memory: 512
  },
  
  alipayPayment: {
    required_vars: ['ALIPAY_APP_ID', 'ALIPAY_PRIVATE_KEY'],
    optional_vars: ['ALIPAY_PUBLIC_KEY'],
    timeout: 30,
    memory: 512
  },
  
  paymentCallbackEnhanced: {
    required_vars: [],
    optional_vars: ['WECHAT_NOTIFY_URL'],
    timeout: 30,
    memory: 512
  }
};

// 配置检查函数
function checkPaymentConfig() {
  console.log('🔍 检查支付配置状态...\n');
  
  console.log('📋 微信支付必需配置：');
  Object.entries(WECHAT_PAY_REQUIRED_VARS).forEach(([key, config]) => {
    console.log(`  ${key}:`);
    console.log(`    描述: ${config.description}`);
    console.log(`    获取方式: ${config.source}`);
    console.log(`    示例: ${config.example}\n`);
  });
  
  console.log('📋 支付宝支付必需配置：');
  Object.entries(ALIPAY_REQUIRED_VARS).forEach(([key, config]) => {
    console.log(`  ${key}:`);
    console.log(`    描述: ${config.description}`);
    console.log(`    获取方式: ${config.source}`);
    console.log(`    示例: ${config.example}\n`);
  });
  
  console.log('⚙️ 云函数配置要求：');
  Object.entries(CLOUD_FUNCTIONS_CONFIG).forEach(([funcName, config]) => {
    console.log(`  ${funcName}:`);
    console.log(`    超时时间: ${config.timeout}秒`);
    console.log(`    内存大小: ${config.memory}MB`);
    console.log(`    必需变量: ${config.required_vars.join(', ')}`);
    console.log(`    可选变量: ${config.optional_vars.join(', ')}\n`);
  });
}

// 生成环境变量设置命令
function generateEnvCommands() {
  console.log('🚀 生成环境变量设置命令...\n');
  
  // 微信支付命令
  console.log('💰 微信支付环境变量设置：');
  Object.keys(WECHAT_PAY_REQUIRED_VARS).forEach(varName => {
    console.log(`export ${varName}="您的实际值"`);
  });
  
  console.log('\n📱 支付宝支付环境变量设置：');
  Object.keys(ALIPAY_REQUIRED_VARS).forEach(varName => {
    console.log(`export ${varName}="您的实际值"`);
  });
}

// 配置验证函数
function validatePaymentConfig(currentEnv = {}) {
  const warnings = [];
  const errors = [];
  
  // 检查微信支付配置
  const wechatRequired = ['WECHAT_PAY_MCHID', 'WECHAT_PAY_KEY'];
  wechatRequired.forEach(varName => {
    if (!currentEnv[varName] || currentEnv[varName] === '') {
      errors.push(`缺少微信支付必需配置: ${varName}`);
    }
  });
  
  // 检查支付宝配置
  const alipayRequired = ['ALIPAY_APP_ID', 'ALIPAY_PRIVATE_KEY'];
  alipayRequired.forEach(varName => {
    if (!currentEnv[varName] || currentEnv[varName] === '') {
      warnings.push(`缺少支付宝配置: ${varName}（如不需要支付宝支付可忽略）`);
    }
  });
  
  return { warnings, errors };
}

module.exports = {
  WECHAT_PAY_REQUIRED_VARS,
  ALIPAY_REQUIRED_VARS,
  CLOUD_FUNCTIONS_CONFIG,
  checkPaymentConfig,
  generateEnvCommands,
  validatePaymentConfig
};

// 如果直接运行此文件，显示配置信息
if (require.main === module) {
  checkPaymentConfig();
}