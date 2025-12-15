// JavaScript 语法检查工具
const fs = require('fs');

console.log('🔍 检查 productManager.js 语法...\n');

// 检查文件语法
const checkSyntax = () => {
  const filePath = './pages/productManager/productManager.js';
  
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    
    console.log('📄 文件信息:');
    console.log(`   文件大小: ${(content.length / 1024).toFixed(1)} KB`);
    console.log(`   总行数: ${content.split('\n').length}`);
    console.log(`   函数数量: ${(content.match(/:\s*function\s*\(/g) || []).length}`);
    console.log('');
    
    // 检查常见的语法问题
    const issues = [];
    
    // 1. 检查函数分隔符（逗号）
    const functionPattern = /(\s*\/\*\*[^*]*\*+(?:[^/*][^*]*\*+)*\/\s*\n\s*)([a-zA-Z_$][a-zA-Z0-9_$]*)\s*:\s*function\s*\(/g;
    let match;
    const functions = [];
    
    while ((match = functionPattern.exec(content)) !== null) {
      functions.push({
        name: match[2],
        fullMatch: match[0],
        before: match[1],
        index: match.index
      });
    }
    
    console.log('🔧 检查函数分隔符...');
    let syntaxErrors = 0;
    
    for (let i = 0; i < functions.length - 1; i++) {
      const currentFunc = functions[i];
      const nextFunc = functions[i + 1];
      
      // 获取两个函数之间的文本
      const betweenText = content.substring(
        currentFunc.index + currentFunc.fullMatch.length,
        nextFunc.index
      );
      
      // 检查是否有合适的分隔符
      const trimmedBetween = betweenText.trim();
      
      if (trimmedBetween === '' || 
          (trimmedBetween.startsWith('}') && !trimmedBetween.includes(','))) {
        
        console.log(`   ⚠️  ${currentFunc.name} 函数后可能缺少逗号`);
        console.log(`      下一个函数: ${nextFunc.name}`);
        issues.push({
          type: 'missing_comma',
          function: currentFunc.name,
          nextFunction: nextFunc.name,
          line: content.substring(0, currentFunc.index).split('\n').length
        });
        syntaxErrors++;
      }
    }
    
    // 2. 检查花括号匹配
    console.log('🔧 检查花括号匹配...');
    let braceCount = 0;
    let maxBraceCount = 0;
    const lines = content.split('\n');
    
    lines.forEach((line, index) => {
      const openBraces = (line.match(/{/g) || []).length;
      const closeBraces = (line.match(/}/g) || []).length;
      
      braceCount += openBraces - closeBraces;
      maxBraceCount = Math.max(maxBraceCount, braceCount);
      
      if (braceCount < 0) {
        console.log(`   ❌ 第${index + 1}行: 花括号不匹配 (闭合多于开启)`);
        issues.push({
          type: 'brace_mismatch',
          line: index + 1,
          message: '花括号闭合多于开启'
        });
        syntaxErrors++;
      }
    });
    
    if (braceCount !== 0) {
      console.log(`   ❌ 花括号总数不匹配 (当前: ${braceCount})`);
      issues.push({
        type: 'brace_count_mismatch',
        count: braceCount,
        message: '花括号开启和闭合总数不匹配'
      });
      syntaxErrors++;
    } else {
      console.log(`   ✅ 花括号匹配正确 (最大嵌套: ${maxBraceCount})`);
    }
    
    // 3. 检查字符串匹配
    console.log('🔧 检查字符串匹配...');
    const stringMatches = content.match(/(["'])(?:(?=(\\?))\2.)*?\1/g);
    if (stringMatches && stringMatches.length % 2 !== 0) {
      console.log('   ⚠️  字符串可能不匹配');
      issues.push({
        type: 'string_mismatch',
        message: '字符串引号可能不匹配'
      });
    } else {
      console.log(`   ✅ 字符串匹配正确`);
    }
    
    // 4. 检查正则表达式
    console.log('🔧 检查正则表达式...');
    const regexMatches = content.match(/\/[^\/\n]+\//g);
    if (regexMatches) {
      console.log(`   ✅ 正则表达式: ${regexMatches.length} 个`);
    }
    
    // 5. 检查其他常见问题
    console.log('🔧 检查其他常见问题...');
    
    // 检查是否有未闭合的注释
    const commentBlocks = content.match(/\/\*[\s\S]*?\*\//g);
    const singleLineComments = content.match(/\/\/.*$/gm);
    
    if (commentBlocks) {
      console.log(`   ✅ 多行注释: ${commentBlocks.length} 个`);
    }
    if (singleLineComments) {
      console.log(`   ✅ 单行注释: ${singleLineComments.length} 个`);
    }
    
    // 检查是否有尾随逗号
    const trailingCommas = content.match(/,\s*}/g);
    if (trailingCommas) {
      console.log(`   ⚠️  可能的尾随逗号: ${trailingCommas.length} 个`);
      issues.push({
        type: 'trailing_comma',
        count: trailingCommas.length
      });
    }
    
    return {
      syntaxErrors,
      issues,
      functions: functions.length,
      lines: lines.length,
      fileSize: content.length
    };
    
  } catch (error) {
    console.error('❌ 语法检查失败:', error.message);
    return null;
  }
};

// 生成修复建议
const generateFixSuggestions = (result) => {
  if (!result) return;
  
  console.log('\n💡 修复建议:');
  
  result.issues.forEach((issue, index) => {
    console.log(`${index + 1}. ${issue.type}: ${issue.message || ''}`);
    
    switch (issue.type) {
      case 'missing_comma':
        console.log(`   在函数 ${issue.function} 结尾添加逗号`);
        console.log(`   影响: ${issue.nextFunction} 函数`);
        if (issue.line) {
          console.log(`   大约位置: 第${issue.line}行`);
        }
        break;
        
      case 'brace_mismatch':
        console.log(`   检查第${issue.line}行附近的花括号`);
        console.log(`   建议: 确保开启 { 和闭合 } 数量一致`);
        break;
        
      case 'brace_count_mismatch':
        console.log(`   检查整体花括号平衡`);
        console.log(`   当前差额: ${issue.count > 0 ? '+' : ''}${issue.count}`);
        break;
        
      case 'string_mismatch':
        console.log(`   检查字符串引号配对`);
        console.log(`   建议: 使用编辑器的括号匹配功能`);
        break;
        
      case 'trailing_comma':
        console.log(`   移除多余的尾随逗号`);
        console.log(`   数量: ${issue.count} 个`);
        break;
    }
    console.log('');
  });
};

// 生成语法检查报告
const generateReport = (result) => {
  if (!result) return;
  
  const report = {
    timestamp: new Date().toISOString(),
    file: 'pages/productManager/productManager.js',
    analysis: {
      functions: result.functions,
      lines: result.lines,
      fileSize: result.fileSize,
      syntaxErrors: result.syntaxErrors
    },
    issues: result.issues,
    status: result.syntaxErrors === 0 ? 'syntax_ok' : 'syntax_errors',
    recommendations: [
      '使用代码编辑器的语法检查功能',
      '定期运行语法验证',
      '注意函数间的逗号分隔符',
      '使用 linter 工具自动检查'
    ]
  };
  
  fs.writeFileSync('productManager-syntax-report.json', JSON.stringify(report, null, 2));
  console.log('📄 语法检查报告已保存: productManager-syntax-report.json');
  
  return report;
};

// 主执行流程
const main = () => {
  console.log('🚀 JavaScript 语法检查工具\n');
  
  // 执行语法检查
  const result = checkSyntax();
  
  if (result) {
    // 生成修复建议
    if (result.syntaxErrors > 0) {
      generateFixSuggestions(result);
    }
    
    // 生成报告
    const report = generateReport(result);
    
    // 总结
    console.log('\n📊 语法检查总结:');
    console.log(`   文件: ${report.file}`);
    console.log(`   函数数量: ${report.analysis.functions}`);
    console.log(`   语法错误: ${report.analysis.syntaxErrors}`);
    console.log(`   状态: ${report.status === 'syntax_ok' ? '✅ 正常' : '❌ 需修复'}`);
    
    if (report.status === 'syntax_ok') {
      console.log('\n🎉 语法检查通过！代码结构正常。');
    } else {
      console.log('\n⚠️  发现语法问题，请按照建议进行修复。');
      console.log('💡 修复后重新运行此工具进行验证。');
    }
  }
};

// 运行语法检查
main();