import { test } from 'node:test';
import assert from 'node:assert/strict';
import { customerPageParams, parseCustomerPage } from '../src/services/customerPagination.mjs';

test('customer page requests explicitly opt in with bounded page size', () => {
  assert.deepEqual(customerPageParams(), {
    paginate: 1, per_page: 50, page: 1, search: '',
    customer_group: undefined, status: undefined, sales_owner_id: undefined,
  });
});

test('search and original untranslated filter values go to the API', () => {
  const params = customerPageParams({ search: '  HFL00001  ', group: 'Wholesale', status: 'Active', salesOwner: '12', page: 3 });
  assert.deepEqual(params, { paginate: 1, per_page: 50, page: 3, search: 'HFL00001', customer_group: 'Wholesale', status: 'Active', sales_owner_id: '12' });
});

test('page parser preserves global counts independent of filtered rows', () => {
  const page = { data: [{ id: 7 }], total: 1, last_page: 1, stats: { total: 150, active: 100, inactive: 50, companies: 20 }, groups: ['General', 'Wholesale'] };
  assert.equal(parseCustomerPage({ success: true, data: page }), page);
});

test('legacy arrays or malformed response fail visibly rather than hiding customers', () => {
  for (const value of [null, { data: [] }, { data: { data: [], total: 0, last_page: 1 } }]) {
    assert.throws(() => parseCustomerPage(value), /Invalid customer pagination response/);
  }
});
