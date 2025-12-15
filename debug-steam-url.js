// Debug script to identify why Steam URLs are still being loaded
const imageUtils = require('./utils/imageUtils');

console.log('=== Debug Steam URL Issue ===\n');

// The problematic URL from the error message
const problematicUrl = 'https://steamcommunity.com/login/home/';

console.log('Testing URL:', problematicUrl);

// Step 1: Check the direct result of isValidImageUrl
console.log('\n1. isValidImageUrl result:', imageUtils.isValidImageUrl(problematicUrl));

// Step 2: Check the handleImagePath result
console.log('\n2. handleImagePath result:', imageUtils.handleImagePath(problematicUrl, 'product'));

// Step 3: Debug the isValidImageUrl function step by step
console.log('\n3. Debugging isValidImageUrl step by step:');

// Check if the URL is a string
console.log('   - Is string:', typeof problematicUrl === 'string');

// Check Steam patterns
const steamPatterns = [
  /steamcommunity\.com/i,
  /steampowered\.com/i,
  /steamcdn\.akamaihd\.net/i,
  /steamuserimages\.akamaihd\.net/i
];

for (const pattern of steamPatterns) {
  console.log(`   - Matches ${pattern}`, pattern.test(problematicUrl));
}

// Check valid extensions
const validExtensions = /\.(jpg|jpeg|png|gif|webp|svg|bmp|ico|tiff)$/i;
console.log('   - Has valid extension:', validExtensions.test(problematicUrl));

// Check valid MIME types
const validMimeTypes = /^data:image\//i;
console.log('   - Is data URL:', validMimeTypes.test(problematicUrl));

// Check invalid patterns
const invalidPatterns = [
  /about:blank/i,
  /javascript:/i,
  /data:text\/html/i,
  /data:text\/plain/i,
  /mailto:/i,
  /tel:/i,
  /\/login/i,
  /\/auth/i,
  /\/signin/i,
  /\/sign-up/i,
  /\/error/i,
  /404/i,
  /500/i,
  /\/fail/i,
  /\/home\/?$/i,
  /\/index\.php/i,
  /\/index\.html/i
];

console.log('   - Invalid patterns matched:');
for (const pattern of invalidPatterns) {
  if (pattern.test(problematicUrl)) {
    console.log(`     - ${pattern}`);
  }
}

// Check CDN patterns
const cdnImagePatterns = [
  /\/image\//i,
  /\/img\//i,
  /\/pic\//i,
  /\/photo\//i,
  /\/photos\//i,
  /\/images\//i,
  /\/pics\//i,
  /\/cdn\//i,
  /\/static\//i,
  /\/assets\//i
];

console.log('   - CDN patterns matched:');
for (const pattern of cdnImagePatterns) {
  if (pattern.test(problematicUrl)) {
    console.log(`     - ${pattern}`);
  }
}

// Check CDN domains
const cdnDomains = [
  'cdn.',
  'static.',
  's3.amazonaws.com',
  'cloudfront.net',
  'akamaihd.net',
  'aliyuncs.com',
  'qiniu.com',
  'tencent-cloud.com',
  'upyun.com'
];

console.log('   - CDN domains matched:');
for (const domain of cdnDomains) {
  if (problematicUrl.includes(domain)) {
    console.log(`     - ${domain}`);
  }
}

// Check image params
const imageParams = [
  '?imageView',
  '?x-oss-process',
  '?w=',
  '?h=',
  '?quality=',
  '?format=',
  '?resize=',
  '?crop='
];

console.log('   - Image params matched:');
for (const param of imageParams) {
  if (problematicUrl.includes(param)) {
    console.log(`     - ${param}`);
  }
}

// Check if it's an HTTP URL
const isHttpUrl = /^https?:\/\//i.test(problematicUrl);
console.log('   - Is HTTP URL:', isHttpUrl);

// Calculate if it's a CDN image
const isCdnImage = cdnImagePatterns.some(pattern => pattern.test(problematicUrl)) ||
                   cdnDomains.some(domain => problematicUrl.includes(domain)) ||
                   imageParams.some(param => problematicUrl.includes(param));
console.log('   - Is CDN image:', isCdnImage);

// Calculate final result
const finalResult = isHttpUrl && isCdnImage;
console.log('   - Final result of isValidImageUrl:', finalResult);

console.log('\n=== Debug Complete ===');