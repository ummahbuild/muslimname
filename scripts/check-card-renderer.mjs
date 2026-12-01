import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const manifest = JSON.parse(readFileSync('dist/.vite/manifest.json', 'utf8'));
const renderer = Object.keys(manifest).find(key => key.includes('html2canvas'));
const detail = Object.keys(manifest).find(key => key.endsWith('/NameDetail.tsx'));
const home = 'src/pages/Index.tsx';
assert.ok(renderer && manifest[renderer].isDynamicEntry, 'Keep the image renderer behind an explicit dynamic import');
assert.ok(detail, 'Retain the name-detail route');
assert.ok(manifest[home]?.isDynamicEntry, 'Home must stay behind its route boundary');
function closure(key, seen = new Set()) {
  if (seen.has(key)) return seen;
  assert.ok(manifest[key], `Missing manifest entry ${key}`);
  seen.add(key);
  for (const child of manifest[key].imports ?? []) closure(child, seen);
  return seen;
}
assert.ok(!closure('index.html').has(home), 'Shared entry must not eagerly import home');

// Retain the original complete home/detail budgets, counting the shared entry
// as well as the selected route so moving code cannot make these checks weaker.
for (const [entry, maxRaw, maxGzip] of [[home, 1750000, 475000], [detail, 1800000, 500000], ['src/pages/PrivacyPage.tsx', 650000, 200000], ['src/pages/TermsPage.tsx', 650000, 200000]]) {
  const seen = new Set([...closure('index.html'), ...closure(entry)]);
  assert.ok(!seen.has(renderer), `${entry} must not eagerly fetch the image renderer`);
  const files = [...seen].map(key => manifest[key].file).filter(file => file.endsWith('.js'));
  if (entry === home) {
    assert.ok(!files.some(file => /\/data-blogs-/.test(file)), 'Home must load article previews, not full article bodies');
  }
  if (entry.endsWith('/PrivacyPage.tsx') || entry.endsWith('/TermsPage.tsx')) {
    assert.ok(!files.some(file => /\/data-(?:names|mapping|blogs)-/.test(file)), `${entry} must not load unrelated name/mapping/article catalogues`);
  }
  const requestBudget = entry === home ? 7 : entry === detail ? 8 : 4;
  assert.ok(files.length <= requestBudget, `${entry}: ${files.length} JS requests exceed ${requestBudget}`);
  let rawBytes = 0, gzipBytes = 0;
  for (const file of files) {
    const bytes = readFileSync('dist/' + file);
    rawBytes += bytes.length; gzipBytes += gzipSync(bytes).length;
  }
  assert.ok(rawBytes <= maxRaw && gzipBytes <= maxGzip, `Review ${entry} static JS budget: ${rawBytes} raw / ${gzipBytes} gzip`);
  console.log(JSON.stringify({ entry, files, rawBytes, gzipBytes, rendererDeferred: true }));
}
