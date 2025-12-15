/**
 * 云函数权限配置优化脚本
 * 用于统一优化所有云函数的数据库访问权限
 */

const fs = require('fs');
const path = require('path');

// 标准权限配置模板
const STANDARD_PERMISSIONS = {
  // 商品管理权限
  goodsManager: {
    db: [
      {
        resource: "products",
        actions: ["collection.add", "collection.get", "collection.update", "collection.count", "collection.remove"]
      }
    ]
  },
  
  // 订单管理权限
  orderManager: {
    db: [
      {
        resource: "orders", 
        actions: ["collection.add", "collection.get", "collection.update", "collection.count", "collection.remove"]
      },
      {
        resource: "paymentLogs",
        actions: ["collection.add", "collection.get", "collection.count"]
      },
      {
        resource: "paymentErrors", 
        actions: ["collection.add", "collection.get", "collection.update"]
      }
    ]
  },
  
  // 用户管理权限
  userManager: {
    db: [
      {
        resource: "users",
        actions: ["collection.add", "collection.get", "collection.update", "collection.count"]
      },
      {
        resource: "addresses",
        actions: ["collection.add", "collection.get", "collection.update", "collection.count", "collection.remove"]
      }
    ]
  },
  
  // 支付相关权限
  wechatPayment: {
    db: [
      {
        resource: "orders",
        actions: ["collection.add", "collection.get", "collection.update"]
      },
      {
        resource: "paymentLogs", 
        actions: ["collection.add", "collection.get"]
      },
      {
        resource: "paymentErrors",
        actions: ["collection.add", "collection.get"]
      }
    ],
    openapi: [
      "wx.cloud.callFunction"
    ]
  },
  
  alipayPayment: {
    db: [
      {
        resource: "orders",
        actions: ["collection.add", "collection.get", "collection.update"] 
      },
      {
        resource: "paymentLogs",
        actions: ["collection.add", "collection.get"]
      }
    ]
  },
  
  // 支付回调权限
  paymentCallbackEnhanced: {
    db: [
      {
        resource: "orders",
        actions: ["collection.get", "collection.update"]
      },
      {
        resource: "paymentLogs", 
        actions: ["collection.add", "collection.get"]
      }
    ]
  },
  
  // 创建订单权限
  createOrder: {
    db: [
      {
        resource: "orders",
        actions: ["collection.add", "collection.get"]
      },
      {
        resource: "products",
        actions: ["collection.get", "collection.count"]
      },
      {
        resource: "cart", 
        actions: ["collection.get", "collection.remove"]
      },
      {
        resource: "users",
        actions: ["collection.get"]
      }
    ]
  },
  
  // 支付同步权限
  paymentSync: {
    db: [
      {
        resource: "orders",
        actions: ["collection.get", "collection.update"]
      },
      {
        resource: "paymentLogs",
        actions: ["collection.add", "collection.get"]
      }
    ]
  },
  
  // 支付错误恢复权限
  paymentRecovery: {
    db: [
      {
        resource: "paymentErrors",
        actions: ["collection.add", "collection.get", "collection.update"]
      },
      {
        resource: "orders",
        actions: ["collection.get", "collection.update"]
      }
    ]
  },
  
  // 测试连接权限
  testConnection: {
    db: [
      {
        resource: "_connection_test",
        actions: ["collection.add", "collection.get", "collection.count"]
      }
    ]
  },
  
  // 数据库初始化权限
  initDatabase: {
    db: [
      {
        resource: "*",
        actions: ["collection.add", "collection.get", "collection.count"]
      }
    ]
  },
  
  // 购物车权限
  cart: {
    db: [
      {
        resource: "cart",
        actions: ["collection.add", "collection.get", "collection.update", "collection.remove", "collection.count"]
      },
      {
        resource: "products",
        actions: ["collection.get"]
      }
    ]
  },
  
  // 通用支付权限
  pay: {
    db: [
      {
        resource: "orders",
        actions: ["collection.add", "collection.get", "collection.update"]
      },
      {
        resource: "paymentLogs",
        actions: ["collection.add", "collection.get"]
      }
    ]
  }
};

/**
 * 更新单个云函数的权限配置
 */
function updateFunctionPermissions(functionName) {
  const configPath = path.join(__dirname, 'cloudfunctions', functionName, 'config.json');
  
  try {
    let config = {};
    
    // 读取现有配置
    if (fs.existsSync(configPath)) {
      const configContent = fs.readFileSync(configPath, 'utf8');
      config = JSON.parse(configContent);
    }
    
    // 应用标准权限
    const standardPerms = STANDARD_PERMISSIONS[functionName];
    if (standardPerms) {
      config.permissions = {
        openapi: standardPerms.openapi || [],
        db: standardPerms.db || []
      };
      
      // 写入新配置
      fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
      console.log(`✅ 更新 ${functionName} 权限配置`);
      return true;
    } else {
      console.log(`⚠️ ${functionName} 没有标准权限配置`);
      return false;
    }
    
  } catch (error) {
    console.error(`❌ 更新 ${functionName} 权限配置失败:`, error.message);
    return false;
  }
}

