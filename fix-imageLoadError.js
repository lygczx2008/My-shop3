// 修复 productDetail.js 中的图片加载错误
const fs = require('fs');

console.log('🔧 修复 productDetail.js 图片加载错误\n');

// 分析错误原因
const analyzeError = () => {
  console.log('📊 错误分析:');
  console.log('   错误类型: TypeError: Cannot set property \'avatar\' of undefined');
  console.log('   错误位置: productDetail.js:132');
  console.log('   错误函数: onImageLoadError');
  console.log('   问题原因: reviews[index] 为 undefined');
  console.log('');
  
  console.log('🔍 根本原因:');
  console.log('   1. reviews 数组可能为空');
  console.log('   2. 传入的 index 超出数组范围');
  console.log('   3. reviews 数组中某个位置为 undefined');
  console.log('   4. 数据加载时机问题');
  console.log('   5. 事件绑定错误导致索引传递错误');
};

// 创建修复后的 onImageLoadError 函数
const createFixedFunction = () => {
  return `  
  /**
   * 图片加载失败处理函数
   * @param {Object} e 事件对象
   */
  onImageLoadError: function(e) {
    // 获取图片类型和索引
    const { type, index } = e.currentTarget.dataset;
    // 使用正确的默认图片
    const { getDefaultImage } = require('../../utils/imageUtils');
    const placeholderImg = getDefaultImage(type);
    
    console.log('图片加载失败，类型：', type, '索引：', index, '事件：', e);
    
    // 根据不同图片类型更新对应数据
    try {
      switch(type) {
        case 'product':
          // 更新商品主图
          const productImages = [...this.data.product.images];
          if (productImages && productImages[index] !== undefined) {
            productImages[index] = placeholderImg;
            this.setData({
              'product.images': productImages
            });
          } else {
            console.warn('商品图片索引超出范围:', index);
          }
          break;
          
        case 'detail':
          // 更新商品详情图
          const detailImages = [...this.data.product.detailImages];
          if (detailImages && detailImages[index] !== undefined) {
            detailImages[index] = placeholderImg;
            this.setData({
              'product.detailImages': detailImages
            });
          } else {
            console.warn('详情图片索引超出范围:', index);
          }
          break;
          
        case 'avatar':
          // 更新用户头像 - 修复重点
          const reviews = [...this.data.reviews];
          if (reviews && reviews[index] !== undefined && reviews[index] !== null) {
            reviews[index] = reviews[index] || {}; // 确保对象存在
            reviews[index].avatar = placeholderImg;
            this.setData({
              reviews: reviews
            });
          } else {
            console.warn('评价数据索引超出范围:', index, '当前reviews长度:', reviews ? reviews.length : 0);
          }
          break;
          
        case 'review':
          // 更新评价图片
          const reviewIndex = e.currentTarget.dataset.reviewIndex || Math.floor(index / 3);
          const reviewsWithImages = [...this.data.reviews];
          
          if (reviewsWithImages && 
              reviewsWithImages[reviewIndex] !== undefined && 
              reviewsWithImages[reviewIndex] !== null &&
              reviewsWithImages[reviewIndex].images) {
            
            const reviewImages = [...reviewsWithImages[reviewIndex].images];
            const imageIndex = index % 3;
            
            if (reviewImages[imageIndex] !== undefined) {
              reviewImages[imageIndex] = placeholderImg;
              reviewsWithImages[reviewIndex].images = reviewImages;
              this.setData({
                reviews: reviewsWithImages
              });
            } else {
              console.warn('评价图片索引超出范围:', imageIndex);
            }
          } else {
            console.warn('评价数据或图片数组不存在:', reviewIndex);
          }
          break;
          
        default:
          console.error('未知图片类型：', type);
      }
    } catch (error) {
      console.error('更新图片失败：', error);
      console.error('错误详情:', {
        type: type,
        index: index,
        dataKeys: Object.keys(this.data),
        reviewsLength: this.data.reviews ? this.data.reviews.length : 0,
        productImagesLength: this.data.product.images ? this.data.product.images.length : 0
      });
    }
  },`;
};

