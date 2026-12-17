import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('browser preview uses the real component with fixture-only read requests and status checks',()=>{
  const source=readFileSync(new URL('./yangchengMonitorPreview.jsx',import.meta.url),'utf8');
  assert.match(source,/import YangChengMonitor from '.\/components\/YangChengMonitor.jsx'/);
  assert.match(source,/window\.fetch=async/);
  assert.match(source,/url\.origin!==location\.origin/);
  assert.match(source,/\.toUpperCase\(\)!=='GET'/);
  assert.match(source,/\.has\('Authorization'\)/);
  assert.match(source,/HFL YANGCHENG BROWSER PREVIEW PASS/);
  assert.doesNotMatch(source,/nativeFetch|originalFetch|https?:\/\//);
});
