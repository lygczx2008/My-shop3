/**
 * 微信支付配置
 * 根据环境自动切换配置
 */

const ENV = cloud.DYNAMIC_CURRENT_ENV || 'cloud1-5gx7973w470e3dad';

// 微信支付配置模板
const WECHAT_PAY_CONFIG = {
  // 生产环境配置（需要您在微信支付商户平台获取实际值）
  MCHID: process.env.WECHAT_PAY_MCHID || 'YOUR_MERCHANT_ID', // 商户号
  KEY: process.env.WECHAT_PAY_KEY || 'YOUR_API_KEY', // API密钥
  CERT_PATH: process.env.WECHAT_PAY_CERT_PATH || '/cert/apiclient_cert.pem', // 证书路径
  KEY_PATH: process.env.WECHAT_PAY_KEY_PATH || '/cert/apiclient_key.pem', // 私钥路径
  NOTIFY_URL: process.env.WECHAT_PAY_NOTIFY_URL || 'https://your-domain.com/payment/callback', // 支付回调地址
  
  // 小程序配置
  APPID: 'wx12e27e182728a1e6', // 您的小程序AppID
  
  // 云开发环境
  ENV_ID: ENV,
  
  // 支付接口地址
  API_URL: {
    PRODUCTION: 'https://api.mch.weixin.qq.com',
    SANDBOX: 'https://api.mch.weixin.qq.com/sandboxnew'
  }
};

// 支付宝支付配置模板
const ALIPAY_CONFIG = {
  // 生产环境配置（需要您在支付宝开放平台获取实际值）
  APP_ID: process.env.ALIPAY_APP_ID || 'YOUR_ALIPAY_APP_ID', // 支付宝应用ID
  PRIVATE_KEY: process.env.ALIPAY_PRIVATE_KEY || 'YOUR_PRIVATE_KEY', // 应用私钥
  PUBLIC_KEY: process.env.ALIPAY_PUBLIC_KEY || 'YOUR_PUBLIC_KEY', // 支付宝公钥
  
  // 回调地址
  NOTIFY_URL: process.env.ALIPAY_NOTIFY_URL || 'https://your-domain.com/alipay/callback',
  
  // 环境
  ENV: process.env.NODE_ENV === 'production' ? 'production' : 'development',
  
  // 网关地址
  GATEWAY_URL: {
    PRODUCTION: 'https://openapi.alipay.com/gateway.do',
    SANDBOX: 'https://openapi.alipaydev.com/gateway.do'
  }
};

// 数据库配置
const DB_CONFIG = {
  ENV_ID: ENV,
  COLLECTIONS: {
    PRODUCTS: 'products',
    ORDERS: 'orders', 
    USERS: 'users',
    CART: 'cart',
    ADDRESSES: 'addresses',
    PAYMENT_LOGS: 'paymentLogs',
    PAYMENT_ERRORS: 'paymentErrors',
    BANNERS: 'banners',
    REVIEWS: 'reviews'
  }
};

// 云函数配置
const CLOUD_FUNCTION_CONFIG = {
  TIMEOUT: 20000, // 20秒超时
  MEMORY_SIZE: 256, // 256MB内存
  RUNTIME: 'Nodejs18',
  
  // 环境变量
  ENV_VARS: {
    ENV_ID: ENV,
    NODE_ENV: 'production',
    // 微信支付环境变量（需要在云函数控制台设置）
    WECHAT_PAY_MCHID: process.env.WECHAT_PAY_MCHID || '',
    WECHAT_PAY_KEY: process.env.WECHAT_PAY_KEY || '',
    // 支付宝环境变量
    ALIPAY_APP_ID: process.env.ALIPAY_APP_ID || '',
    ALIPAY_PRIVATE_KEY: process.env.ALIPAY_PRIVATE_KEY || ''
  }
};

module.exports = {
  WECHAT_PAY_CONFIG,
  ALIPAY_CONFIG,
  DB_CONFIG,
  CLOUD_FUNCTION_CONFIG,
  ENV
};

// 导出配置检查函数
module.exports.checkConfig = function() {
  const missing = [];
  
  // 检查微信支付配置
  if (!WECHAT_PAY_CONFIG.MCHID || WECHAT_PAY_CONFIG.MCHID === 'YOUR_MERCHANT_ID') {
    missing.push('WECHAT_PAY_MCHID - 微信支付商户号未配置');
  }
  
  if (!WECHAT_PAY_CONFIG.KEY || WECHAT_PAY_CONFIG.KEY === 'YOUR_API_KEY') {
    missing.push('WECHAT_PAY_KEY - 微信支付API密钥未配置');
  }
  
  // 检查支付宝配置
  if (!ALIPAY_CONFIG.APP_ID || ALIPAY_CONFIG.APP_ID === 'YOUR_ALIPAY_APP_ID') {
    missing.push('ALIPAY_APP_ID - 支付宝应用ID未配置');
  }
  
  if (!ALIPAY_CONFIG.PRIVATE_KEY || ALIPAY_CONFIG.PRIVATE_KEY === 'YOUR_PRIVATE_KEY') {
    missing.push('ALIPAY_PRIVATE_KEY - 支付宝私钥未配置');
  }
  
  return {
    isComplete: missing.length === 0,
    missing,
    config: {
      env: ENV,
      appid: WECHAT_PAY_CONFIG.APPID
    }
  };
};