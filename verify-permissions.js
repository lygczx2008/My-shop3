// 权限配置验证脚本
const fs = require('fs');
const path = require('path');

console.log('🔍 开始验证云函数权限配置...');

// 验证单个云函数配置
const verifyFunctionConfig = (functionName, configPath) => {
  try {
    if (!fs.existsSync(configPath)) {
      return { valid: false, error: '配置文件不存在' };
    }

    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    
    const requiredPermissions = [
      "database.collection.get",
      "database.collection.add", 
      "database.collection.update",
      "database.collection.count"
    ];

    // 验证权限配置
    const permissions = config.permissions;
    if (!permissions || !permissions.openapi) {
      return { valid: false, error: '缺少 openapi 权限配置' };
    }

    const openapiPerms = permissions.openapi;
    const missingPerms = requiredPermissions.filter(perm => !openapiPerms.includes(perm));
    
    if (missingPerms.length > 0) {
      return { 
        valid: false, 
        error: `缺少权限: ${missingPerms.join(', ')}` 
      };
    }

    // 验证环境配置
    if (config.environment !== 'cloud1-5gx7973w470e3dad') {
      return { valid: false, error: '环境ID不匹配' };
    }

    return { 
      valid: true, 
      config: {
        environment: config.environment,
        timeout: config.timeout,
        memorySize: config.memorySize,
        permissions: openapiPerms.length
      }
    };
  } catch (error) {
    return { valid: false, error: error.message };
  }
};

// 验证的云函数列表
const functionsToVerify = [
  { name: 'testGoodsQuery', path: 'cloudfunctions/testGoodsQuery/config.json' },
  { name: 'goodsManager', path: 'cloudfunctions/goodsManager/config.json' }
];

console.log('📋 验证配置列表:');
functionsToVerify.forEach(func => {
  console.log(`   - ${func.name}`);
});

// 执行验证
console.log('\n🔧 执行验证...');
const results = [];

functionsToVerify.forEach(func => {
  const configPath = path.join(func.path);
  const verification = verifyFunctionConfig(func.name, configPath);
  
  results.push({
    function: func.name,
    ...verification
  });
  
  if (verification.valid) {
    console.log(`✅ ${func.name}: 验证通过`);
    console.log(`   环境: ${verification.config.environment}`);
    console.log(`   超时: ${verification.config.timeout}s`);
    console.log(`   内存: ${verification.config.memorySize}MB`);
    console.log(`   权限: ${verification.config.permissions} 项`);
  } else {
    console.log(`❌ ${func.name}: 验证失败 - ${verification.error}`);
  }
});

// 生成验证报告
const validCount = results.filter(r => r.valid).length;
const totalCount = results.length;
const successRate = ((validCount / totalCount) * 100).toFixed(1);

console.log('\n📊 验证结果汇总:');
console.log(`✅ 验证通过: ${validCount}/${totalCount} (${successRate}%)`);
console.log(`❌ 验证失败: ${totalCount - validCount}/${totalCount}`);

if (validCount === totalCount) {
  console.log('\n🎉 所有云函数权限配置验证通过！');
  console.log('🔒 权限范围:');
  console.log('   - database.collection.get: 商品查询权限');
  console.log('   - database.collection.add: 商品添加权限');
  console.log('   - database.collection.update: 商品更新权限');
  console.log('   - database.collection.count: 商品统计权限');
} else {
  console.log('\n⚠️  部分云函数配置需要修复');
}

// 保存验证报告
const reportPath = 'permission-verification-report.json';
const report = {
  timestamp: new Date().toISOString(),
  environment: 'cloud1-5gx7973w470e3dad',
  resource: 'goods',
  requiredActions: ['collection.get', 'collection.add', 'collection.update', 'collection.count'],
  results: results,
  summary: {
    total: totalCount,
    valid: validCount,
    invalid: totalCount - validCount,
    successRate: successRate + '%',
    allValid: validCount === totalCount
  }
};

fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
console.log(`\n📄 验证报告已保存: ${reportPath}`);

console.log('\n✅ 权限配置验证完成！');