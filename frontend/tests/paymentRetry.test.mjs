import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { submitPaymentAttempt, hasPendingPayment } from '../src/services/paymentRetry.mjs';
const input = { invoice_id: 7, customer_id: 'SYNTHETIC', amount: 40, method: 'Cash', reference: 'synthetic-ref' };
function fixture() {
  const records = new Map(), calls = [];
  const storage = { getItem: k => records.get(k) ?? null, setItem: (k,v) => records.set(k,v), removeItem: k => records.delete(k) };
  const reply = p => ({ ...p, id: 11, status: 'Confirmed' });
  const options = { scope: '/api/v1', maxAmount: 100, storage, crypto: webcrypto, send: async p => { calls.push(p); return { payment: reply(p) }; }, refresh: async () => true };
  const submit = (payload=input, overrides={}) => submitPaymentAttempt(payload, {...options,...overrides});
  const pending = () => hasPendingPayment(7, options.scope, storage);
  return { records, calls, storage, reply, options, submit, pending };
}
test('ambiguous timeout keeps key; direct replay succeeds even when outstanding is lower', async () => {
  const f=fixture(); let first;
  await assert.rejects(f.submit(input,{send:async p=>{first=p;throw Error('timeout');}}),/not confirmed/);
  assert.equal(f.pending(),true);
  assert.ok(![...f.records.values()][0].includes(input.reference));
  await f.submit(input,{maxAmount:0,send:async p=>{assert.equal(p.idempotency_key,first.idempotency_key);return f.reply(p);}});
  assert.equal(f.pending(),false);
});
test('changed amount, reference or method blocked after ambiguous outcome',async()=>{
  const f=fixture(); await assert.rejects(f.submit(input,{send:async()=>{throw Error('timeout');}}));
  for(const change of [{amount:41},{reference:'different'},{method:'ABA'}]) await assert.rejects(f.submit({...input,...change}),/not confirmed/);
  assert.equal(f.calls.length,0);
});
test('synchronous duplicate submission rejected before first network send',async()=>{
  const f=fixture(); let release; const gate=new Promise(r=>{release=r;});
  const first=f.submit(input,{send:async p=>{await gate;return f.reply(p);}});
  await assert.rejects(f.submit(),/already in progress/); release(); await first;
});
test('confirmed payment with failed refresh only refreshes on subsequent submit',async()=>{
  const f=fixture(); await assert.rejects(f.submit(input,{refresh:async()=>false}),/Payment was confirmed/);
  assert.equal(f.pending(),true); assert.equal(f.calls.length,1);
  assert.equal(await f.submit({...input,amount:70}),'refreshed'); assert.equal(f.calls.length,1); assert.equal(f.pending(),false);
});
test('confirmed refresh throws, journal remains',async()=>{
  const f=fixture(); await assert.rejects(f.submit(input,{refresh:async()=>{throw Error('offline');}}),/Payment was confirmed/);
  assert.equal(f.pending(),true);
});
test('new deliberate payment after successful refresh gets a distinct key',async()=>{
  const f=fixture(); await f.submit(); await f.submit(); assert.notEqual(f.calls[0].idempotency_key,f.calls[1].idempotency_key);
});
test('malformed or mismatched success does not clear pending journal',async()=>{
  const f=fixture(); await assert.rejects(f.submit(input,{send:async p=>({...f.reply(p),invoice_id:8})}),/not confirmed/); assert.equal(f.pending(),true);
  await assert.rejects(f.submit(input,{send:async()=>null}),/not confirmed/); assert.equal(f.pending(),true);
});
test('first structured 422 rejection permits corrected amount',async()=>{
  const f=fixture(); const error=Object.assign(Error('Invalid amount'),{status:422,payload:{success:false,message:'Invalid amount',errors:[]}});
  await assert.rejects(f.submit(input,{send:async()=>{throw error;}}),/Invalid amount/); assert.equal(f.pending(),false); await f.submit({...input,amount:20});
});
test('422 after ambiguous attempt does not release journal',async()=>{
  const f=fixture(); await assert.rejects(f.submit(input,{send:async()=>{throw Error('timeout');}}));
  await assert.rejects(f.submit(input,{send:async()=>{throw Object.assign(Error('Invalid'),{status:422,payload:{success:false,message:'Invalid',errors:[]}});}}),/not confirmed/); assert.equal(f.pending(),true);
});
test('storage failure prevents network send',async()=>{
  const f=fixture(); await assert.rejects(f.submit(input,{storage:{...f.storage,setItem(){throw Error('quota');}}}),/quota/); assert.equal(f.calls.length,0);
});
test('invalid input or new payment exceeding outstanding never sends',async()=>{
  const f=fixture(); for(const amount of [0,-1,Infinity,101]) await assert.rejects(f.submit({...input,amount})); assert.equal(f.calls.length,0); assert.equal(f.pending(),false);
});
test('corrupt journal fails closed, separate invoice and API scope are isolated',async()=>{
  const f=fixture(); await assert.rejects(f.submit(input,{send:async()=>{throw Error('timeout');}}));
  const key=[...f.records.keys()][0]; f.records.set(key,'{}');
  await assert.rejects(f.submit(),/journal is invalid/); assert.equal(f.calls.length,0);
  await f.submit({...input,invoice_id:8}); await f.submit(input,{scope:'/another-api'}); assert.equal(f.calls.length,2);
});
test('reference whitespace is normalized before hashing and sending', async()=>{
  const f=fixture(); await f.submit({...input,reference:'  synthetic-ref  '});
  assert.equal(f.calls[0].reference,'synthetic-ref');
});