/**
 * 批量更新所有云函数权限
 */
function updateAllPermissions() {
  console.log('🔧 开始优化云函数权限配置...\n');
  
  const functionsDir = path.join(__dirname, 'cloudfunctions');
  
  if (!fs.existsSync(functionsDir)) {
    console.error('❌ cloudfunctions 目录不存在');
    return;
  }
  
  // 获取所有云函数目录
  const functionNames = fs.readdirSync(functionsDir)
    .filter(name => {
      const funcPath = path.join(functionsDir, name);
      return fs.statSync(funcPath).isDirectory();
    })
    .filter(name => !['common', 'node_modules'].includes(name));
  
  console.log(`📋 发现 ${functionNames.length} 个云函数目录`);
  
  let successCount = 0;
  let failCount = 0;
  
  // 逐个更新权限
  for (const functionName of functionNames) {
    if (updateFunctionPermissions(functionName)) {
      successCount++;
    } else {
      failCount++;
    }
  }
  
  console.log('\n📊 权限优化结果:');
  console.log(`   ✅ 成功: ${successCount} 个`);
  console.log(`   ❌ 失败: ${failCount} 个`);
  
  // 生成权限检查报告
  generatePermissionReport();
}

/**
 * 生成权限检查报告
 */
function generatePermissionReport() {
  console.log('\n📋 权限配置报告:');
  
  Object.entries(STANDARD_PERMISSIONS).forEach(([funcName, perms]) => {
    console.log(`\n📦 ${funcName}:`);
    
    if (perms.db && perms.db.length > 0) {
      console.log('   📊 数据库权限:');
      perms.db.forEach(dbPerm => {
        const resource = dbPerm.resource === '*' ? '所有集合' : dbPerm.resource;
        const actions = dbPerm.actions.join(', ');
        console.log(`      - ${resource}: ${actions}`);
      });
    }
    
    if (perms.openapi && perms.openapi.length > 0) {
      console.log('   🌐 开放接口权限:');
      perms.openapi.forEach(api => {
        console.log(`      - ${api}`);
      });
    }
  });
  
  console.log('\n💡 权限说明:');
  console.log('   collection.add - 添加数据权限');
  console.log('   collection.get - 读取数据权限'); 
  console.log('   collection.update - 更新数据权限');
  console.log('   collection.remove - 删除数据权限');
  console.log('   collection.count - 计数权限');
}

/**
 * 检查权限配置一致性
 */
function checkPermissionConsistency() {
  console.log('\n🔍 检查权限配置一致性...');
  
  const inconsistencies = [];
  
  // 检查所有云函数是否有config.json
  const functionsDir = path.join(__dirname, 'cloudfunctions');
  const functionNames = fs.readdirSync(functionsDir)
    .filter(name => {
      const funcPath = path.join(functionsDir, name);
      return fs.statSync(funcPath).isDirectory();
    })
    .filter(name => !['common', 'node_modules'].includes(name));
  
  for (const funcName of functionNames) {
    const configPath = path.join(functionsDir, funcName, 'config.json');
    
    if (!fs.existsSync(configPath)) {
      inconsistencies.push({
        type: 'missing_config',
        function: funcName,
        message: '缺少config.json文件'
      });
    } else {
      try {
        const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
        
        if (!config.permissions) {
          inconsistencies.push({
            type: 'missing_permissions',
            function: funcName,
            message: 'config.json中缺少permissions配置'
          });
        }
      } catch (error) {
        inconsistencies.push({
          type: 'invalid_config',
          function: funcName,
          message: `config.json格式错误: ${error.message}`
        });
      }
    }
  }
  
  if (inconsistencies.length > 0) {
    console.log('⚠️ 发现权限配置问题:');
    inconsistencies.forEach(issue => {
      console.log(`   ${issue.function}: ${issue.message}`);
    });
  } else {
    console.log('✅ 所有云函数权限配置正常');
  }
}

// 主执行函数
function main() {
  updateAllPermissions();
  checkPermissionConsistency();
}

// 导出函数
module.exports = {
  updateFunctionPermissions,
  updateAllPermissions,
  generatePermissionReport,
  checkPermissionConsistency,
  STANDARD_PERMISSIONS
};

// 如果直接运行此文件
if (require.main === module) {
  main();
}

console.log('\n💡 使用方法:');
console.log('1. 在微信开发者工具中右键点击cloudfunctions文件夹');
console.log('2. 选择"在终端中打开"');
console.log('3. 运行: node optimizePermissions.js');
console.log('4. 重新部署云函数以应用新权限');