import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('page modules are deferred while login and layout remain eager', () => {
  const app = read('src/App.jsx');
  const eagerPages = [...app.matchAll(/^import (\w+) from "\.\/pages\/[^"\n]+";/gm)].map((m) => m[1]).sort();
  assert.deepEqual(eagerPages, ['Login', 'PlaceholderPage']);
  for (const name of ['CustomerManagement', 'CustomerPortal', 'HFLPackage', 'BillingManagement', 'InvoiceBillDetail', 'FinanceControlCenter']) {
    assert.match(app, new RegExp('const ' + name + ' = lazy\\(\\(\\) => import\\('));
  }
  for (const name of ['DataImport', 'AppUser', 'CustomerGroup', 'HFLSettings']) {
    assert.ok(app.includes('default: module.' + name));
  }
});

test('protected routing and portal retain separate content boundaries', () => {
  const app = read('src/App.jsx');
  assert.ok(app.indexOf('!canAccessPage(user, location.pathname)') < app.indexOf('<Route element={<AppLayout />}>'));
  assert.ok(app.includes('<Navigate to="/login" replace />'));
  assert.match(app, /<RouteContentBoundary>\s*<CustomerPortal \/>\s*<\/RouteContentBoundary>/);
  assert.match(read('src/layout/AppLayout.jsx'), /<RouteContentBoundary>\s*<Outlet \/>\s*<\/RouteContentBoundary>/);
  const boundary = read('src/components/RouteContentBoundary.jsx');
  assert.ok(boundary.includes('getDerivedStateFromError'));
  assert.ok(boundary.includes('getDerivedStateFromProps'));
  assert.ok(boundary.includes('<Suspense fallback='));
  assert.ok(boundary.includes('window.location.reload()'));
});

test('known ineffective dynamic service imports are removed', () => {
  const sync = read('src/pages/ChinaApiSync.jsx');
  const warehouse = read('src/pages/ChinaWarehouse.jsx');
  assert.ok(!sync.includes('import("../api/apiClient.js")'));
  assert.ok(sync.includes('apiClient.get("/china-sync/mock/status")'));
  assert.ok(!warehouse.includes('import("../services/containerApi.js")'));
  assert.ok(warehouse.includes('listContainers({search:no,per_page:10})'));
});
