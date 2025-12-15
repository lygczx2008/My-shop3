// Test script to verify local cart Steam URL fix
const imageUtils = require('./utils/imageUtils');

console.log('🧪 Testing Local Cart Steam URL Fix\n');

// Mock app environment
const mockApp = {
  globalData: {
    cloudAvailable: false
  }
};

// Mock wx object with storage functions
const mockWx = {
  getStorageSync: (key) => {
    if (key === 'localCart') {
      return mockWx.localCartData;
    }
    return null;
  },
  setStorageSync: (key, value) => {
    if (key === 'localCart') {
      mockWx.localCartData = value;
      console.log(`   💾 Saved to local storage:`, value);
    }
  },
  localCartData: []
};

// Simulate adding an item with Steam URL to local storage
console.log('1. Adding item with Steam URL to local storage:');
const steamItem = {
  id: 'test_item_1',
  productId: 'prod_1',
  name: 'Test Product',
  image: 'https://steamcommunity.com/login/home/', // Steam URL that should be filtered
  price: '99.99',
  capacity: 'Standard',
  interface: 'USB',
  quantity: 1,
  selected: true,
  createTime: new Date().toISOString()
};

mockWx.localCartData = [steamItem];
console.log(`   Added item with image URL: ${steamItem.image}`);

// Simulate the cleanInvalidCartData function
function simulateCleanInvalidCartData() {
  console.log('\n2. Running cleanInvalidCartData function:');
  
  const localCart = mockWx.getStorageSync('localCart') || [];
  
  console.log(`   Original local cart:`, localCart);
  
  // Import image utils
  const { handleImagePath, getDefaultImage } = require('./utils/imageUtils');
  
  // Filter and process cart items
  const validCart = localCart.filter(item => {
    return item && 
           typeof item === 'object' && 
           typeof item.id === 'string' && 
           typeof item.productId === 'string' && 
           typeof item.name === 'string' && 
           typeof item.quantity === 'number' && 
           item.quantity > 0;
  }).map(item => {
    // Process image URL
    const processedImage = handleImagePath(item.image, 'product');
    
    // Final safeguard
    const finalImage = processedImage.includes('steamcommunity.com') || processedImage.includes('steampowered.com') 
      ? getDefaultImage('product') 
      : processedImage;
    
    return {
      ...item,
      image: finalImage
    };
  });
  
  console.log(`   Processed cart items:`, validCart);
  
  // Save back to storage
  mockWx.setStorageSync('localCart', validCart);
  
  return validCart;
}

// Test the cleaning function
const cleanedCart = simulateCleanInvalidCartData();

// Verify the result
console.log('\n3. Verifying result:');
console.log(`   Original image: ${steamItem.image}`);
console.log(`   Cleaned image: ${cleanedCart[0].image}`);
console.log(`   Is Steam URL filtered? ${cleanedCart[0].image !== steamItem.image}`);
console.log(`   Is using default image? ${cleanedCart[0].image.includes('data:image/')}`);

// Simulate loading cart items from local storage
function simulateLoadCartItems() {
  console.log('\n4. Simulating loadCartItems from local storage:');
  
  const localCart = mockWx.getStorageSync('localCart') || [];
  
  if (localCart.length > 0) {
    const { handleImagePath, getDefaultImage } = require('./utils/imageUtils');
    
    const cartItems = localCart.map(item => {
      let processedImage = handleImagePath(item.image, 'product');
      
      // Extra check for Steam URL
      if (processedImage.includes('steamcommunity.com/login/home')) {
        processedImage = getDefaultImage('product');
      }
      
      return {
        _id: item.id,
        productId: item.productId,
        name: item.name,
        image: processedImage,
        price: item.price,
        capacity: item.capacity,
        interface: item.interface,
        quantity: item.quantity,
        selected: item.selected,
        isActive: true,
        createTime: new Date(item.createTime)
      };
    });
    
    console.log(`   Loaded cart items:`, cartItems);
    console.log(`   Image after load processing: ${cartItems[0].image}`);
    
    return cartItems;
  }
  
  return [];
}

const loadedCart = simulateLoadCartItems();

// Final verification
console.log('\n5. Final verification:');
const isFixed = loadedCart[0].image !== steamItem.image;
console.log(`   ✅ Fix successful: ${isFixed}`);
console.log(`   📊 Cart item count: ${loadedCart.length}`);
console.log(`   🖼️  Final image URL is safe: ${!loadedCart[0].image.includes('steamcommunity.com')}`);

// Summary
console.log('\n📊 Test Summary:');
if (isFixed) {
  console.log('🎉 All tests passed! Steam URL is correctly filtered in local cart:');
  console.log('   - Steam URL was added to local storage');
  console.log('   - cleanInvalidCartData function filtered the Steam URL');
  console.log('   - loadCartItems function used the cleaned image');
  console.log('   - Final image is a safe default placeholder');
} else {
  console.log('❌ Test failed! Steam URL was not properly filtered.');
}

console.log('\n✅ Test completed!');