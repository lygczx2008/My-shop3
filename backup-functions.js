/**
 * 云函数备份脚本
 * 在部署前备份当前云函数版本
 */

const fs = require('fs');
const path = require('path');

console.log('💾 开始备份云函数...');
console.log('=====================================');

// 创建备份目录
const backupDir = path.join(__dirname, 'backups', 'cloudfunctions', new Date().toISOString().replace(/[:.]/g, '-'));
fs.mkdirSync(backupDir, { recursive: true });

console.log('📁 备份目录:', backupDir);

// 要备份的云函数列表
const functionsToBackup = [
  'goodsManager',
  'testGoodsQuery',
  'common'
];

let backupCount = 0;
let backupErrors = [];

// 备份单个云函数
const backupFunction = (functionName) => {
  try {
    const sourceDir = path.join(__dirname, 'cloudfunctions', functionName);
    const targetDir = path.join(backupDir, functionName);
    
    if (!fs.existsSync(sourceDir)) {
      console.log(`⚠️  ${functionName}: 源目录不存在`);
      return;
    }
    
    // 递归复制目录
    const copyDir = (src, dest) => {
      fs.mkdirSync(dest, { recursive: true });
      const files = fs.readdirSync(src);
      
      files.forEach(file => {
        const srcPath = path.join(src, file);
        const destPath = path.join(dest, file);
        
        if (fs.statSync(srcPath).isDirectory()) {
          copyDir(srcPath, destPath);
        } else {
          fs.copyFileSync(srcPath, destPath);
        }
      });
    };
    
    copyDir(sourceDir, targetDir);
    console.log(`✅ ${functionName}: 备份成功`);
    backupCount++;
    
  } catch (error) {
    console.log(`❌ ${functionName}: 备份失败 - ${error.message}`);
    backupErrors.push(`${functionName}: ${error.message}`);
  }
};

// 执行备份
functionsToBackup.forEach(backupFunction);

// 备份配置文件
try {
  const configFiles = [
    'cloudbaserc.json',
    'project.config.json',
    'app.json'
  ];
  
  configFiles.forEach(file => {
    const srcPath = path.join(__dirname, file);
    const destPath = path.join(backupDir, file);
    
    if (fs.existsSync(srcPath)) {
      fs.copyFileSync(srcPath, destPath);
      console.log(`✅ 配置文件 ${file}: 备份成功`);
    }
  });
  
  // 创建备份信息文件
  const backupInfo = {
    timestamp: new Date().toISOString(),
    environment: 'cloud1-5gx7973w470e3dad',
    functionsBackedUp: functionsToBackup,
    backupCount,
    backupErrors,
    description: '部署修复后的商品查询云函数前的备份'
  };
  
  fs.writeFileSync(
    path.join(backupDir, 'backup-info.json'),
    JSON.stringify(backupInfo, null, 2)
  );
  
  console.log('✅ 备份信息文件创建成功');
  
} catch (error) {
  console.log('❌ 备份配置文件失败:', error.message);
}

// 输出备份结果
console.log('\n📊 备份结果总结');
console.log('=====================================');
console.log(`✅ 成功备份 ${backupCount} 个云函数`);
if (backupErrors.length > 0) {
  console.log('❌ 备份错误:');
  backupErrors.forEach(error => console.log(`   - ${error}`));
}
console.log('📂 备份位置:', backupDir);

// 生成回滚脚本
const rollbackScript = `#!/bin/bash
# 云函数回滚脚本
# 自动生成于 ${new Date().toISOString()}

BACKUP_DIR="${backupDir}"
CLOUDFUNCTIONS_DIR="${path.join(__dirname, 'cloudfunctions')}"

echo "🔄 开始回滚云函数..."
echo "备份目录: $BACKUP_DIR"
echo "目标目录: $CLOUDFUNCTIONS_DIR"

# 回滚函数
${functionsToBackup.map(func => `
# 回滚 ${func}
if [ -d "$BACKUP_DIR/${func}" ]; then
  echo "回滚 ${func}..."
  rm -rf "$CLOUDFUNCTIONS_DIR/${func}"
  cp -r "$BACKUP_DIR/${func}" "$CLOUDFUNCTIONS_DIR/"
  echo "✅ ${func} 回滚成功"
else
  echo "❌ ${func} 备份不存在"
fi`).join('')}

echo "🎉 云函数回滚完成"
echo "请重新部署云函数到生产环境"
`;

fs.writeFileSync(path.join(backupDir, 'rollback.sh'), rollbackScript);
console.log('✅ 回滚脚本创建成功:', path.join(backupDir, 'rollback.sh'));

console.log('\n📝 备份完成！可以安全进行部署了');
console.log('⚠️  如需回滚，请使用生成的 rollback.sh 脚本');