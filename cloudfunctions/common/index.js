/**
 * 通用工具云函数
 * 提供通用工具接口
 */

const cloud = require('wx-server-sdk');

// 初始化云开发环境
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

/**
 * 通用工具主入口
 */
exports.main = async (event, context) => {
  const { action, ...data } = event;
  const wxContext = cloud.getWXContext();

  try {
    switch (action) {
      case 'getOpenId':
        return await getOpenId(wxContext);
      case 'generateId':
        return await generateId(data);
      case 'validateParams':
        return await validateParams(data);
      default:
        return {
          success: false,
          message: '无效的操作类型'
        };
    }
  } catch (error) {
    console.error('通用工具云函数错误:', error);
    return {
      success: false,
      message: '服务器内部错误',
      error: error.message
    };
  }
};

/**
 * 获取当前用户OpenID
 * @param {Object} wxContext 微信上下文
 * @returns {Object} OpenID信息
 */
async function getOpenId(wxContext) {
  return {
    success: true,
    openid: wxContext.OPENID
  };
}

/**
 * 生成唯一ID
 * @param {Object} data 生成参数
 * @returns {Object} 生成的唯一ID
 */
async function generateId(data) {
  const { prefix = 'id' } = data;
  
  // 生成唯一ID：前缀 + 时间戳 + 随机字符串
  const id = `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  return {
    success: true,
    id
  };
}

/**
 * 参数验证工具
 * @param {Object} data 验证参数
 * @returns {Object} 验证结果
 */
async function validateParams(data) {
  const { params, rules } = data;
  
  if (!params || !rules) {
    return {
      success: false,
      message: '缺少验证参数或验证规则'
    };
  }
  
  // 验证规则
  const validateRules = {
    required: (value) => {
      if (Array.isArray(value)) {
        return value.length > 0;
      }
      return value !== undefined && value !== null && value !== '';
    },
    string: (value) => {
      return typeof value === 'string';
    },
    number: (value) => {
      return typeof value === 'number' && !isNaN(value);
    },
    array: (value) => {
      return Array.isArray(value);
    },
    phone: (value) => {
      return /^1[3-9]\d{9}$/.test(value);
    },
    email: (value) => {
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
    }
  };
  
  // 执行验证
  for (const [key, rule] of Object.entries(rules)) {
    const value = params[key];
    
    // 验证规则数组
    const ruleArray = Array.isArray(rule) ? rule : [rule];
    
    for (const r of ruleArray) {
      if (typeof r === 'string') {
        if (!validateRules[r](value)) {
          return {
            success: false,
            message: `${key}验证失败：${getRuleMessage(r)}`
          };
        }
      } else if (typeof r === 'object') {
        // 支持自定义验证规则
        if (r.required && !validateRules.required(value)) {
          return {
            success: false,
            message: `${key}不能为空`
          };
        }
        
        if (value !== undefined && value !== null && value !== '' && r.type) {
          if (!validateRules[r.type](value)) {
            return {
              success: false,
              message: `${key}类型错误：${getRuleMessage(r.type)}`
            };
          }
        }
        
        if (value !== undefined && value !== null && value !== '' && r.custom) {
          // 自定义验证函数，这里只支持简单的正则验证
          if (r.custom instanceof RegExp && !r.custom.test(value)) {
            return {
              success: false,
              message: `${key}验证失败`
            };
          }
        }
      }
    }
  }
  
  return {
    success: true,
    message: '验证通过'
  };
}

/**
 * 获取验证规则的提示信息
 * @param {string} rule 验证规则
 * @returns {string} 提示信息
 */
function getRuleMessage(rule) {
  const messages = {
    required: '不能为空',
    string: '必须是字符串',
    number: '必须是数字',
    array: '必须是数组',
    phone: '手机号格式错误',
    email: '邮箱格式错误'
  };
  
  return messages[rule] || '验证失败';
}
