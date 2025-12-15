/**
 * 检查云函数部署状态
 * 在微信开发者工具控制台中运行
 */

console.log('🔍 检查云函数部署状态...');

// 检查关键云函数
const criticalFunctions = [
  'testConnection',
  'initDatabase',
  'createOrder',
  'wechatPayment',
  'alipayPayment'
];

async function checkFunction(functionName) {
  try {
    const result = await wx.cloud.callFunction({
      name: functionName,
      data: { action: 'check', timestamp: Date.now() }
    });
    console.log(`✅ ${functionName} - 已部署并可用`);
    return true;
  } catch (error) {
    if (error.errCode === -501000) {
      console.log(`❌ ${functionName} - 未部署`);
    } else {
      console.log(`⚠️ ${functionName} - 部署异常: ${error.message}`);
    }
    return false;
  }
}

async function checkAllFunctions() {
  let deployedCount = 0;
  
  for (const funcName of criticalFunctions) {
    const isDeployed = await checkFunction(funcName);
    if (isDeployed) deployedCount++;
  }
  
  console.log('\n📊 部署状态汇总:');
  console.log(`已部署: ${deployedCount}/${criticalFunctions.length}`);
  
  if (deployedCount === criticalFunctions.length) {
    console.log('🎉 所有关键云函数已部署完成！');
  } else {
    console.log('⚠️ 部分云函数需要部署');
    console.log('\n📝 部署建议:');
    console.log('1. 在微信开发者工具中找到 cloudfunctions 目录');
    console.log('2. 右键点击未部署的云函数文件夹');
    console.log('3. 选择 "上传并部署：云端安装依赖"');
    console.log('4. 等待部署完成后重新运行检查');
  }
}

// 执行检查
checkAllFunctions();

// 单独测试数据库连接
async function testDatabase() {
  try {
    await wx.cloud.database().collection('_connection_test').limit(1).get();
    console.log('✅ 数据库连接正常');
  } catch (error) {
    if (error.errCode === -502005) {
      console.log('❌ 数据库集合不存在，需要初始化');
      console.log('💡 运行: wx.cloud.callFunction({name: "initDatabase"})');
    } else {
      console.log('⚠️ 数据库连接异常:', error.message);
    }
  }
}

// 测试数据库
setTimeout(testDatabase, 2000);

console.log('\n💡 使用提示:');
console.log('1. 复制此脚本到微信开发者工具控制台');
console.log('2. 按回车执行');
console.log('3. 根据结果进行相应部署操作');