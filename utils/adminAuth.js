// adminAuth.js - Admin authentication utility

// Admin openid whitelist - Replace with your actual admin openids
const ADMIN_WHITELIST = [
  'admin_openid_1', // Replace with real admin openid
  'admin_openid_2'  // Add more admin openids as needed
];

/**
 * Check if user is admin based on openid
 * @param {string} openid - User openid
 * @returns {boolean} - Whether user is admin
 */
export function isAdmin(openid) {
  return ADMIN_WHITELIST.includes(openid);
}

/**
 * Get user openid and check admin status
 * @returns {Promise<{isAdmin: boolean, openid: string}>}
 */
export async function checkAdminAuth() {
  try {
    // 开发环境标志：设置为true可跳过真实云函数调用，使用模拟数据
    const IS_DEV_ENV = true; // 在生产环境中应设置为false
    
    if (IS_DEV_ENV) {
      // 开发环境：直接返回模拟的管理员openid
      console.log('开发环境：使用模拟管理员openid');
      const mockOpenid = 'admin_openid_1';
      const adminStatus = isAdmin(mockOpenid);
      return {
        isAdmin: adminStatus,
        openid: mockOpenid
      };
    }
    
    // 生产环境：调用真实云函数
    if (!wx.cloud) {
      console.error('云开发不可用，请检查基础库版本');
      return {
        isAdmin: false,
        openid: ''
      };
    }
    
    // 注意：真实环境下可能需要调整云函数调用参数
    // 以下代码在真实环境中需要根据实际情况调整
    const callResult = await wx.cloud.callFunction({
      name: 'login',
      data: {}
    });
    
    // 兼容不同返回格式
    const openid = callResult?.result?.openid || callResult?.result?.OPENID || '';
    const adminStatus = isAdmin(openid);
    
    return {
      isAdmin: adminStatus,
      openid: openid
    };
  } catch (error) {
    console.error('Admin auth check error:', error);
    
    // 错误处理：在任何环境下失败时，返回模拟openid用于开发测试
    console.warn('认证失败，使用模拟openid进行测试');
    const mockOpenid = 'admin_openid_1';
    
    return {
      isAdmin: isAdmin(mockOpenid),
      openid: mockOpenid
    };
  }
}

/**
 * Admin authentication middleware for pages
 * @param {Page} pageInstance - Page instance
 * @returns {Promise<boolean>} - Whether authentication passed
 */
export async function adminAuthMiddleware(pageInstance) {
  try {
    wx.showLoading({
      title: '验证身份中...',
      mask: true
    });
    
    const authResult = await checkAdminAuth();
    
    wx.hideLoading();
    
    if (!authResult.isAdmin) {
      wx.showModal({
        title: '权限不足',
        content: '您不是管理员，无法访问此页面',
        showCancel: false,
        success: () => {
          // Redirect to home page
          wx.switchTab({
            url: '/pages/index/index'
          });
        }
      });
      return false;
    }
    
    return true;
  } catch (error) {
    wx.hideLoading();
    console.error('Admin auth middleware error:', error);
    wx.showModal({
      title: '认证失败',
      content: '管理员身份验证失败，请稍后重试',
      showCancel: false,
      success: () => {
        wx.switchTab({
          url: '/pages/index/index'
        });
      }
    });
    return false;
  }
}