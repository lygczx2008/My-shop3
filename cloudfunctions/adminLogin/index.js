// 云函数入口文件
const cloud = require('wx-server-sdk')
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

/**
 * 管理员登录云函数
 * 用于获取用户OpenID进行管理员身份验证
 */
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  
  try {
    console.log('管理员登录请求，获取OpenID：', wxContext.OPENID)
    
    return {
      code: 200,
      message: '登录成功',
      openid: wxContext.OPENID
    }
  } catch (error) {
    console.error('管理员登录失败：', error)
    return {
      code: 500,
      message: '登录失败',
      error: error.message
    }
  }
}