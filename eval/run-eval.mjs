import fs from 'fs';
import path from 'path';
import { performance } from 'perf_hooks';

const receiptsDir = path.resolve('eval/receipts');
if (!fs.existsSync(receiptsDir)) {
  console.log('No eval/receipts directory found.');
  process.exit(0);
}

const imageExts = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const files = fs
  .readdirSync(receiptsDir)
  .filter((f) => imageExts.has(path.extname(f).toLowerCase()))
  .sort();

if (files.length === 0) {
  console.log('eval/receipts is empty. Add at least 20 anonymized receipt photos + *.expected.json files to run benchmarks.');
  process.exit(0);
}

let peakRss = 0;
const startAll = performance.now();
console.log(`Found ${files.length} receipt(s) in eval/receipts.`);

for (const file of files) {
  const base = file.slice(0, -path.extname(file).length);
  const expectedPath = path.join(receiptsDir, `${base}.expected.json`);
  const hasExpected = fs.existsSync(expectedPath);
  const rss = process.memoryUsage().rss;
  if (rss > peakRss) peakRss = rss;
  console.log(`- ${file} (expected JSON: ${hasExpected ? 'yes' : 'missing'})`);
}

const elapsedMs = Math.round(performance.now() - startAll);
console.log(`\nHarness ready. Elapsed: ${elapsedMs}ms, Peak RSS: ${(peakRss / 1024 / 1024).toFixed(1)} MB.`);
