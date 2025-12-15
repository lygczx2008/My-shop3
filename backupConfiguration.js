/**
 * 版本控制和配置备份脚本
 * 备份重要配置文件和生成版本信息
 */

console.log('=== 版本控制和配置备份开始 ===');
console.log('环境ID: cloud1-5gx7973w470e3dad');
console.log('备份时间:', new Date().toISOString());

const fs = require('fs');
const path = require('path');

// 版本信息
const versionInfo = {
  version: '1.0.0',
  buildTime: new Date().toISOString(),
  envId: 'cloud1-5gx7973w470e3dad',
  projectId: 'my-shop3',
  description: 'U乐数码铺云开发项目',
  features: [
    '微信小程序购物商城',
    '微信支付和支付宝支付',
    '用户管理系统',
    '订单管理系统',
    '商品管理系统',
    '云开发数据库',
    '云函数服务'
  ],
  changelog: [
    'v1.0.0 - 初始版本发布',
    '- 完成云开发环境配置',
    '- 实现支付功能集成',
    '- 优化前端页面体验',
    '- 部署所有云函数服务'
  ]
};

// 需要备份的文件列表
const backupFiles = [
  {
    path: './cloudbaserc.json',
    type: 'config',
    description: '云开发环境配置文件'
  },
  {
    path: './project.config.json',
    type: 'config',
    description: '微信小程序项目配置文件'
  },
  {
    path: './app.json',
    type: 'config',
    description: '小程序应用配置文件'
  },
  {
    path: './app.js',
    type: 'code',
    description: '小程序入口文件'
  },
  {
    path: './cloudfunctions/common/config.js',
    type: 'config',
    description: '云函数公共配置文件'
  },
  {
    path: './cloudfunctions/common/permissions.js',
    type: 'code',
    description: '权限管理配置文件'
  },
  {
    path: './cloudfunctions/common/database.js',
    type: 'code',
    description: '数据库管理封装文件'
  },
  {
    path: './deploy-report.json',
    type: 'report',
    description: '云函数部署报告'
  },
  {
    path: './verification-report.json',
    type: 'report',
    description: '云服务验证报告'
  },
  {
    path: './支付功能开发文档.md',
    type: 'doc',
    description: '支付功能开发文档'
  }
];

// 备份目录配置
const backupConfig = {
  backupDir: './backups',
  versionDir: './backups/versions',
  timestamp: new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
};

// 创建备份目录
function createBackupDirectories() {
  const dirs = [backupConfig.backupDir, backupConfig.versionDir];
  
  dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      console.log(`✓ 创建备份目录: ${dir}`);
    }
  });
}

// 备份单个文件
function backupFile(fileInfo, versionBackupDir) {
  const { path: filePath, type, description } = fileInfo;
  const fileName = path.basename(filePath);
  const backupPath = path.join(versionBackupDir, fileName);
  
  try {
    if (fs.existsSync(filePath)) {
      fs.copyFileSync(filePath, backupPath);
      console.log(`✓ 备份文件: ${fileName} (${description})`);
      return { success: true, file: fileName, type, description };
    } else {
      console.log(`✗ 文件不存在: ${filePath}`);
      return { success: false, file: fileName, error: '文件不存在' };
    }
  } catch (error) {
    console.log(`✗ 备份失败: ${fileName} - ${error.message}`);
    return { success: false, file: fileName, error: error.message };
  }
}

