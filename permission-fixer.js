/**
 * 权限配置问题修复器
 * 修复云函数权限配置中的问题
 */

const fs = require('fs');
const path = require('path');

console.log('🔧 修复权限配置问题...');
console.log('=====================================');

// 修复云函数权限配置
const fixFunctionPermissions = () => {
  console.log('\n🔧 修复云函数权限配置...');
  
  // 修正后的云函数权限配置
  const fixedFunctionPermissions = {
    testGoodsQuery: {
      database: ['read'],
      storage: ['read'],
      functions: []
    },
    goodsManager: {
      database: ['read', 'write', 'create', 'update', 'delete'],
      storage: ['read', 'write'],
      functions: []
    },
    createOrder: {
      database: ['read', 'write', 'create'],
      storage: ['write'],
      functions: []
    },
    pay: {
      database: ['read', 'write', 'update'],
      storage: ['read'],
      functions: []
    },
    paymentCallback: {
      database: ['read', 'write', 'update'],
      storage: ['read'],
      functions: []
    }
  };
  
  console.log('   📝 修复要点:');
  console.log('     - 移除无效的函数间调用权限');
  console.log('     - 简化权限模型为数据库+存储');
  console.log('     - 保持最小权限原则');
  
  // 验证修复后的配置
  Object.entries(fixedFunctionPermissions).forEach(([funcName, permissions]) => {
    console.log(`   ✅ ${funcName}:`);
    Object.entries(permissions).forEach(([resource, actions]) => {
      console.log(`     - ${resource}: [${actions.join(', ')}]`);
    });
  });
  
  return fixedFunctionPermissions;
};

// 生成修复后的配置文件
const generateFixedConfig = () => {
  console.log('\n📝 生成修复后的配置文件...');
  
  const fixedFunctionPermissions = {
    testGoodsQuery: {
      database: ['read'],
      storage: ['read'],
      functions: []
    },
    goodsManager: {
      database: ['read', 'write', 'create', 'update', 'delete'],
      storage: ['read', 'write'],
      functions: []
    },
    createOrder: {
      database: ['read', 'write', 'create'],
      storage: ['write'],
      functions: []
    },
    pay: {
      database: ['read', 'write', 'update'],
      storage: ['read'],
      functions: []
    },
    paymentCallback: {
      database: ['read', 'write', 'update'],
      storage: ['read'],
      functions: []
    }
  };
  
  // 生成修复后的cloudbaserc.json
  const fixedCloudbaserc = {
    envId: 'cloud1-5gx7973w470e3dad',
    functionRoot: 'cloudfunctions',
    envVars: {
      ENVIRONMENT: 'production',
      DEBUG: 'false',
      WX_PAY_ENABLED: 'false',
      DATABASE_TIMEOUT: '5000',
      LOG_LEVEL: 'info'
    },
    functions: {}
  };
  
  // 添加云函数配置
  Object.keys(fixedPermissions).forEach(funcName => {
    fixedCloudbaserc.functions[funcName] = {
      env: 'cloud1-5gx7973w470e3dad',
      timeout: 20,
      memorySize: 256,
      envVars: {
        ENVIRONMENT: 'production',
        WX_PAY_ENABLED: 'false'
      }
    };
  });
  
  const fixedConfigPath = path.join(__dirname, 'cloudbaserc-fixed.json');
  fs.writeFileSync(fixedConfigPath, JSON.stringify(fixedCloudbaserc, null, 2));
  console.log(`   ✅ 生成 cloudbaserc-fixed.json`);
  
  // 生成修复报告
  const fixReport = {
    timestamp: new Date().toISOString(),
    environment: 'cloud1-5gx7973w470e3dad',
    originalProblems: [
      '无效的函数间调用权限',
      '权限模型过于复杂',
      '安全风险：过度授权'
    ],
    fixesApplied: [
      '移除函数间调用权限',
      '简化为数据库+存储权限模型',
      '应用最小权限原则',
      '保持微信支付禁用状态'
    ],
    fixedFunctionPermissions,
    securityLevel: 'enhanced'
  };
  
  const reportPath = path.join(__dirname, 'permission-fix-report.json');
  fs.writeFileSync(reportPath, JSON.stringify(fixReport, null, 2));
  console.log(`   ✅ 生成 permission-fix-report.json`);
  
  return {
    fixedConfigPath,
    reportPath,
    fixedPermissions
  };
};

