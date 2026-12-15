import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { packagePhotoSelectionError, MAX_PACKAGE_PHOTO_BYTES } from '../src/services/packagePhotoLimits.mjs';

const photo = (size = 1) => ({ size });
const files = (n) => Array.from({ length: n }, () => photo());

test('photo selection permits exact count and file size limits', () => {
  assert.equal(packagePhotoSelectionError([photo(MAX_PACKAGE_PHOTO_BYTES)], 9), null);
  assert.equal(packagePhotoSelectionError(files(10), 0), null);
});

test('photo selection rejects a batch exceeding the server count limit', () => {
  assert.match(packagePhotoSelectionError(files(11), 0), /at most 10/);
  assert.match(packagePhotoSelectionError(files(2), 9), /at most 10/);
});

test('photo selection rejects oversized originals without altering them', () => {
  const selected = [photo(MAX_PACKAGE_PHOTO_BYTES + 1)];
  assert.match(packagePhotoSelectionError(selected, 0), /5 MB/);
  assert.equal(selected[0].size, MAX_PACKAGE_PHOTO_BYTES + 1);
});

test('photo manager previews defer fetching and decoding, and guard upload', () => {
  const source = readFileSync(new URL('../src/pages/HFLPackageManagement.jsx', import.meta.url), 'utf8');
  assert.match(source, /alt=\{t\("China"\)\} loading="lazy" decoding="async" referrerPolicy="no-referrer"/);
  assert.match(source, /alt=\{t\("Uploaded"\)\} loading="lazy" decoding="async"/);
  assert.match(source, /packagePhotoSelectionError\(files, custom.length\)/);
  assert.match(source, /multiple disabled=\{busy\}/);
});

test('product thumbnails retain lazy loading and reset failure on source change', () => {
  const source = readFileSync(new URL('../src/components/ProductImages.jsx', import.meta.url), 'utf8');
  assert.match(source, /loading="lazy"\s+decoding="async"/);
  assert.match(source, /<SafeImg key=\{list\[0\]\} src=\{list\[0\]\}/);
  assert.match(source, /<SafeImg key=\{src\} src=\{src\}/);
});
