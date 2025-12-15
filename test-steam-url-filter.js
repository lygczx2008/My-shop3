// Test script to verify Steam URL filtering
const imageUtils = require('./utils/imageUtils');

console.log('🧪 Testing Steam URL Filtering\n');

// Test cases with various Steam URLs
const testCases = [
  // Steam community URLs (should be rejected)
  {
    url: 'https://steamcommunity.com/login/home/',
    expected: false,
    description: 'Steam login page URL'
  },
  {
    url: 'https://steamcommunity.com/profiles/123456789',
    expected: false,
    description: 'Steam profile URL'
  },
  {
    url: 'https://steamcommunity.com/id/testuser/',
    expected: false,
    description: 'Steam custom URL'
  },
  
  // Steam powered URLs (should be rejected)
  {
    url: 'https://steampowered.com/',
    expected: false,
    description: 'Steam powered homepage'
  },
  {
    url: 'https://store.steampowered.com/',
    expected: false,
    description: 'Steam store URL'
  },
  
  // Steam CDN URLs (should be rejected)
  {
    url: 'https://steamcdn.akamaihd.net/steam/apps/1000/header.jpg',
    expected: false,
    description: 'Steam CDN URL'
  },
  {
    url: 'https://steamuserimages.akamaihd.net/ugc/1234567890123456789/',
    expected: false,
    description: 'Steam user images URL'
  },
  
  // Valid non-Steam URLs (should be accepted)
  {
    url: 'https://example.com/product.jpg',
    expected: true,
    description: 'Valid HTTP image URL'
  },
  {
    url: 'https://cdn.example.com/image.png',
    expected: true,
    description: 'Valid CDN image URL'
  },
  {
    url: 'https://example.com/images/product/123.jpg?w=800',
    expected: true,
    description: 'Valid image URL with query parameters'
  },
  {
    url: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    expected: true,
    description: 'Valid data URL'
  },
  
  // Invalid non-Steam URLs (should be rejected)
  {
    url: 'https://example.com/login',
    expected: false,
    description: 'Non-image URL with login path'
  },
  {
    url: 'https://example.com/page.html',
    expected: false,
    description: 'HTML page URL'
  },
  {
    url: 'javascript:alert(1)',
    expected: false,
    description: 'JavaScript URL'
  },
  {
    url: 'about:blank',
    expected: false,
    description: 'About blank URL'
  }
];

// Run tests
let passed = 0;
let failed = 0;

testCases.forEach((testCase, index) => {
  const result = imageUtils.isValidImageUrl(testCase.url);
  const status = result === testCase.expected ? '✅ PASS' : '❌ FAIL';
  
  console.log(`${index + 1}. ${status} ${testCase.description}`);
  console.log(`   URL: ${testCase.url}`);
  console.log(`   Expected: ${testCase.expected}, Got: ${result}`);
  
  if (result === testCase.expected) {
    passed++;
  } else {
    failed++;
    console.log(`   ❌ ERROR: Result mismatch!`);
  }
  
  console.log('');
});

// Summary
console.log('📊 Test Summary');
console.log(`Total tests: ${testCases.length}`);
console.log(`Passed: ${passed}`);
console.log(`Failed: ${failed}`);
console.log(`Success rate: ${((passed / testCases.length) * 100).toFixed(1)}%`);

if (failed === 0) {
  console.log('\n🎉 All tests passed! Steam URL filtering is working correctly.');
  process.exit(0);
} else {
  console.log('\n❌ Some tests failed. Please check the imageUtils.js implementation.');
  process.exit(1);
}