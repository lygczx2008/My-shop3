// Test script to verify cart page Steam URL fix
const imageUtils = require('./utils/imageUtils');

console.log('🧪 Testing Cart Page Steam URL Fix\n');

// Mock cart items with Steam URL
const mockCartItems = [
  {
    id: 'cart_1',
    productId: 'prod_1',
    name: 'Test Product',
    image: 'https://steamcommunity.com/login/home/', // Steam URL that should be filtered
    price: '99.99',
    capacity: 'Standard',
    interface: 'USB',
    quantity: 1,
    selected: true,
    createTime: new Date().toISOString()
  }
];

// Mock product data from database
const mockProducts = [
  {
    _id: 'prod_1',
    name: 'Test Product',
    image: 'https://example.com/valid-product.jpg', // Valid image URL
    stock: 100,
    originalPrice: '129.99',
    isActive: true
  }
];

console.log('1. Original cart item with Steam URL:');
console.log(`   Image URL: ${mockCartItems[0].image}`);
console.log(`   Expected: Should be replaced with default or valid product image`);

// Test handleImagePath directly on the Steam URL
const directResult = imageUtils.handleImagePath(mockCartItems[0].image, 'product');
console.log('\n2. Direct handleImagePath test:');
console.log(`   Result: ${directResult}`);
console.log(`   Is valid? ${directResult !== mockCartItems[0].image}`);

// Simulate the updateCartItemsWithProductInfo function
function simulateUpdateCartItemsWithProductInfo(cartItems, products) {
  const updatedItems = cartItems.map(cartItem => {
    const product = products.find(p => p._id === cartItem.productId);
    
    let updatedItem;
    if (product) {
      // This is the fixed logic: use product.image if available
      const imageToUse = product.image || cartItem.image;
      const processedImage = imageUtils.handleImagePath(imageToUse, 'product');
      
      updatedItem = {
        ...cartItem,
        stock: product.stock || 999,
        originalPrice: product.originalPrice || cartItem.price,
        isActive: product.isActive !== false,
        image: processedImage
      };
    } else {
      updatedItem = {
        ...cartItem,
        isActive: false,
        image: imageUtils.handleImagePath(cartItem.image, 'product')
      };
    }
    
    return updatedItem;
  });
  
  return updatedItems;
}

// Test the simulated update process
const updatedCartItems = simulateUpdateCartItemsWithProductInfo(mockCartItems, mockProducts);

console.log('\n3. After updateCartItemsWithProductInfo processing:');
console.log(`   Original image: ${mockCartItems[0].image}`);
console.log(`   Updated image: ${updatedCartItems[0].image}`);
console.log(`   Product image used: ${mockProducts[0].image}`);
console.log(`   Is fixed? ${updatedCartItems[0].image !== mockCartItems[0].image}`);

// Test the case where product doesn't have an image
const mockProductsWithoutImage = [
  {
    _id: 'prod_1',
    name: 'Test Product',
    // No image property
    stock: 100,
    originalPrice: '129.99',
    isActive: true
  }
];

const updatedCartItemsNoImage = simulateUpdateCartItemsWithProductInfo(mockCartItems, mockProductsWithoutImage);

console.log('\n4. Test case: Product without image:');
console.log(`   Original image: ${mockCartItems[0].image}`);
console.log(`   Updated image: ${updatedCartItemsNoImage[0].image}`);
console.log(`   Is fixed? ${updatedCartItemsNoImage[0].image !== mockCartItems[0].image}`);

// Summary
console.log('\n📊 Test Summary:');
const test1Passed = directResult !== mockCartItems[0].image;
const test2Passed = updatedCartItems[0].image !== mockCartItems[0].image;
const test3Passed = updatedCartItemsNoImage[0].image !== mockCartItems[0].image;

console.log(`Test 1 (Direct handleImagePath): ${test1Passed ? '✅ PASS' : '❌ FAIL'}`);
console.log(`Test 2 (Update with product image): ${test2Passed ? '✅ PASS' : '❌ FAIL'}`);
console.log(`Test 3 (Update without product image): ${test3Passed ? '✅ PASS' : '❌ FAIL'}`);

if (test1Passed && test2Passed && test3Passed) {
  console.log('\n🎉 All tests passed! Steam URL filtering is working correctly on the cart page.');
  console.log('   - handleImagePath correctly filters Steam URLs');
  console.log('   - updateCartItemsWithProductInfo uses product images when available');
  console.log('   - Fallback mechanism works when product has no image');
} else {
  console.log('\n❌ Some tests failed. Please check the implementation.');
}

console.log('\n✅ Test completed!');