/**
 * 评价实时双向同步测试脚本
 * 测试'已评论'页面与'编辑评论'功能的评分实时同步
 */

const reviewEventManager = require('./utils/reviewEventManager');

class ReviewSyncTest {
  constructor() {
    this.testResults = [];
    this.testTimeout = 5000; // 测试超时时间(ms)
  }

  /**
   * 测试评分变更事件同步
   */
  async testRatingChangeSync() {
    console.log('\n=== 测试评分变更事件同步 ===');
    
    return new Promise((resolve) => {
      const testReviewData = {
        id: 'test-rating-change-001',
        productId: 'test-product-001',
        productName: '测试商品',
        rating: 3,
        score: 3,
        updateTime: new Date().toISOString()
      };

      // 注册测试监听器（使用不同的页面ID避免冲突）
      const testListenerId = 'testRatingChangeSync';
      
      reviewEventManager.on('ratingChange', testListenerId, (eventData) => {
        console.log('✅ 测试监听器收到评分变更事件:', {
          事件ID: eventData.id,
          评分: eventData.rating,
          时间戳: eventData._event.timestamp
        });

        // 验证数据完整性
        const isValid = this.validateEventData(eventData, testReviewData);
        
        this.testResults.push({
          test: '评分变更事件同步',
          status: isValid ? '通过' : '失败',
          details: {
            sourcePage: 'writeReview',
            targetPage: testListenerId,
            eventData: eventData,
            expected: testReviewData
          }
        });

        // 清理监听器
        reviewEventManager.off('ratingChange', testListenerId);
        resolve();
      });

      // 模拟writeReview页面触发评分变更
      setTimeout(() => {
        console.log('📤 writeReview页面触发评分变更事件...');
        reviewEventManager.triggerRatingChange(testReviewData, 'writeReview');
      }, 500);

      // 设置超时
      setTimeout(() => {
        console.log('❌ 评分变更事件同步测试超时');
        this.testResults.push({
          test: '评分变更事件同步',
          status: '超时',
          details: '事件监听超时，可能监听器未正确注册'
        });
        // 清理监听器
        reviewEventManager.off('ratingChange', testListenerId);
        resolve();
      }, this.testTimeout);
    });
  }

  /**
   * 测试评价更新事件同步
   */
  async testReviewUpdateSync() {
    console.log('\n=== 测试评价更新事件同步 ===');
    
    return new Promise((resolve) => {
      const testReviewData = {
        id: 'test-review-update-001',
        productId: 'test-product-002',
        productName: '测试商品2',
        rating: 5,
        score: 5,
        reviewText: '这是一个完整的评价更新测试',
        reviewImages: [],
        updateTime: new Date().toISOString()
      };

      // 注册测试监听器（使用不同的页面ID避免冲突）
      const testListenerId = 'testReviewUpdateSync';
      
      reviewEventManager.on('reviewUpdate', testListenerId, (eventData) => {
        console.log('✅ 测试监听器收到评价更新事件:', {
          事件ID: eventData.id,
          评分: eventData.rating,
          评价内容长度: eventData.reviewText?.length || 0,
          时间戳: eventData._event.timestamp
        });

        // 验证数据完整性
        const isValid = this.validateEventData(eventData, testReviewData);
        
        this.testResults.push({
          test: '评价更新事件同步',
          status: isValid ? '通过' : '失败',
          details: {
            sourcePage: 'writeReview',
            targetPage: testListenerId,
            eventData: eventData,
            expected: testReviewData
          }
        });

        // 清理监听器
        reviewEventManager.off('reviewUpdate', testListenerId);
        resolve();
      });

      // 模拟writeReview页面触发评价更新
      setTimeout(() => {
        console.log('📤 writeReview页面触发评价更新事件...');
        reviewEventManager.triggerReviewUpdate(testReviewData, 'writeReview');
      }, 500);

      // 设置超时
      setTimeout(() => {
        console.log('❌ 评价更新事件同步测试超时');
        this.testResults.push({
          test: '评价更新事件同步',
          status: '超时',
          details: '事件监听超时，可能监听器未正确注册'
        });
        // 清理监听器
        reviewEventManager.off('reviewUpdate', testListenerId);
        resolve();
      }, this.testTimeout);
    });
  }

  /**
   * 测试数据版本控制
   */
  async testDataVersionControl() {
    console.log('\n=== 测试数据版本控制 ===');
    
    return new Promise((resolve) => {
      const testReviewId = 'test-version-control-001';
      let receivedVersions = [];

      // 注册监听器
      reviewEventManager.on('ratingChange', 'testListener', (eventData) => {
        if (eventData.id === testReviewId) {
          const version = eventData._event?.version || 0;
          receivedVersions.push(version);
          console.log(`📥 收到版本 ${version} 的事件`);
        }
      });

      // 触发多次事件，验证版本控制
      setTimeout(() => {
        console.log('📤 触发版本控制测试事件...');
        
        const reviewData = {
          id: testReviewId,
          productId: 'test-product-003',
          productName: '版本控制测试商品',
          rating: 1
        };

        // 触发3次事件
        for (let i = 0; i < 3; i++) {
          setTimeout(() => {
            reviewData.rating = i + 1;
            reviewEventManager.triggerRatingChange(reviewData, 'testSource');
          }, i * 200);
        }

        // 等待所有事件处理完成
        setTimeout(() => {
          console.log('📊 接收到的版本序列:', receivedVersions);
          
          // 验证版本是否正确递增
          const isVersionCorrect = this.checkVersionSequence(receivedVersions);
          
          this.testResults.push({
            test: '数据版本控制',
            status: isVersionCorrect ? '通过' : '失败',
            details: {
              receivedVersions: receivedVersions,
              expectedSequence: [0, 1, 2]
            }
          });

          // 清理监听器
          reviewEventManager.off('ratingChange', 'testListener');
          resolve();
        }, 1000);
      }, 500);
    });
  }