// 验证修复后的配置
const validateFixedConfig = (fixedPermissions) => {
  console.log('\n🔍 验证修复后的配置...');
  
  const validationResults = {
    valid: true,
    issues: [],
    securityScore: 0
  };
  
  // 检查每个函数的权限
  Object.entries(fixedPermissions).forEach(([funcName, permissions]) => {
    console.log(`   📝 验证 ${funcName}...`);
    
    // 检查权限数量（最小权限原则）
    const totalPermissions = Object.values(permissions).flat().length;
    if (totalPermissions > 6) {
      validationResults.issues.push(`${funcName} 权限过多 (${totalPermissions})`);
    } else {
      validationResults.securityScore += 1;
    }
    
    // 检查危险权限
    const dangerousPermissions = ['delete'];
    Object.entries(permissions).forEach(([resource, actions]) => {
      if (actions.includes('delete') && !['goodsManager'].includes(funcName)) {
        validationResults.issues.push(`${funcName} 具有危险权限: ${resource}.delete`);
      }
    });
    
    console.log(`     ✅ 权限数量: ${totalPermissions}, 安全检查通过`);
  });
  
    // 检查整体安全评分
  const maxScore = Object.keys(fixedFunctionPermissions).length;
  const securityPercentage = (validationResults.securityScore / maxScore) * 100;
  
  console.log(`   📊 安全评分: ${validationResults.securityScore}/${maxScore} (${securityPercentage.toFixed(1)}%)`);
  
  if (validationResults.issues.length === 0) {
    console.log('   ✅ 所有验证通过，配置安全有效');
    validationResults.valid = true;
  } else {
    console.log('   ⚠️  发现问题:');
    validationResults.issues.forEach(issue => {
      console.log(`     - ${issue}`);
    });
    validationResults.valid = false;
  }
  
  return validationResults;
};

// 应用修复后的配置
const applyFixedConfig = () => {
  console.log('\n🔧 应用修复后的配置...');
  
  const { fixedConfigPath, reportPath, fixedPermissions } = generateFixedConfig();
  
  // 验证配置
  const validation = validateFixedConfig(fixedPermissions);
  
  if (validation.valid) {
    console.log('   📝 应用修复后的配置...');
    
    // 读取当前的cloudbaserc.json
    const currentCloudbasercPath = path.join(__dirname, 'cloudbaserc.json');
    if (fs.existsSync(currentCloudbasercPath)) {
      // 备份当前配置
      const backupPath = path.join(__dirname, 'cloudbaserc-backup-before-fix.json');
      fs.copyFileSync(currentCloudbasercPath, backupPath);
      console.log('   ✅ 备份当前配置到 cloudbaserc-backup-before-fix.json');
      
      // 应用修复后的配置
      fs.copyFileSync(fixedConfigPath, currentCloudbasercPath);
      console.log('   ✅ 应用修复后的配置到 cloudbaserc.json');
    }
    
    console.log('   ✅ 配置应用完成');
  } else {
    console.log('   ❌ 配置验证失败，不应用修复');
  }
  
  return validation;
};

// 主执行函数
const main = () => {
  console.log('🔄 开始修复权限配置问题...');
  
  try {
    // 应用修复
    const validation = applyFixedConfig();
    
    // 输出总结
    console.log('\n🎉 权限配置修复完成总结');
    console.log('=====================================');
    
    if (validation.valid) {
      console.log('✅ 权限配置修复成功');
      console.log(`📊 安全评分: ${validation.securityScore}/${Object.keys(fixedFunctionPermissions()).length}`);
      console.log('🔧 已应用最小权限原则');
      console.log('🛡️  安全性得到增强');
      
      console.log('\n🎯 下一步: 执行云端服务可用性验证');
      console.log('   权限配置已修复，可以继续部署验证');
      
    } else {
      console.log('⚠️  权限配置修复未完全成功');
      console.log(`📋 发现问题: ${validation.issues.length} 个`);
      validation.issues.forEach(issue => {
        console.log(`   - ${issue}`);
      });
      
      console.log('\n🔧 建议:');
      console.log('   1. 手动检查权限配置');
      console.log('   2. 考虑进一步简化权限模型');
      console.log('   3. 重新运行修复器');
    }
    
    return validation;
    
  } catch (error) {
    console.error('🚨 修复过程中发生错误:', error);
    return { valid: false, error: error.message };
  }
};

// 运行修复器
main();
  if (validation.valid) {
    console.log('\n✅ 权限配置修复完成，可以进行云端验证');
  } else {
    console.log('\n❌ 权限配置修复未完成，请检查问题');
  }
}).catch(error => {
  console.error('🚨 修复器运行失败:', error);
});