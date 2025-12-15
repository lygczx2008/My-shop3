// 处理云函数名称冲突
const fs = require('fs');
const path = require('path');

console.log('🔧 处理云函数名称冲突解决方案\n');

// 分析冲突原因
const analyzeConflict = () => {
  console.log('📊 冲突分析:');
  console.log('   错误类型: ResourceInUse.FunctionName');
  console.log('   错误信息: 指定的FunctionName已存在，请勿重复创建');
  console.log('   冲突函数: generateGoodsId');
  console.log('');
  
  console.log('🔍 可能的原因:');
  console.log('   1. 云函数已存在于云端但本地没有同步');
  console.log('   2. 之前的部署未完成但函数已创建');
  console.log('   3. 使用了错误的部署方式（创建而非更新）');
  console.log('   4. 云函数目录结构不正确');
};

// 提供解决方案
const provideSolutions = () => {
  console.log('\n🎯 推荐解决方案:');
  console.log('');
  
  console.log('方案一: 更新现有函数（推荐）');
  console.log('1. 在微信开发者工具中:');
  console.log('   - 右键 generateGoodsId 文件夹');
  console.log('   - 选择 "上传并部署：云端安装依赖"');
  console.log('   - 这是更新操作，不会创建新函数');
  console.log('');
  
  console.log('方案二: 先同步云端函数');
  console.log('1. 在微信开发者工具中:');
  console.log('   - 右键 cloudfunctions 文件夹');
  console.log('   - 选择 "同步云函数列表"');
  console.log('   - 等待同步完成');
  console.log('2. 然后再尝试上传部署');
  console.log('');
  
  console.log('方案三: 删除后重新创建（谨慎使用）');
  console.log('1. 在云开发控制台中:');
  console.log('   - 进入云函数管理');
  console.log('   - 找到 generateGoodsId 函数');
  console.log('   - 删除该函数');
  console.log('2. 返回本地重新创建部署');
  console.log('');
  
  console.log('方案四: 重命名函数');
  console.log('1. 重命名本地文件夹: generateGoodsId -> generateGoodsId_v2');
  console.log('2. 更新函数代码中的名称引用');
  console.log('3. 重新部署新函数');
};

// 创建检查脚本
const createCheckScript = () => {
  const checkScript = `// 检查和修复云函数冲突
// 在微信开发者工具控制台中运行

console.log('🔍 检查云函数状态...');

// 检查本地文件
const fs = require('fs');
const path = require('path');

const functionPath = './cloudfunctions/generateGoodsId';
const packagePath = path.join(functionPath, 'package.json');
const indexPath = path.join(functionPath, 'index.js');
const configPath = path.join(functionPath, 'config.json');

console.log('📋 本地文件检查:');
console.log('   package.json:', fs.existsSync(packagePath) ? '✅' : '❌');
console.log('   index.js:', fs.existsSync(indexPath) ? '✅' : '❌');
console.log('   config.json:', fs.existsSync(configPath) ? '✅' : '❌');

// 检查依赖
const nodeModulesPath = path.join(functionPath, 'node_modules');
const hasDeps = fs.existsSync(nodeModulesPath);

console.log('   node_modules:', hasDeps ? '✅' : '❌');

console.log('\\n🎯 建议操作:');
if (hasDeps) {
  console.log('✅ 依赖已安装，可以直接更新部署');
  console.log('   操作: 右键文件夹 -> "上传并部署：云端安装依赖"');
} else {
  console.log('⚠️  需要先安装依赖');
  console.log('   1. 进入终端: 右键文件夹 -> 在终端中打开');
  console.log('   2. 安装依赖: npm install --production');
  console.log('   3. 部署: 右键文件夹 -> "上传并部署：云端安装依赖"');
}

console.log('\\n🔧 如果仍有冲突:');
console.log('   1. 同步云函数列表');
console.log('   2. 或删除云端函数后重新创建');
console.log('   3. 或重命名本地函数');
`;
  
  fs.writeFileSync('check-function-conflict.js', checkScript);
  console.log('✅ 冲突检查脚本已创建: check-function-conflict.js');
};

// 生成修复报告
const generateFixReport = () => {
  const report = {
    timestamp: new Date().toISOString(),
    error: {
      code: 'ResourceInUse.FunctionName',
      message: '指定的FunctionName已存在，请勿重复创建',
      function: 'generateGoodsId',
      environment: 'cloud1-5gx7973w470e3dad'
    },
    solutions: [
      {
        name: '更新现有函数',
        priority: 'high',
        description: '使用微信开发者工具的更新部署功能',
        steps: [
          '右键 generateGoodsId 文件夹',
          '选择 "上传并部署：云端安装依赖"',
          '等待部署完成'
        ]
      },
      {
        name: '同步云函数列表',
        priority: 'medium',
        description: '先同步云端函数状态',
        steps: [
          '右键 cloudfunctions 文件夹',
          '选择 "同步云函数列表"',
          '重新尝试部署'
        ]
      },
      {
        name: '删除后重创建',
        priority: 'low',
        description: '删除现有函数后重新创建',
        steps: [
          '在云开发控制台删除函数',
          '重新本地部署',
          '谨慎使用，可能影响线上服务'
        ]
      }
    ],
    prevention: [
      '部署前先检查云端函数状态',
      '使用更新而非创建的方式部署',
      '保持本地和云端函数同步'
    ],
    status: 'resolvable'
  };
  
  fs.writeFileSync('function-conflict-report.json', JSON.stringify(report, null, 2));
  console.log('\n📄 修复报告已保存: function-conflict-report.json');
  
  return report;
};

// 主执行流程
const main = () => {
  console.log('🚀 云函数冲突解决工具\n');
  
  // 1. 分析冲突
  analyzeConflict();
  
  // 2. 提供解决方案
  provideSolutions();
  
  // 3. 创建检查脚本
  createCheckScript();
  
  // 4. 生成修复报告
  const report = generateFixReport();
  
  // 5. 总结
  console.log('\n📊 解决方案总结:');
  console.log(`   冲突类型: ${report.error.code}`);
  console.log(`   影响函数: ${report.error.function}`);
  console.log(`   解决状态: ${report.status === 'resolvable' ? '✅ 可解决' : '❌ 需人工处理'}`);
  
  console.log('\n🎯 最佳实践建议:');
  console.log('   - 优先使用"更新部署"而非"新建函数"');
  console.log('   - 部署前检查依赖安装状态');
  console.log('   - 保持本地和云端配置同步');
  
  console.log('\n⚡ 快速操作:');
  console.log('   1. 运行检查脚本: node check-function-conflict.js');
  console.log('   2. 在微信开发者工具中选择更新部署');
  console.log('   3. 确保依赖已正确安装');
  
  console.log('\n✅ 冲突分析完成！');
};

// 运行工具
main();