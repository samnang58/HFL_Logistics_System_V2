import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeCustomerExcel } from '../src/services/customerExcelDecode.mjs';

const valid = { filename: 'HFL_Customers_2026-12-14.xlsx', count: 255, base64: 'UEsDBA==' };

test('customer Excel decoder accepts authenticated JSON envelope and preserves bytes', () => {
  const result = decodeCustomerExcel({ success: true, data: valid });
  assert.equal(result.count, 255);
  assert.deepEqual([...result.bytes], [80, 75, 3, 4]);
  assert.equal(result.filename, valid.filename);
});

test('customer Excel decoder rejects unsafe filenames, invalid responses and non-XLSX signatures', () => {
  for (const data of [null, {}, { ...valid, filename: '../file.xlsx' }, { ...valid, count: -1 },
    { ...valid, base64: 'SGVsbG8=' }, { ...valid, base64: '!!!!' }]) {
    assert.throws(() => decodeCustomerExcel({ data }));
  }
});
