// 快速依赖安装脚本 - 在微信开发者工具控制台中运行
console.log('🚀 快速依赖安装 - generateGoodsId');

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

async function installDependencies() {
  try {
    console.log('📦 开始安装 wx-server-sdk...');
    
    // 进入云函数目录
    const functionPath = './cloudfunctions/generateGoodsId';
    
    // 检查 package.json
    const packagePath = path.join(functionPath, 'package.json');
    if (!fs.existsSync(packagePath)) {
      throw new Error('package.json 不存在');
    }
    
    console.log('📋 执行 npm install --production...');
    
    // 执行安装
    execSync('npm install --production', { 
      stdio: 'inherit',
      cwd: functionPath 
    });
    
    // 验证安装
    const nodeModulesPath = path.join(functionPath, 'node_modules', 'wx-server-sdk');
    if (fs.existsSync(nodeModulesPath)) {
      console.log('✅ wx-server-sdk 安装成功！');
      console.log('🎯 现在可以安全上传部署了');
      return true;
    } else {
      throw new Error('依赖验证失败');
    }
    
  } catch (error) {
    console.error('❌ 安装失败:', error.message);
    console.log('💡 请尝试手动运行: npm install --production');
    return false;
  }
}

// 执行安装
installDependencies().then(success => {
  if (success) {
    console.log('\n🎉 依赖安装完成！');
    console.log('📋 下一步操作:');
    console.log('1. 右键 generateGoodsId 文件夹');
    console.log('2. 选择 "上传并部署：云端安装依赖"');
    console.log('3. 等待部署完成');
    console.log('4. 测试函数功能');
  }
}).catch(console.error);