  /**
   * 测试网络延迟处理
   */
  async testNetworkDelayHandling() {
    console.log('\n=== 测试网络延迟处理 ===');
    
    return new Promise((resolve) => {
      const testReviewData = {
        id: 'test-delay-001',
        productId: 'test-delay-product',
        productName: '延迟测试商品',
        rating: 4
      };

      let eventReceived = false;
      let syncStartTime = 0;

      // 注册监听器
      reviewEventManager.on('reviewUpdate', 'delayTest', (eventData) => {
        const processingTime = Date.now() - syncStartTime;
        console.log(`⏱️ 事件处理耗时: ${processingTime}ms`);
        
        eventReceived = true;
        
        this.testResults.push({
          test: '网络延迟处理',
          status: processingTime < 1000 ? '通过' : '警告',
          details: {
            processingTime: `${processingTime}ms`,
            threshold: '1000ms'
          }
        });

        // 清理监听器
        reviewEventManager.off('reviewUpdate', 'delayTest');
        resolve();
      });

      setTimeout(() => {
        syncStartTime = Date.now();
        console.log('📤 触发延迟测试事件...');
        reviewEventManager.triggerReviewUpdate(testReviewData, 'delaySource');

        // 超时检查
        setTimeout(() => {
          if (!eventReceived) {
            console.log('❌ 延迟处理测试超时');
            this.testResults.push({
              test: '网络延迟处理',
              status: '超时',
              details: '事件处理超时，可能网络延迟过大'
            });
            resolve();
          }
        }, 2000);
      }, 500);
    });
  }

  /**
   * 验证事件数据
   */
  validateEventData(actual, expected) {
    try {
      // 检查基本字段
      const requiredFields = ['id', 'productId', 'productName', 'rating'];
      for (const field of requiredFields) {
        if (actual[field] !== expected[field]) {
          console.error(`字段 ${field} 不匹配: ${actual[field]} !== ${expected[field]}`);
          return false;
        }
      }

      // 检查事件元数据
      if (!actual._event || !actual._event.timestamp) {
        console.error('事件元数据缺失');
        return false;
      }

      return true;
    } catch (error) {
      console.error('事件数据验证失败:', error);
      return false;
    }
  }

  /**
   * 检查版本序列
   */
  checkVersionSequence(versions) {
    if (versions.length === 0) return false;
    
    for (let i = 0; i < versions.length; i++) {
      if (versions[i] !== i) {
        console.error(`版本序列错误: 期望 ${i}, 实际 ${versions[i]}`);
        return false;
      }
    }
    
    return true;
  }

  /**
   * 运行所有测试
   */
  async runAllTests() {
    console.log('🚀 开始评价实时双向同步测试...\n');

    try {
      await this.testRatingChangeSync();
      await this.testReviewUpdateSync();
      await this.testDataVersionControl();
      await this.testNetworkDelayHandling();

      // 输出测试结果
      this.printTestResults();

    } catch (error) {
      console.error('测试执行失败:', error);
    }
  }

  /**
   * 打印测试结果
   */
  printTestResults() {
    console.log('\n=== 测试结果汇总 ===');
    
    let passed = 0;
    let failed = 0;
    let warnings = 0;

    this.testResults.forEach((result, index) => {
      const statusIcon = result.status === '通过' ? '✅' : 
                        result.status === '警告' ? '⚠️' : '❌';
      
      console.log(`${index + 1}. ${statusIcon} ${result.test}: ${result.status}`);
      
      if (result.status === '通过') passed++;
      else if (result.status === '警告') warnings++;
      else failed++;

      // 输出详细信息
      if (result.details) {
        console.log('   详细信息:', JSON.stringify(result.details, null, 2));
      }
    });

    console.log(`\n📊 测试统计:`);
    console.log(`   ✅ 通过: ${passed}`);
    console.log(`   ⚠️ 警告: ${warnings}`);
    console.log(`   ❌ 失败: ${failed}`);
    
    if (failed === 0 && warnings === 0) {
      console.log('\n🎉 所有测试通过！实时双向同步功能正常工作。');
    } else if (failed === 0) {
      console.log('\n⚠️ 测试完成，有警告但无失败。');
    } else {
      console.log('\n❌ 测试失败，请检查实现代码。');
    }
  }
}

// 运行测试
if (require.main === module) {
  const testRunner = new ReviewSyncTest();
  testRunner.runAllTests();
}

module.exports = ReviewSyncTest;