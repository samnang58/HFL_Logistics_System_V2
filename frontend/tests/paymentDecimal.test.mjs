import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { paymentUnits, paymentDecimal, paymentMoney, hasOutstandingPayment, submitPaymentAttempt, hasPendingPayment } from '../src/services/paymentRetry.mjs';
const input = { invoice_id: 7, customer_id: 'SYNTHETIC', amount: '0.3000', method: 'Cash', reference: 'synthetic' };
const scope = '/api/v1';
const journalKey = 'hfl:payment-attempt:v1:' + encodeURIComponent(scope) + ':7';
function fixture() {
  const records = new Map(), calls = [];
  const storage = {getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v),removeItem:k=>records.delete(k)};
  const reply = p => ({...p,id:11,status:'Confirmed'});
  const opts = {scope, maxAmount:'1.0000',storage,crypto:webcrypto,send:async p=>{calls.push(p);return reply(p);},refresh:async()=>true};
  return { records, calls, reply, storage, submit:(p=input,overrides={})=>submitPaymentAttempt(p,{...opts,...overrides}), pending:()=>hasPendingPayment(7,scope,storage) };
}
async function legacy(f, amount, state='pending') {
  const payload = {invoice_id:'7', customer_id:'SYNTHETIC', amount:Number(amount),method:'Cash',reference:'synthetic'};
  const fingerprint = Buffer.from(await webcrypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(payload)))).toString('hex');
  const key = 'HFL-00000000-0000-4000-8000-000000000001';
  f.records.set(journalKey,JSON.stringify({key,fingerprint,state}));
  return key;
}
test('decimal scale and upper range are exact',()=>{
  assert.equal(paymentUnits('99999999999.9999'),999999999999999);
  assert.equal(paymentDecimal('99999999999.9999'),'99999999999.9999');
  assert.equal(paymentUnits('0.0001'),1);
  assert.equal(paymentDecimal('000.30000'),'0.3000');
  assert.equal(paymentUnits(0.3),3000);
  assert.equal(paymentUnits('0'),0);
  assert.equal(paymentUnits('99999999999.9998'),999999999999998);
});
test('invalid representations never silently round',()=>{
  for(const x of [null,undefined,true,[],{},NaN,Infinity,-1,'',' ','1e-4','0.00001','0.12345','100000000000','0.1\n',' 0.1','+1','-0','1.','1,000']) assert.equal(paymentUnits(x),null,String(x));
});
test('balance displays preserve stored scale and ordinary cents',()=>{
  assert.equal(paymentMoney('0.0001'),'$0.0001');assert.equal(paymentMoney('0.30'),'$0.30');
  assert.equal(paymentMoney('99999999999.9999'),'$99999999999.9999');
  assert.equal(paymentMoney(null),'—');assert.equal(hasOutstandingPayment('0.0001'),true);
  assert.equal(hasOutstandingPayment('0'),false);assert.equal(hasOutstandingPayment(null),false);
});
test('sub-cent settlement is sent as a canonical string',async()=>{
  const f=fixture(); await f.submit({...input,amount:'0.0001'},{maxAmount:'0.0001'});
  assert.equal(f.calls[0].amount,'0.0001'); assert.equal(f.pending(),false);
});
test('rejects invalid amounts and one-unit overpayments before posting',async()=>{
  const f=fixture();for(const amount of ['0','0.00001','0.12345','1.0001','100000000000']) await assert.rejects(f.submit({...input,amount}));
  await assert.rejects(f.submit(input,{maxAmount:null}));assert.equal(f.calls.length,0);assert.equal(f.pending(),false);
});
test('equivalent decimal text retries same key with lower outstanding',async()=>{
  const f=fixture();let first;await assert.rejects(f.submit(input,{send:async p=>{first=p;throw Error('timeout');}}));
  await f.submit({...input,amount:'0.3'},{maxAmount:'0'});
  assert.equal(f.calls[0].idempotency_key,first.idempotency_key);assert.equal(f.calls[0].amount,'0.3000');
});
test('legacy pending fingerprint survives upgrade',async()=>{
  const f=fixture();const key=await legacy(f,0.3);await f.submit(input,{maxAmount:'0'});
  assert.equal(f.calls[0].idempotency_key,key);assert.equal(f.calls[0].amount,'0.3000');assert.equal(f.pending(),false);
});
test('legacy excess precision stays blocked and retains evidence',async()=>{
  const f=fixture();await legacy(f,0.12345);const before=f.records.get(journalKey);
  await assert.rejects(f.submit({...input,amount:'0.12345'}));await assert.rejects(f.submit({...input,amount:'0.1235'}));
  assert.equal(f.calls.length,0);assert.equal(f.records.get(journalKey),before);
});
test('legacy confirmed journal only refreshes even with invalid input',async()=>{
  const f=fixture();await legacy(f,0.12345,'confirmed');assert.equal(await f.submit({...input,amount:''}),'refreshed');assert.equal(f.calls.length,0);assert.equal(f.pending(),false);
});
test('response amount must match exact units, not rounded values',async()=>{
  const f=fixture();await assert.rejects(f.submit(input,{send:async p=>({...f.reply(p),amount:'0.3001'})}));assert.equal(f.pending(),true);
  await f.submit(input,{send:async p=>({...f.reply(p),amount:0.3})});assert.equal(f.pending(),false);
});
test('large amount fingerprint and response remain distinguishable at one unit',async()=>{
  const f=fixture();const maxAmount='99999999999.9999';await legacy(f,maxAmount);
  await assert.rejects(f.submit({...input,amount:'99999999999.9998'},{maxAmount}));
  await f.submit({...input,amount:maxAmount},{maxAmount});assert.equal(f.calls[0].amount,maxAmount);
});
