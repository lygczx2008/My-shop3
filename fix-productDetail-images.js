// 修复 productDetail.js 图片加载错误的脚本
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
    const newFunction = `onImageLoadError: function(e) {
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
  }`;
    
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
    /binderror="onImageLoadError" data-index="{{index}}" data-type="avatar"/g,
    'binderror="onImageLoadError" data-index="{{parentIndex}}" data-type="avatar"'
  );
  
  fs.writeFileSync(productDetailWXMLPath, fixedWXML);
  console.log('✅ WXML 事件绑定已修复');
  
} catch (error) {
  console.error('❌ 修复 WXML 文件失败:', error.message);
}

console.log('\n🎉 修复完成！');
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
