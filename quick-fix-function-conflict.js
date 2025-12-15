// 快速修复云函数冲突 - 在微信开发者工具控制台运行
console.log('🚀 快速修复云函数冲突');

async function quickFix() {
  try {
    console.log('🔍 检查当前状态...');
    
    // 检查本地函数状态
    const fs = require('fs');
    const path = require('path');
    
    const functionPath = './cloudfunctions/generateGoodsId';
    const files = {
      'index.js': path.join(functionPath, 'index.js'),
      'package.json': path.join(functionPath, 'package.json'),
      'config.json': path.join(functionPath, 'config.json'),
      'node_modules': path.join(functionPath, 'node_modules')
    };
    
    console.log('📋 文件检查:');
    Object.keys(files).forEach(file => {
      const exists = fs.existsSync(files[file]);
      console.log(`   ${file}: ${exists ? '✅' : '❌'}`);
    });
    
    // 检查依赖状态
    const hasDeps = fs.existsSync(files['node_modules']);
    
    if (!hasDeps) {
      console.log('\n⚠️  需要先安装依赖');
      console.log('📦 正在安装 wx-server-sdk...');
      
      const { execSync } = require('child_process');
      execSync('npm install --production', { 
        stdio: 'inherit',
        cwd: functionPath 
      });
      
      console.log('✅ 依赖安装完成');
    }
    
    console.log('\n🎯 冲突解决方案:');
    console.log('由于函数已存在，请使用以下步骤进行更新部署：');
    console.log('');
    console.log('1️⃣  在微信开发者工具中：');
    console.log('   - 找到 cloudfunctions/generateGoodsId 文件夹');
    console.log('   - 右键点击该文件夹');
    console.log('');
    console.log('2️⃣  选择正确的部署选项：');
    console.log('   - 选择 "上传并部署：云端安装依赖"');
    console.log('   - 不要选择 "新建云函数"');
    console.log('');
    console.log('3️⃣  等待部署完成');
    console.log('   - 查看控制台输出');
    console.log('   - 确认无错误信息');
    console.log('');
    
    console.log('✅ 准备工作完成！现在可以安全更新部署了');
    
    // 提供测试代码
    console.log('\n🧪 部署后的测试代码：');
    console.log('```javascript');
    console.log('wx.cloud.callFunction({');
    console.log('  name: "generateGoodsId",');
    console.log('  data: { category: "U" }');
    console.log('}).then(res => {');
    console.log('  console.log("生成的商品ID:", res.result.data.goodsId);');
    console.log('}).catch(err => {');
    console.log('  console.error("调用失败:", err);');
    console.log('});');
    console.log('```');
    
  } catch (error) {
    console.error('❌ 修复过程出错:', error.message);
    console.log('💡 请手动执行以下步骤：');
    console.log('1. 进入函数目录: cd cloudfunctions/generateGoodsId');
    console.log('2. 安装依赖: npm install --production');
    console.log('3. 在工具中右键选择 "上传并部署：云端安装依赖"');
  }
}

// 执行快速修复
quickFix();