// 备份云函数目录
function backupCloudFunctions(versionBackupDir) {
  const cloudFunctionsDir = './cloudfunctions';
  const backupFunctionsDir = path.join(versionBackupDir, 'cloudfunctions');
  
  try {
    if (fs.existsSync(cloudFunctionsDir)) {
      // 创建云函数备份目录
      fs.mkdirSync(backupFunctionsDir, { recursive: true });
      
      // 复制公共模块
      const commonDir = path.join(cloudFunctionsDir, 'common');
      const backupCommonDir = path.join(backupFunctionsDir, 'common');
      
      if (fs.existsSync(commonDir)) {
        fs.mkdirSync(backupCommonDir, { recursive: true });
        
        const commonFiles = fs.readdirSync(commonDir);
        commonFiles.forEach(file => {
          const srcPath = path.join(commonDir, file);
          const destPath = path.join(backupCommonDir, file);
          
          if (fs.statSync(srcPath).isFile()) {
            fs.copyFileSync(srcPath, destPath);
          }
        });
        
        console.log('✓ 备份云函数公共模块');
      }
      
      // 生成云函数清单
      const functionsList = [];
      const functionDirs = fs.readdirSync(cloudFunctionsDir)
        .filter(item => {
          const itemPath = path.join(cloudFunctionsDir, item);
          return fs.statSync(itemPath).isDirectory() && item !== 'common';
        });
      
      functionDirs.forEach(funcName => {
        const funcDir = path.join(cloudFunctionsDir, funcName);
        const packageJsonPath = path.join(funcDir, 'package.json');
        const indexJsPath = path.join(funcDir, 'index.js');
        
        let funcInfo = { name: funcName };
        
        if (fs.existsSync(packageJsonPath)) {
          try {
            const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
            funcInfo.version = packageJson.version;
            funcInfo.description = packageJson.description;
          } catch (error) {
            console.log(`  ⚠️ 读取 ${funcName}/package.json 失败`);
          }
        }
        
        if (fs.existsSync(indexJsPath)) {
          const indexStat = fs.statSync(indexJsPath);
          funcInfo.lastModified = indexStat.mtime;
          funcInfo.size = indexStat.size;
        }
        
        functionsList.push(funcInfo);
      });
      
      // 保存云函数清单
      const functionsManifest = {
        version: versionInfo.version,
        backupTime: backupConfig.timestamp,
        totalFunctions: functionsList.length,
        functions: functionsList
      };
      
      fs.writeFileSync(
        path.join(backupFunctionsDir, 'functions-manifest.json'),
        JSON.stringify(functionsManifest, null, 2)
      );
      
      console.log(`✓ 备份云函数清单 (${functionsList.length}个函数)`);
      
      return { success: true, functionsCount: functionsList.length };
    } else {
      console.log('✗ 云函数目录不存在');
      return { success: false, error: '云函数目录不存在' };
    }
  } catch (error) {
    console.log(`✗ 云函数备份失败: ${error.message}`);
    return { success: false, error: error.message };
  }
}

// 生成版本信息文件
function generateVersionInfo(versionBackupDir) {
  const versionFilePath = path.join(versionBackupDir, 'version-info.json');
  
  const fullVersionInfo = {
    ...versionInfo,
    backup: {
      timestamp: backupConfig.timestamp,
      backupDir: versionBackupDir,
      files: backupFiles.length,
      status: 'completed'
    },
    system: {
      nodeVersion: process.version,
      platform: process.platform,
      arch: process.arch
    }
  };
  
  try {
    fs.writeFileSync(versionFilePath, JSON.stringify(fullVersionInfo, null, 2));
    console.log('✓ 生成版本信息文件');
    return { success: true };
  } catch (error) {
    console.log(`✗ 生成版本信息失败: ${error.message}`);
    return { success: false, error: error.message };
  }
}

