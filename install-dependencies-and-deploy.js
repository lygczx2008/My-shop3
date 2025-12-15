// 安装依赖并安全部署云函数
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🔧 开始检查云函数依赖安装状态...');

// 检查云函数依赖状态
const checkDependencies = (functionPath, functionName) => {
  console.log(`\n📦 检查 ${functionName} 依赖状态...`);
  
  const packageJsonPath = path.join(functionPath, 'package.json');
  const nodeModulesPath = path.join(functionPath, 'node_modules');
  
  // 检查 package.json 是否存在
  if (!fs.existsSync(packageJsonPath)) {
    console.log(`❌ ${functionName}: package.json 不存在`);
    return { status: 'error', message: 'package.json 不存在' };
  }
  
  // 检查 node_modules 是否存在
  if (!fs.existsSync(nodeModulesPath)) {
    console.log(`⚠️  ${functionName}: node_modules 不存在，需要安装依赖`);
    return { status: 'need_install', message: 'node_modules 不存在' };
  }
  
  // 检查 wx-server-sdk 是否安装
  const wxSdkPath = path.join(nodeModulesPath, 'wx-server-sdk');
  if (!fs.existsSync(wxSdkPath)) {
    console.log(`⚠️  ${functionName}: wx-server-sdk 未安装`);
    return { status: 'need_install', message: 'wx-server-sdk 未安装' };
  }
  
  console.log(`✅ ${functionName}: 依赖已正确安装`);
  return { status: 'ready', message: '依赖完整' };
};

// 安装云函数依赖
const installDependencies = (functionPath, functionName) => {
  console.log(`\n📥 为 ${functionName} 安装依赖...`);
  
  try {
    // 进入云函数目录
    process.chdir(functionPath);
    
    // 使用 npm 安装依赖
    console.log('   执行 npm install...');
    execSync('npm install --production', { stdio: 'inherit', cwd: functionPath });
    
    // 验证安装结果
    const nodeModulesPath = path.join(functionPath, 'node_modules', 'wx-server-sdk');
    if (fs.existsSync(nodeModulesPath)) {
      console.log(`✅ ${functionName}: 依赖安装成功`);
      return { success: true, message: '依赖安装成功' };
    } else {
      console.log(`❌ ${functionName}: 依赖安装失败`);
      return { success: false, message: '依赖安装失败' };
    }
  } catch (error) {
    console.error(`❌ ${functionName}: 安装依赖时出错:`, error.message);
    return { success: false, message: error.message };
  }
};

// 安全部署云函数
const safeDeployFunction = (functionPath, functionName) => {
  console.log(`\n🚀 开始安全部署 ${functionName}...`);
  
  try {
    // 使用 tcb 命令部署（如果可用）
    const deployCommand = `tcb fn deploy --functions ${functionName}`;
    
    console.log(`   执行部署命令: ${deployCommand}`);
    execSync(deployCommand, { stdio: 'inherit', cwd: 'd:/My shop3' });
    
    console.log(`✅ ${functionName}: 部署成功`);
    return { success: true, message: '部署成功' };
  } catch (error) {
    console.error(`❌ ${functionName}: 部署失败:`, error.message);
    return { success: false, message: error.message };
  }
};

// 创建部署前的备份
const createBackup = (functionName) => {
  console.log(`\n💾 为 ${functionName} 创建备份...`);
  
  const backupDir = path.join('backups', 'functions', functionName, new Date().toISOString().replace(/[:.]/g, '-'));
  
  try {
    // 创建备份目录
    fs.mkdirSync(backupDir, { recursive: true });
    
    // 复制云函数文件
    const functionPath = path.join('cloudfunctions', functionName);
    const files = ['index.js', 'package.json', 'config.json'];
    
    files.forEach(file => {
      const sourcePath = path.join(functionPath, file);
      if (fs.existsSync(sourcePath)) {
        fs.copyFileSync(sourcePath, path.join(backupDir, file));
      }
    });
    
    // 如果存在 node_modules，也备份
    const nodeModulesPath = path.join(functionPath, 'node_modules');
    if (fs.existsSync(nodeModulesPath)) {
      console.log('   备份 node_modules（仅结构）');
      // 创建 node_modules 目录但跳过内容以节省空间
      fs.mkdirSync(path.join(backupDir, 'node_modules'), { recursive: true });
      
      // 只备份 package-lock.json（如果存在）
      const lockPath = path.join(functionPath, 'package-lock.json');
      if (fs.existsSync(lockPath)) {
        fs.copyFileSync(lockPath, path.join(backupDir, 'package-lock.json'));
      }
    }
    
    console.log(`✅ ${functionName}: 备份完成 - ${backupDir}`);
    return { success: true, backupPath: backupDir };
  } catch (error) {
    console.error(`❌ ${functionName}: 备份失败:`, error.message);
    return { success: false, message: error.message };
  }
};

// 主执行流程
const main = async () => {
  const functionName = 'generateGoodsId';
  const functionPath = path.join('cloudfunctions', functionName);
  
  console.log('🚀 开始依赖检查和安全部署流程\n');
  
  // 1. 检查依赖状态
  const depStatus = checkDependencies(functionPath, functionName);
  
  if (depStatus.status === 'error') {
    console.log('\n❌ 无法继续，请检查 package.json');
    return;
  }
  
  // 2. 如果需要安装依赖，先创建备份
  if (depStatus.status === 'need_install') {
    console.log('\n⚠️  检测到依赖缺失，建议先安装依赖再部署');
    
    // 创建备份
    const backup = createBackup(functionName);
    if (!backup.success) {
      console.log('❌ 备份失败，终止操作');
      return;
    }
    
    // 安装依赖
    const install = installDependencies(functionPath, functionName);
    if (!install.success) {
      console.log('❌ 依赖安装失败，终止部署');
      return;
    }
  }
  
  // 3. 验证依赖安装结果
  const finalCheck = checkDependencies(functionPath, functionName);
  if (finalCheck.status !== 'ready') {
    console.log('\n❌ 依赖验证失败，不建议部署');
    return;
  }
  
  // 4. 确认部署
  console.log('\n📋 部署前确认:');
  console.log(`   云函数: ${functionName}`);
  console.log(`   状态: ${finalCheck.message}`);
  console.log(`   环境: cloud1-5gx7973w470e3dad`);
  console.log(`   依赖: wx-server-sdk ~2.6.3`);
  
  console.log('\n✅ 所有检查通过，可以安全部署！');
  console.log('\n🎯 部署命令:');
  console.log('   微信开发者工具 -> 云开发 -> 上传部署');
  console.log('   或使用命令行: tcb fn deploy --functions generateGoodsId');
  
  // 生成部署报告
  const report = {
    timestamp: new Date().toISOString(),
    function: functionName,
    environment: 'cloud1-5gx7973w470e3dad',
    dependencyStatus: depStatus,
    finalStatus: finalCheck,
    ready: finalCheck.status === 'ready',
    recommendations: [
      '在微信开发者工具中上传部署',
      '部署后在控制台验证函数运行状态',
      '测试商品ID生成功能'
    ]
  };
  
  fs.writeFileSync('dependency-deployment-report.json', JSON.stringify(report, null, 2));
  console.log('\n📄 部署报告已保存: dependency-deployment-report.json');
};

// 运行流程
main().catch(console.error);