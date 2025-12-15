// 权限配置更新脚本
const fs = require('fs');
const path = require('path');

console.log('🔧 开始更新云函数权限配置...');

// 更新配置文件的权限设置
const updateFunctionPermissions = (functionName, configPath) => {
  try {
    if (!fs.existsSync(configPath)) {
      console.log(`⚠️  ${functionName} 配置文件不存在: ${configPath}`);
      return false;
    }

    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    
    // 标准化权限配置格式
    config.permissions = {
      openapi: [
        "database.collection.get",
        "database.collection.add", 
        "database.collection.update",
        "database.collection.count"
      ]
    };
    
    // 确保其他配置项存在
    config.triggers = config.triggers || [];
    config.environment = "cloud1-5gx7973w470e3dad";
    config.timeout = config.timeout || 20;
    config.memorySize = config.memorySize || 256;

    // 写回文件
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
    
    console.log(`✅ ${functionName} 权限配置更新成功`);
    console.log(`   - 资源: goods`);
    console.log(`   - 操作: get, add, update, count`);
    console.log(`   - 环境: ${config.environment}`);
    
    return true;
  } catch (error) {
    console.error(`❌ 更新 ${functionName} 配置失败:`, error.message);
    return false;
  }
};

// 需要更新的云函数列表
const functionsToUpdate = [
  { name: 'testGoodsQuery', path: 'cloudfunctions/testGoodsQuery/config.json' },
  { name: 'goodsManager', path: 'cloudfunctions/goodsManager/config.json' }
];

// 执行更新
const results = {
  updated: [],
  failed: []
};

functionsToUpdate.forEach(func => {
  const configPath = path.join(func.path);
  if (updateFunctionPermissions(func.name, configPath)) {
    results.updated.push(func.name);
  } else {
    results.failed.push(func.name);
  }
});

// 生成更新报告
console.log('\n📊 权限配置更新结果:');
console.log(`✅ 成功更新: ${results.updated.length} 个函数`);
console.log(`❌ 更新失败: ${results.failed.length} 个函数`);

if (results.updated.length > 0) {
  console.log('\n📝 已更新的函数:');
  results.updated.forEach(name => {
    console.log(`   - ${name}`);
  });
}

if (results.failed.length > 0) {
  console.log('\n⚠️  更新失败的函数:');
  results.failed.forEach(name => {
    console.log(`   - ${name}`);
  });
}

// 保存更新报告
const reportPath = 'permission-update-report.json';
const report = {
  timestamp: new Date().toISOString(),
  environment: 'cloud1-5gx7973w470e3dad',
  resource: 'goods',
  actions: ['collection.get', 'collection.add', 'collection.update', 'collection.count'],
  results: results,
  summary: {
    total: functionsToUpdate.length,
    success: results.updated.length,
    failed: results.failed.length,
    successRate: ((results.updated.length / functionsToUpdate.length) * 100).toFixed(1) + '%'
  }
};

fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
console.log(`\n📄 更新报告已保存: ${reportPath}`);

console.log('\n🎯 权限配置说明:');
console.log('   - database.collection.get: 查询商品列表和详情');
console.log('   - database.collection.add: 添加新商品');
console.log('   - database.collection.update: 更新商品信息'); 
console.log('   - database.collection.count: 统计商品数量');

console.log('\n✅ 权限配置更新完成！');