import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { canAccessPage } from '../src/auth/permissions.js';
test('permissions allow operational pages and protect staff management',()=>{
  const staff={role:'Sales',permissions:['invoice.view','telegram.admin_access','china_sync.view','users.manage']};
  for(const p of ['/finance/legacy-invoices','/telegram-admin','/china-customer-sync-log'])
    assert.equal(canAccessPage(staff,p),true);
  for(const p of ['/finance/legacy-payments','/app-user'])assert.equal(canAccessPage(staff,p),false);
  assert.equal(canAccessPage({role:'Super Admin'},'/app-user'),true);
  assert.match(readFileSync(new URL('../src/layout/Sidebar.jsx',import.meta.url),'utf8'),/canAccessPage\(user, item.path\)/);
});
test('thumbnail error is local and retry keeps the current cursor',()=>{
  const gallery=readFileSync(new URL('../src/components/HflChinaPhotos.jsx',import.meta.url),'utf8');
  assert.match(gallery,/onError=\{\(\) => setBroken/);
  assert.match(gallery,/load\(null, history\)/);
  assert.doesNotMatch(gallery,/onError=\{\(\) => setState\('error'\)/);
});
