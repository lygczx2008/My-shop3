// 依赖安装指导方案
const fs = require('fs');
const path = require('path');

console.log('📋 云函数依赖安装和部署指导方案\n');

// 检查当前状态
const checkCurrentStatus = () => {
  const functionName = 'generateGoodsId';
  const functionPath = path.join('cloudfunctions', functionName);
  
  console.log('🔍 当前状态检查:');
  console.log(`   云函数: ${functionName}`);
  console.log(`   路径: ${functionPath}`);
  
  // 检查文件
  const files = ['index.js', 'package.json', 'config.json'];
  files.forEach(file => {
    const filePath = path.join(functionPath, file);
    const exists = fs.existsSync(filePath);
    console.log(`   ${file}: ${exists ? '✅' : '❌'}`);
  });
  
  // 检查依赖
  const nodeModulesPath = path.join(functionPath, 'node_modules');
  const hasDeps = fs.existsSync(nodeModulesPath);
  console.log(`   node_modules: ${hasDeps ? '✅' : '❌'}`);
  
  const packageJsonPath = path.join(functionPath, 'package.json');
  if (fs.existsSync(packageJsonPath)) {
    const package = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
    console.log(`   依赖声明: ${package.dependencies ? Object.keys(package.dependencies).join(', ') : '无'}`);
  }
  
  return { hasDeps, files };
};

// 生成安装指南
const generateInstallationGuide = () => {
  console.log('\n📖 依赖安装指南:');
  console.log('');
  console.log('⚠️  重要提示: 检测到 wx-server-sdk 依赖未安装');
  console.log('直接上传可能导致云函数无法正常运行');
  console.log('');
  
  console.log('🎯 推荐解决方案:');
  console.log('');
  console.log('方案一: 使用微信开发者工具（推荐）');
  console.log('1. 打开微信开发者工具');
  console.log('2. 进入 cloudfunctions/generateGoodsId 目录');
  console.log('3. 右键选择"终端" -> "打开终端"');
  console.log('4. 运行: npm install --production');
  console.log('5. 等待安装完成');
  console.log('6. 右键 generateGoodsId 文件夹 -> "上传并部署：云端安装依赖"');
  console.log('');
  
  console.log('方案二: 使用云开发控制台');
  console.log('1. 打开云开发控制台');
  console.log('2. 进入云函数管理');
  console.log('3. 点击"新建"或"更新"函数');
  console.log('4. 上传代码包时选择"在线安装依赖"');
  console.log('');
  
  console.log('方案三: 手动创建 node_modules（高级）');
  console.log('1. 创建 cloudfunctions/generateGoodsId/node_modules 目录');
  console.log('2. 手动复制 wx-server-sdk 到该目录');
  console.log('3. 确保包结构完整');
  console.log('');
  
  console.log('🚀 部署确认清单:');
  console.log('□ wx-server-sdk 依赖已安装');
  console.log('□ package.json 格式正确');
  console.log('□ config.json 权限配置完整');
  console.log('□ 环境ID: cloud1-5gx7973w470e3dad');
  console.log('□ 函数代码测试通过');
};

// 创建自动化部署脚本（供微信开发者工具使用）
const createDeploymentScript = () => {
  console.log('\n📝 创建部署脚本...');
  
  const deployScript = `// 微信开发者工具部署脚本
// 在微信开发者工具控制台中运行此脚本

console.log('🚀 开始部署 generateGoodsId 云函数...');

// 1. 安装依赖
console.log('📦 安装依赖...');
const { execSync } = require('child_process');

try {
  execSync('npm install --production', { 
    stdio: 'inherit',
    cwd: './cloudfunctions/generateGoodsId' 
  });
  console.log('✅ 依赖安装成功');
} catch (error) {
  console.error('❌ 依赖安装失败:', error.message);
  console.log('💡 请手动安装: npm install --production');
}

// 2. 验证依赖
const fs = require('fs');
const path = require('path');

const nodeModulesPath = path.join('./cloudfunctions/generateGoodsId', 'node_modules', 'wx-server-sdk');
if (fs.existsSync(nodeModulesPath)) {
  console.log('✅ 依赖验证通过');
} else {
  console.log('❌ 依赖验证失败');
}

console.log('🎯 接下来请在云函数目录右键选择: "上传并部署：云端安装依赖"');
`;
  
  fs.writeFileSync('deploy-generateGoodsId.js', deployScript);
  console.log('✅ 部署脚本已创建: deploy-generateGoodsId.js');
};

// 生成依赖检查报告
const generateDependencyReport = () => {
  const status = checkCurrentStatus();
  
  const report = {
    timestamp: new Date().toISOString(),
    function: 'generateGoodsId',
    environment: 'cloud1-5gx7973w470e3dad',
    status: status,
    dependencies: {
      required: ['wx-server-sdk'],
      installed: status.hasDeps ? ['wx-server-sdk'] : [],
      missing: status.hasDeps ? [] : ['wx-server-sdk']
    },
    deploymentReady: status.hasDeps,
    recommendations: [
      '使用微信开发者工具安装依赖',
      '选择"云端安装依赖"部署方式',
      '部署后测试函数功能'
    ],
    riskLevel: status.hasDeps ? 'low' : 'high',
    warning: status.hasDeps ? null : '直接上传可能导致云函数无法运行'
  };
  
  fs.writeFileSync('dependency-status-report.json', JSON.stringify(report, null, 2));
  console.log('\n📄 依赖状态报告已保存: dependency-status-report.json');
  
  return report;
};

// 主执行流程
const main = () => {
  console.log('🚀 云函数依赖分析工具\n');
  
  // 1. 检查当前状态
  const report = generateDependencyReport();
  
  // 2. 生成安装指南
  generateInstallationGuide();
  
  // 3. 创建部署脚本
  createDeploymentScript();
  
  // 4. 总结
  console.log('\n📊 分析结果:');
  console.log(`   依赖状态: ${report.deploymentReady ? '✅ 就绪' : '⚠️  需要安装'}`);
  console.log(`   风险等级: ${report.riskLevel === 'high' ? '🔴 高' : '🟢 低'}`);
  
  if (report.warning) {
    console.log(`   ⚠️  警告: ${report.warning}`);
  }
  
  console.log('\n🎯 最佳实践建议:');
  console.log('1. 优先使用微信开发者工具的依赖管理功能');
  console.log('2. 选择"云端安装依赖"可以避免本地环境问题');
  console.log('3. 部署后务必测试函数功能');
  
  console.log('\n✅ 依赖分析完成！');
};

// 运行分析
main();