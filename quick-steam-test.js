// Quick test to verify Steam URL filtering
const imageUtils = require('./utils/imageUtils');

console.log('🧪 Quick Steam URL Test\n');

// Test the specific URL causing the error
const problematicUrl = 'https://steamcommunity.com/login/home/';
console.log(`Testing problematic URL: ${problematicUrl}`);

// Test isValidImageUrl function
const isValid = imageUtils.isValidImageUrl(problematicUrl);
console.log(`isValidImageUrl result: ${isValid}`);
console.log(`Expected: false`);

// Test handleImagePath function
const handledUrl = imageUtils.handleImagePath(problematicUrl, 'product');
console.log(`\nhandleImagePath result: ${handledUrl}`);
console.log(`Expected: a default image URL (not the original Steam URL)`);

// Verify the result
if (!isValid && handledUrl !== problematicUrl) {
  console.log('\n✅ SUCCESS: Steam URL is correctly filtered!');
  console.log('   - isValidImageUrl correctly identified the URL as invalid');
  console.log('   - handleImagePath correctly replaced it with a default image');
} else {
  console.log('\n❌ FAILURE: Steam URL filtering is not working correctly!');
}

console.log('\n✅ Test completed!');