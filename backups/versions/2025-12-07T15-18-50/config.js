/**
 * 云开发环境变量配置
 * 环境ID: cloud1-5gx7973w470e3dad
 */

const ENV = {
  // 基础配置
  ENV_ID: 'cloud1-5gx7973w470e3dad',
  NODE_ENV: 'production',
  REGION: 'ap-shanghai',
  
  // 微信小程序配置
  WECHAT: {
    APP_ID: 'wx12e27e182728a1e6',
    MCH_ID: process.env.WECHAT_MCH_ID || 'YOUR_MCH_ID', // 需要配置
    API_KEY: process.env.WECHAT_API_KEY || 'YOUR_API_KEY', // 需要配置
    API_SECRET: process.env.WECHAT_API_SECRET || 'YOUR_API_SECRET', // 需要配置
    CERT_PATH: 'cert/apiclient_cert.pem',
    KEY_PATH: 'cert/apiclient_key.pem'
  },
  
  // 支付宝配置
  ALIPAY: {
    APP_ID: process.env.ALIPAY_APP_ID || 'YOUR_ALIPAY_APP_ID', // 需要配置
    PRIVATE_KEY: process.env.ALIPAY_PRIVATE_KEY || 'YOUR_ALIPAY_PRIVATE_KEY', // 需要配置
    PUBLIC_KEY: process.env.ALIPAY_PUBLIC_KEY || 'YOUR_ALIPAY_PUBLIC_KEY', // 需要配置
    GATEWAY_URL: 'https://openapi.alipay.com/gateway.do'
  },
  
  // 数据库配置
  DATABASE: {
    GOODS_COLLECTION: 'goods',
    ORDERS_COLLECTION: 'orders',
    USERS_COLLECTION: 'userInfo',
    PAYMENT_LOGS_COLLECTION: 'paymentLogs',
    PAYMENT_TOKENS_COLLECTION: 'paymentTokens',
    ERROR_LOGS_COLLECTION: 'errorLogs'
  },
  
  // 存储配置
  STORAGE: {
    UPLOAD_PATH: 'user-uploads/',
    MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
    ALLOWED_TYPES: ['jpg', 'jpeg', 'png', 'gif', 'pdf', 'doc', 'docx']
  },
  
  // 安全配置
  SECURITY: {
    JWT_SECRET: process.env.JWT_SECRET || 'your_jwt_secret_key_change_in_production',
    TOKEN_EXPIRE: 3600, // 1小时
    PAYMENT_TOKEN_EXPIRE: 900, // 15分钟
    RATE_LIMIT_WINDOW: 60000, // 1分钟
    RATE_LIMIT_MAX: 100 // 每分钟最大请求数
  },
  
  // 业务配置
  BUSINESS: {
    FREE_SHIPPING_AMOUNT: 99,
    SHIPPING_FEE: 10,
    ORDER_TIMEOUT: 1800000, // 30分钟
    PAYMENT_TIMEOUT: 900000, // 15分钟
    MAX_RETRY_TIMES: 3,
    RETRY_INTERVAL: 2000
  },
  
  // 日志配置
  LOG: {
    LEVEL: process.env.LOG_LEVEL || 'info',
    MAX_LOG_SIZE: 100 * 1024, // 100KB
    LOG_RETENTION: 7 // 保留7天
  },
  
  // 缓存配置
  CACHE: {
    ENABLED: true,
    TTL: 300, // 5分钟
    MAX_SIZE: 1000
  }
};

// 开发环境覆盖配置
if (process.env.NODE_ENV === 'development') {
  Object.assign(ENV, {
    LOG: { ...ENV.LOG, LEVEL: 'debug' },
    SECURITY: { ...ENV.SECURITY, TOKEN_EXPIRE: 86400 } // 开发环境token更长时间
  });
}

// 测试环境覆盖配置
if (process.env.NODE_ENV === 'test') {
  Object.assign(ENV, {
    LOG: { ...ENV.LOG, LEVEL: 'debug' },
    SECURITY: { ...ENV.SECURITY, TOKEN_EXPIRE: 86400 }
  });
}

module.exports = ENV;