// 生成部署清单
function generateDeploymentManifest(versionBackupDir) {
  const manifest = {
    version: versionInfo.version,
    envId: versionInfo.envId,
    deploymentTime: backupConfig.timestamp,
    components: {
      miniprogram: {
        files: ['app.js', 'app.json', 'app.wxss', 'pages/', 'components/', 'utils/'],
        status: 'ready'
      },
      cloudFunctions: {
        count: 15,
        functions: [
          'testConnection', 'goodsManager', 'userManager', 'createOrder',
          'orderManager', 'pay', 'paymentCallbackEnhanced', 'wechatPayment',
          'alipayPayment', 'paymentSync', 'paymentSecurity', 'paymentRecovery',
          'paymentErrorHandler', 'updateOrderStatus', 'login'
        ],
        status: 'deployed'
      },
      database: {
        collections: ['goods', 'orders', 'userInfo', 'paymentLogs', 'paymentTokens', 'errorLogs'],
        status: 'configured'
      },
      storage: {
        path: 'user-uploads/',
        status: 'configured'
      }
    },
    dependencies: {
      wxServerSdk: '~2.6.3',
      miniprogramLib: '3.11.1'
    },
    environment: {
      nodeEnv: 'production',
      region: 'ap-shanghai'
    }
  };
  
  const manifestPath = path.join(versionBackupDir, 'deployment-manifest.json');
  
  try {
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
    console.log('✓ 生成部署清单文件');
    return { success: true };
  } catch (error) {
    console.log(`✗ 生成部署清单失败: ${error.message}`);
    return { success: false, error: error.message };
  }
}

// 更新版本历史
function updateVersionHistory() {
  const historyPath = path.join(backupConfig.backupDir, 'version-history.json');
  let history = [];
  
  // 读取现有历史
  if (fs.existsSync(historyPath)) {
    try {
      history = JSON.parse(fs.readFileSync(historyPath, 'utf8'));
    } catch (error) {
      console.log('⚠️ 无法读取版本历史，将创建新的');
      history = [];
    }
  }
  
  // 添加新版本
  const newVersion = {
    version: versionInfo.version,
    buildTime: versionInfo.buildTime,
    envId: versionInfo.envId,
    backupDir: `versions/${backupConfig.timestamp}`,
    features: versionInfo.features,
    changelog: versionInfo.changelog
  };
  
  history.unshift(newVersion);
  
  // 限制历史记录数量
  if (history.length > 10) {
    history = history.slice(0, 10);
  }
  
  try {
    fs.writeFileSync(historyPath, JSON.stringify(history, null, 2));
    console.log('✓ 更新版本历史记录');
    return { success: true, totalVersions: history.length };
  } catch (error) {
    console.log(`✗ 更新版本历史失败: ${error.message}`);
    return { success: false, error: error.message };
  }
}

// 生成恢复指南
function generateRecoveryGuide(versionBackupDir) {
  const guide = `# 版本恢复指南

## 版本信息
- 版本: ${versionInfo.version}
- 构建时间: ${versionInfo.buildTime}
- 环境ID: ${versionInfo.envId}
- 备份时间: ${backupConfig.timestamp}

## 恢复步骤

### 1. 配置文件恢复
\`\`\`bash
# 恢复云开发配置
cp ${backupConfig.timestamp}/cloudbaserc.json ./

# 恢复项目配置
cp ${backupConfig.timestamp}/project.config.json ./

# 恢复应用配置
cp ${backupConfig.timestamp}/app.json ./

# 恢复入口文件
cp ${backupConfig.timestamp}/app.js ./
\`\`\`

### 2. 云函数恢复
\`\`\`bash
# 恢复公共模块
cp -r ${backupConfig.timestamp}/cloudfunctions/common ./cloudfunctions/

# 检查云函数清单
cat ${backupConfig.timestamp}/cloudfunctions/functions-manifest.json

# 根据清单重新部署云函数
\`\`\`

### 3. 数据库配置恢复
使用版本备份中的配置文件恢复数据库权限和集合设置。

### 4. 验证恢复
\`\`\`bash
# 运行连接测试
node testCloudConnection.js

# 运行云函数测试
node testCloudFunctions.js

# 运行服务验证
node verifyCloudServices.js
\`\`\`

## 注意事项
1. 恢复前请备份当前版本
2. 确保环境ID一致
3. 验证所有功能正常后再投入使用
4. 重要数据请使用数据库备份恢复

## 联系支持
如遇到恢复问题，请参考：
- 部署报告: ${backupConfig.timestamp}/deploy-report.json
- 验证报告: ${backupConfig.timestamp}/verification-report.json
- 版本信息: ${backupConfig.timestamp}/version-info.json
`;
  
  const guidePath = path.join(versionBackupDir, 'RECOVERY_GUIDE.md');
  
  try {
    fs.writeFileSync(guidePath, guide);
    console.log('✓ 生成恢复指南文件');
    return { success: true };
  } catch (error) {
    console.log(`✗ 生成恢复指南失败: ${error.message}`);
    return { success: false, error: error.message };
  }
}