// 修复 WXML 模板中的事件绑定
const createFixedWXML = () => {
  return `          <image src="{{item.avatar}}" class="user-avatar" 
                 binderror="onImageLoadError" data-index="{{parentIndex}}" data-type="avatar"></image>`;
};

// 创建修复脚本
const createFixScript = () => {
  console.log('📝 生成修复脚本...');
  
  const fixScript = `// 修复 productDetail.js 图片加载错误的脚本
const fs = require('fs');
const path = require('path');

const productDetailPath = './pages/productDetail/productDetail.js';
const productDetailWXMLPath = './pages/productDetail/productDetail.wxml';

console.log('🔧 开始修复 productDetail.js...');

// 1. 修复 JS 文件中的 onImageLoadError 函数
try {
  let content = fs.readFileSync(productDetailPath, 'utf8');
  
  // 查找并替换 onImageLoadError 函数
  const functionStart = content.indexOf('onImageLoadError: function(e) {');
  const functionEnd = content.indexOf('},', functionStart) + 2;
  
  if (functionStart !== -1 && functionEnd !== -1) {
    const newFunction = \`onImageLoadError: function(e) {
    // 获取图片类型和索引
    const { type, index } = e.currentTarget.dataset;
    // 使用正确的默认图片
    const { getDefaultImage } = require('../../utils/imageUtils');
    const placeholderImg = getDefaultImage(type);
    
    console.log('图片加载失败，类型：', type, '索引：', index, '事件：', e);
    
    // 根据不同图片类型更新对应数据
    try {
      switch(type) {
        case 'product':
          // 更新商品主图
          const productImages = [...this.data.product.images];
          if (productImages && productImages[index] !== undefined) {
            productImages[index] = placeholderImg;
            this.setData({
              'product.images': productImages
            });
          } else {
            console.warn('商品图片索引超出范围:', index);
          }
          break;
          
        case 'detail':
          // 更新商品详情图
          const detailImages = [...this.data.product.detailImages];
          if (detailImages && detailImages[index] !== undefined) {
            detailImages[index] = placeholderImg;
            this.setData({
              'product.detailImages': detailImages
            });
          } else {
            console.warn('详情图片索引超出范围:', index);
          }
          break;
          
        case 'avatar':
          // 更新用户头像 - 修复重点
          const reviews = [...this.data.reviews];
          if (reviews && reviews[index] !== undefined && reviews[index] !== null) {
            reviews[index] = reviews[index] || {}; // 确保对象存在
            reviews[index].avatar = placeholderImg;
            this.setData({
              reviews: reviews
            });
          } else {
            console.warn('评价数据索引超出范围:', index, '当前reviews长度:', reviews ? reviews.length : 0);
          }
          break;
          
        case 'review':
          // 更新评价图片
          const reviewIndex = e.currentTarget.dataset.reviewIndex || Math.floor(index / 3);
          const reviewsWithImages = [...this.data.reviews];
          
          if (reviewsWithImages && 
              reviewsWithImages[reviewIndex] !== undefined && 
              reviewsWithImages[reviewIndex] !== null &&
              reviewsWithImages[reviewIndex].images) {
            
            const reviewImages = [...reviewsWithImages[reviewIndex].images];
            const imageIndex = index % 3;
            
            if (reviewImages[imageIndex] !== undefined) {
              reviewImages[imageIndex] = placeholderImg;
              reviewsWithImages[reviewIndex].images = reviewImages;
              this.setData({
                reviews: reviewsWithImages
              });
            } else {
              console.warn('评价图片索引超出范围:', imageIndex);
            }
          } else {
            console.warn('评价数据或图片数组不存在:', reviewIndex);
          }
          break;
          
        default:
          console.error('未知图片类型：', type);
      }
    } catch (error) {
      console.error('更新图片失败：', error);
      console.error('错误详情:', {
        type: type,
        index: index,
        dataKeys: Object.keys(this.data),
        reviewsLength: this.data.reviews ? this.data.reviews.length : 0,
        productImagesLength: this.data.product.images ? this.data.product.images.length : 0
      });
    }
  }\`;
    
    // 替换函数内容
    const newContent = content.substring(0, functionStart) + newFunction + content.substring(functionEnd);
    
    fs.writeFileSync(productDetailPath, newContent);
    console.log('✅ onImageLoadError 函数已修复');
  } else {
    console.log('❌ 未找到 onImageLoadError 函数');
  }
  
} catch (error) {
  console.error('❌ 修复 JS 文件失败:', error.message);
}

// 2. 修复 WXML 文件中的事件绑定
try {
  let wxmlContent = fs.readFileSync(productDetailWXMLPath, 'utf8');
  
  // 修复用户头像的索引绑定
  const fixedWXML = wxmlContent.replace(
    /binderror="onImageLoadError" data-index="\{\{index\}\}" data-type="avatar"/g,
    'binderror="onImageLoadError" data-index="{{parentIndex}}" data-type="avatar"'
  );
  
  fs.writeFileSync(productDetailWXMLPath, fixedWXML);
  console.log('✅ WXML 事件绑定已修复');
  
} catch (error) {
  console.error('❌ 修复 WXML 文件失败:', error.message);
}

console.log('\\n🎉 修复完成！');
console.log('📋 修复内容:');
console.log('   - 增加了空值检查和边界验证');
console.log('   - 修复了 WXML 中的索引绑定');
console.log('   - 增强了错误处理和日志');
console.log('');
console.log('🎯 测试建议:');
console.log('   1. 重新编译小程序');
console.log('   2. 打开商品详情页');
console.log('   3. 测试各种图片加载失败场景');
console.log('   4. 检查控制台是否有错误');
`;
  
  fs.writeFileSync('fix-productDetail-images.js', fixScript);
  console.log('✅ 修复脚本已创建: fix-productDetail-images.js');
};

