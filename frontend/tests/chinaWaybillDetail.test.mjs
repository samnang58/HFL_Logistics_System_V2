import test from 'node:test';
import assert from 'node:assert/strict';
import { validWaybill, validateWaybillDetail } from '../src/services/chinaWaybillDetail.mjs';
const id = 'SYNTHETIC-001';
const fixture = { waybillNumber: id, parcelCount: 3, receivedCount: 2, remainingCount: 1 };
test('waybill syntax rejects empty, special and overlong values', () => {
  assert.equal(validWaybill(id), true);
  for (const x of ['', '../a', 'a b', 'x'.repeat(65), null, 'a\n']) assert.equal(validWaybill(x), false);
});
test('validated result exposes only expected fields', () => {
  assert.deepEqual(validateWaybillDetail({data:{...fixture, extra:'synthetic'}}, id), fixture);
});
test('rejects mismatch, incorrect counts and unsafe integers', () => {
  for (const patch of [{waybillNumber:'OTHER'}, {receivedCount:4}, {receivedCount:-1}, {parcelCount:'3'}, {remainingCount:0}, {parcelCount:Number.MAX_SAFE_INTEGER+1}, {receivedCount:1.5}])
    assert.throws(() => validateWaybillDetail({data:{...fixture,...patch}}, id));
  assert.throws(() => validateWaybillDetail({}, id));
});
test('zero and fully received counts are valid', () => {
  for (const n of [0, 3]) assert.equal(validateWaybillDetail({data:{...fixture, parcelCount:n, receivedCount:n, remainingCount:0}}, id).remainingCount, 0);
});
