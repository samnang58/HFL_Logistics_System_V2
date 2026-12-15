// Compare actual emitted JavaScript reachable through static entry imports.
// Dynamic route requests, CSS, images, HTTP overhead and execution time are excluded.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

function measure(dir) {
  const manifest = JSON.parse(readFileSync(resolve(dir, '.vite/manifest.json'), 'utf8'));
  const entries = Object.keys(manifest).filter((key) => manifest[key].isEntry);
  if (entries.length !== 1) throw new Error('Expected one application entry');
  const visited = new Set();
  const files = new Set();
  function visit(key) {
    if (visited.has(key)) return;
    visited.add(key);
    const entry = manifest[key];
    if (!entry) throw new Error('Missing manifest entry: ' + key);
    if (/\.m?js$/.test(entry.file)) files.add(entry.file);
    for (const child of entry.imports || []) visit(child);
  }
  visit(entries[0]);
  const entryFile = manifest[entries[0]].file;
  const entryBytes = readFileSync(resolve(dir, entryFile)).length;
  let rawBytes = 0;
  let gzipBytes = 0;
  for (const file of files) {
    const bytes = readFileSync(resolve(dir, file));
    rawBytes += bytes.length;
    gzipBytes += gzipSync(bytes).length;
  }
  return { entryFile, entryBytes, staticJavaScriptFiles: files.size, staticJavaScriptBytes: rawBytes,
    staticJavaScriptGzipBytes: gzipBytes, dynamicEntries: Object.values(manifest).filter((item) => item.isDynamicEntry).length };
}
const [before, after] = process.argv.slice(2);
if (!before || !after) throw new Error('Usage: node scripts/verification/measure-frontend-bundle.mjs BEFORE_DIST AFTER_DIST');
const baseline = measure(before);
const candidate = measure(after);
console.log(JSON.stringify({ baseline, candidate,
  staticJavaScriptReductionPercent: Number(((1 - candidate.staticJavaScriptBytes / baseline.staticJavaScriptBytes) * 100).toFixed(2)),
  staticJavaScriptGzipReductionPercent: Number(((1 - candidate.staticJavaScriptGzipBytes / baseline.staticJavaScriptGzipBytes) * 100).toFixed(2)) }, null, 2));