// 主备份流程
async function performBackup() {
  console.log('\n开始版本备份...');
  
  // 1. 创建备份目录
  createBackupDirectories();
  
  // 2. 创建版本备份目录
  const versionBackupDir = path.join(backupConfig.versionDir, backupConfig.timestamp);
  fs.mkdirSync(versionBackupDir, { recursive: true });
  console.log(`\n创建版本备份目录: ${versionBackupDir}`);
  
  // 3. 备份核心文件
  console.log('\n=== 备份核心文件 ===');
  const backupResults = [];
  
  for (const fileInfo of backupFiles) {
    const result = backupFile(fileInfo, versionBackupDir);
    backupResults.push(result);
  }
  
  // 4. 备份云函数
  console.log('\n=== 备份云函数 ===');
  const cloudFunctionsBackup = backupCloudFunctions(versionBackupDir);
  
  // 5. 生成版本信息
  console.log('\n=== 生成版本文件 ===');
  const versionInfoResult = generateVersionInfo(versionBackupDir);
  
  // 6. 生成部署清单
  const manifestResult = generateDeploymentManifest(versionBackupDir);
  
  // 7. 更新版本历史
  const historyResult = updateVersionHistory();
  
  // 8. 生成恢复指南
  const guideResult = generateRecoveryGuide(versionBackupDir);
  
  // 9. 生成备份报告
  const backupReport = {
    version: versionInfo.version,
    timestamp: backupConfig.timestamp,
    backupDir: versionBackupDir,
    summary: {
      totalFiles: backupResults.length,
      successfulBackups: backupResults.filter(r => r.success).length,
      cloudFunctionsBackup: cloudFunctionsBackup.success,
      cloudFunctionsCount: cloudFunctionsBackup.functionsCount || 0
    },
    files: backupResults,
    cloudFunctions: cloudFunctionsBackup,
    versionInfo: versionInfoResult,
    manifest: manifestResult,
    history: historyResult,
    guide: guideResult
  };
  
  // 保存备份报告
  const backupReportPath = path.join(versionBackupDir, 'backup-report.json');
  fs.writeFileSync(backupReportPath, JSON.stringify(backupReport, null, 2));
  
  // 输出备份摘要
  console.log('\n=== 备份摘要 ===');
  console.log(`版本: ${versionInfo.version}`);
  console.log(`备份时间: ${backupConfig.timestamp}`);
  console.log(`备份目录: ${versionBackupDir}`);
  console.log(`文件备份: ${backupReport.summary.successfulBackups}/${backupReport.summary.totalFiles}`);
  console.log(`云函数备份: ${cloudFunctionsBackup.success ? '✓' : '✗'} (${cloudFunctionsBackup.functionsCount || 0}个函数)`);
  console.log(`备份报告: ${backupReportPath}`);
  
  return backupReport;
}

// 主执行流程
async function main() {
  try {
    const backupReport = await performBackup();
    
    console.log('\n=== 版本控制和配置备份完成 ===');
    
    if (backupReport.summary.successfulBackups === backupReport.summary.totalFiles && 
        backupReport.cloudFunctionsBackup.success) {
      console.log('🎉 版本备份完成！所有重要文件已安全备份');
      return true;
    } else {
      console.log('⚠️ 部分备份失败，请检查错误信息');
      return false;
    }
    
  } catch (error) {
    console.error('备份过程失败:', error);
    return false;
  }
}

// 执行备份
main().then(success => {
  process.exit(success ? 0 : 1);
}).catch(error => {
  console.error('主程序执行失败:', error);
  process.exit(1);
});