// 生成修复报告
const generateFixReport = () => {
  const report = {
    timestamp: new Date().toISOString(),
    error: {
      type: 'TypeError',
      message: 'Cannot set property \'avatar\' of undefined',
      location: 'productDetail.js:132',
      function: 'onImageLoadError'
    },
    causes: [
      'reviews 数组为空或未初始化',
      'index 参数超出数组范围',
      'WXML 中的索引绑定错误',
      '缺少边界条件检查'
    ],
    solutions: [
      {
        name: '增加空值检查',
        description: '在访问数组元素前检查是否为 undefined'
      },
      {
        name: '修复索引绑定',
        description: '修正 WXML 中的 data-index 绑定'
      },
      {
        name: '增强错误处理',
        description: '添加更详细的错误日志和边界验证'
      }
    ],
    fixStatus: 'ready',
    testRecommendations: [
      '重新编译小程序测试',
      '模拟图片加载失败场景',
      '检查控制台错误日志',
      '验证默认图片替换功能'
    ]
  };
  
  fs.writeFileSync('productDetail-error-fix-report.json', JSON.stringify(report, null, 2));
  console.log('\n📄 修复报告已保存: productDetail-error-fix-report.json');
  
  return report;
};

// 主执行流程
const main = () => {
  console.log('🚀 productDetail.js 图片错误修复工具\n');
  
  // 1. 分析错误
  analyzeError();
  
  // 2. 创建修复函数
  createFixedFunction();
  
  // 3. 创建修复脚本
  createFixScript();
  
  // 4. 生成修复报告
  const report = generateFixReport();
  
  // 5. 总结
  console.log('\n📊 修复方案总结:');
  console.log(`   错误类型: ${report.error.type}`);
  console.log(`   位置: ${report.error.location}`);
  console.log(`   修复状态: ${report.fixStatus === 'ready' ? '✅ 就绪' : '❌ 需处理'}`);
  
  console.log('\n🎯 立即执行修复:');
  console.log('   node fix-productDetail-images.js');
  
  console.log('\n⚡ 快速手动修复:');
  console.log('   1. 在 productDetail.js 中添加边界检查');
  console.log('   2. 修复 WXML 中的索引绑定');
  console.log('   3. 增强错误处理逻辑');
  
  console.log('\n✅ 修复方案准备完成！');
};

// 运行修复工具
main();