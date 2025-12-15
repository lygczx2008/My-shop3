// deploy-product-manager.js - 商品管理系统部署脚本

const cloud = require('wx-server-sdk');

// 需要部署的云函数列表
const functions = [
  'productManager',
  'initProductManager'
];

// 部署单个云函数
async function deployFunction(functionName) {
  console.log(`\n🚀 开始部署云函数: ${functionName}`);
  
  try {
    const { execSync } = require('child_process');
    
    // 进入云函数目录
    const functionPath = `./cloudfunctions/${functionName}`;
    
    // 安装依赖
    console.log(`📦 安装 ${functionName} 依赖...`);
    execSync(`cd "${functionPath}" && npm install`, { stdio: 'inherit' });
    
    // 部署云函数
    console.log(`☁️ 部署 ${functionName} 到云开发环境...`);
    execSync(`cd "${functionPath}" && npx tcb fn deploy --force`, { stdio: 'inherit' });
    
    console.log(`✅ ${functionName} 部署成功`);
    
  } catch (error) {
    console.error(`❌ ${functionName} 部署失败:`, error.message);
    return false;
  }
  
  return true;
}

// 初始化数据库
async function initializeDatabase() {
  console.log('\n🗄️  初始化数据库...');
  
  try {
    // 调用初始化云函数
    const result = await cloud.callFunction({
      name: 'initProductManager',
      data: {}
    });
    
    if (result.result.success) {
      console.log('✅ 数据库初始化成功');
      console.log('📊 创建的集合:', result.result.collections);
    } else {
      console.error('❌ 数据库初始化失败:', result.result.message);
      return false;
    }
    
  } catch (error) {
    console.error('❌ 数据库初始化失败:', error.message);
    return false;
  }
  
  return true;
}

// 主部署流程
async function main() {
  console.log('🎯 商品管理系统部署开始');
  console.log('================================');
  
  // 初始化云开发
  cloud.init({
    env: cloud.DYNAMIC_CURRENT_ENV
  });
  
  let successCount = 0;
  
  // 部署所有云函数
  for (const functionName of functions) {
    const success = await deployFunction(functionName);
    if (success) {
      successCount++;
    }
  }
  
  // 等待几秒确保云函数部署完成
  console.log('\n⏳ 等待云函数部署完成...');
  await new Promise(resolve => setTimeout(resolve, 3000));
  
  // 初始化数据库
  const dbInitSuccess = await initializeDatabase();
  
  // 输出部署结果
  console.log('\n================================');
  console.log('📈 部署结果统计:');
  console.log(`✅ 成功部署: ${successCount}/${functions.length} 个云函数`);
  console.log(`${dbInitSuccess ? '✅' : '❌'} 数据库初始化: ${dbInitSuccess ? '成功' : '失败'}`);
  
  if (successCount === functions.length && dbInitSuccess) {
    console.log('\n🎉 商品管理系统部署完成！');
    console.log('\n📱 访问方式:');
    console.log('1. 打开微信开发者工具');
    console.log('2. 在 tabBar 中点击"管理"选项');
    console.log('3. 开始使用商品管理功能');
    
    console.log('\n🔧 主要功能:');
    console.log('• 商品上架: 支持多图上传、分类选择、属性设置');
    console.log('• 商品编辑: 实时修改商品信息');
    console.log('• 商品下架: 支持批量操作');
    console.log('• 数据导入导出: Excel文件支持');
    console.log('• 弱网优化: 自动适配网络环境');
    
  } else {
    console.log('\n⚠️ 部署未完全成功，请检查错误信息');
  }
}

// 错误处理
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ 未处理的 Promise 拒绝:', reason);
  process.exit(1);
});

process.on('uncaughtException', (error) => {
  console.error('❌ 未捕获的异常:', error);
  process.exit(1);
});

// 运行主程序
if (require.main === module) {
  main().catch(error => {
    console.error('❌ 部署过程中发生错误:', error);
    process.exit(1);
  });
}

module.exports = {
  deployFunction,
  initializeDatabase,
  main
};