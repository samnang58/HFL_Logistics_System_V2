import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseYangChengMonitor, YC_EVENT_LABELS, YC_JOB_LABELS} from '../src/utils/yangchengMonitor.js';
const make=()=>({mode:'draft_review',as_of:'2026-12-17T10:00:00+00:00',
  events:{total:1,awaiting_review:1,types:{...Object.fromEntries(Object.keys(YC_EVENT_LABELS).map(k=>[k,0])),PackagePhotoChanged:1}},
  jobs:{total:1,states:{...Object.fromEntries(Object.keys(YC_JOB_LABELS).map(k=>[k,0])),processing:1},missing:0,stale_claims:1,retry_due:0,
    recent:[{job_id:'9007199254740993',state:'processing',attempts:1,error:null,stale_claim:true,retry_due:false}]}});
test('draft monitor accepts only valid reconciled counters and preserves large internal identifiers',()=>{
  const valid=make(); assert.deepEqual(parseYangChengMonitor(valid),valid);
  for(const mutate of [
    x=>x.mode='live',x=>x.events.total=2,x=>x.events.types.other=-1,x=>x.jobs.states.processing=0,
    x=>x.jobs.stale_claims=2,x=>x.jobs.missing=2,x=>x.jobs.recent[0].error='secret URL',
    x=>x.jobs.recent[0].manifest={},x=>x.jobs.recent[0].job_id=1,x=>x.jobs.recent[0].retry_due=true,
    x=>x.jobs.recent.push(x.jobs.recent[0]),x=>x.as_of='invalid',x=>x.jobs.recent=[],
  ]) { const x=make();mutate(x);assert.throws(()=>parseYangChengMonitor(x)); }
});
test('empty monitor and unknown values render as controlled states',()=>{
  const x=make(); x.events.total=x.events.awaiting_review=x.events.types.PackagePhotoChanged=0;
  x.jobs.total=x.jobs.states.processing=x.jobs.stale_claims=0;x.jobs.recent=[];
  assert.deepEqual(parseYangChengMonitor(x),x);
  const y=make(); y.jobs.states.processing=0;y.jobs.states.other=1;y.jobs.stale_claims=0;
  Object.assign(y.jobs.recent[0],{state:'other',error:'other',stale_claim:false});
  assert.deepEqual(parseYangChengMonitor(y),y);
});
test('monitor has a read-only GET, invalidates stale requests, and hides forbidden or disabled data',()=>{
  const code=readFileSync(new URL('../src/components/YangChengMonitor.jsx',import.meta.url),'utf8');
  assert.match(code,/apiClient\.get\('\/china-sync\/yangcheng-monitor'\)/);
  assert.doesNotMatch(code,/apiClient\.(post|put|patch|delete)\(/);
  assert.match(code,/id===sequence\.current/);
  assert.match(code,/\[401,403,404\]/);
  assert.match(code,/state:'loading',data:null/);
});
