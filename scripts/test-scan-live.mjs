import fs from 'fs';
import path from 'path';

const imagePath = process.argv[2];
const baseUrl = process.env.SCAN_TEST_URL || 'http://localhost:3000';

if (!imagePath) {
  console.error('Usage: node scripts/test-scan-live.mjs <path-to-receipt.jpg>');
  process.exit(1);
}

const bytes = fs.readFileSync(path.resolve(imagePath));
const ext = path.extname(imagePath).toLowerCase();
const mimeType = ext === '.png' ? 'image/png' : 'image/jpeg';

const res = await fetch(`${baseUrl}/api/scan-receipt`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ mimeType, imageBase64: bytes.toString('base64') }),
});

console.log('Status:', res.status);
console.log(JSON.stringify(await res.json(), null, 2));
