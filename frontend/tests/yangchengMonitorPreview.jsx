// Copied into src ONLY in the temporary Phase 7A browser preview build.
// Not an application route and not included in the production frontend.
import React from 'react';
import {createRoot} from 'react-dom/client';
import YangChengMonitor from './components/YangChengMonitor.jsx';
import './index.css';

const ready = {
  mode:'draft_review',as_of:'2026-12-17T08:15:00+00:00',
  events:{total:20,awaiting_review:20,types:{
    WarehouseReceived:2,PackageMeasured:2,PackagePhotoChanged:12,
    WaybillParcelsLinked:2,WaybillContainerLinked:1,LogisticsStatusChanged:1,other:0,
  }},
  jobs:{total:11,states:{pending_review:2,pending:1,processing:2,retry:1,ready:4,failed:1,other:0},
    missing:1,stale_claims:1,retry_due:1,recent:[
      ['processing',1,null,true,false],['failed',3,'storage_failed',false,false],
      ['ready',2,null,false,false],['retry',1,'download_failed',false,true],
      ['pending_review',0,null,false,false],['ready',1,null,false,false],
      ['processing',1,null,false,false],['ready',1,null,false,false],
      ['pending',0,null,false,false],['pending_review',0,null,false,false],['ready',1,null,false,false],
    ].map(([state,attempts,error,stale_claim,retry_due],i)=>({job_id:String(111-i),state,attempts,error,stale_claim,retry_due}))},
};
const empty = {
  ...ready,events:{total:0,awaiting_review:0,types:Object.fromEntries(Object.keys(ready.events.types).map(k=>[k,0]))},
  jobs:{total:0,states:Object.fromEntries(Object.keys(ready.jobs.states).map(k=>[k,0])),missing:0,stale_claims:0,retry_due:0,recent:[]},
};
let mode='ready',calls=0,blocked=0,renderKey=0;
const errors=[];
window.addEventListener('error',()=>errors.push('Browser runtime error'));
window.addEventListener('unhandledrejection',()=>errors.push('Unhandled browser promise'));
// This isolated preview origin never needs a token. Do not access real endpoints.
sessionStorage.removeItem('hfl_auth_token');
window.fetch=async(input,options={})=>{
  const url=new URL(typeof input==='string'?input:input.url,location.origin);
  if (url.origin!==location.origin || url.pathname!=='/api/v1/china-sync/yangcheng-monitor' || url.search
      || String(options.method||'GET').toUpperCase()!=='GET' || new Headers(options.headers).has('Authorization')) {
    blocked++;
    return new Response('{}',{status:403,headers:{'Content-Type':'application/json'}});
  }
  calls++;
  const status={forbidden:403,disabled:404,unavailable:503}[mode]||200;
  const body=status!==200?{}:mode==='empty'?empty:mode==='invalid'?{...ready,events:{...ready.events,total:99}}:ready;
  return new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
};

const report=document.getElementById('report');
const label=document.getElementById('scenario');
const root=createRoot(document.getElementById('root'));
const panel=()=>document.querySelector('[aria-label="YangCheng draft monitor"]');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const requireValid=(ok,message)=>{if(!ok)throw new Error(message);};
async function until(check,message) {
  const start=performance.now();
  while(performance.now()-start<8000) {
    requireValid(!errors.length,errors.join('; '));
    if(check()) return;
    await wait(30);
  }
  throw new Error(message);
}
function log(s){report.textContent+=s+'\n';}
async function mount(next){
  const prev=calls;mode=next;label.textContent=next;
  root.render(<YangChengMonitor key={++renderKey}/>);
  await until(()=>calls>prev,'Fixture request missing');
}
const scenarios=document.querySelectorAll('[data-scenario]');
(async()=>{
  try {
    await mount('ready');
    await until(()=>panel()?.querySelectorAll('tbody tr').length===11 && panel()?.textContent.includes('Review needed:'),'Fixture counters or jobs missing');
    requireValid(panel().textContent.includes('1 retries due')&&panel().textContent.includes('Stale claim')&&panel().textContent.includes('Storage failed'),'Review status missing');
    log('PASS populated dashboard, status, attention and recent jobs');
    mode='unavailable';
    const refresh=[...panel().querySelectorAll('button')].find(b=>b.textContent.includes('Refresh monitor'));
    refresh.click();
    await until(()=>panel()?.textContent.includes('Monitor unavailable')&&!panel()?.textContent.includes('Latest photo jobs'),'Refresh did not clear stale data');
    log('PASS refresh error clears earlier records');
    await mount('empty');
    await until(()=>panel()?.textContent.includes('No photo jobs received.'),'Empty state missing');
    log('PASS empty dashboard');
    for(const scenario of ['forbidden','disabled']) {
      await mount(scenario);
      await until(()=>!panel(),'Denied/disabled panel not hidden');
      log('PASS '+scenario+' response hides panel');
    }
    await mount('invalid');
    await until(()=>panel()?.textContent.includes('Monitor unavailable')&&!panel()?.textContent.includes('Latest photo jobs'),'Invalid totals accepted');
    log('PASS invalid totals rejected');
    await mount('ready');
    await until(()=>panel()?.querySelectorAll('tbody tr').length===11,'Ready fixture not restored');
    requireValid(blocked===0 && errors.length===0,'Unexpected requests or errors');
    log('HFL YANGCHENG BROWSER PREVIEW PASS — synthetic only');
    report.dataset.status='passed';
    for(const b of scenarios) b.disabled=false;
  } catch(error) {
    log('BROWSER PREVIEW FAIL: '+error.message);
    report.dataset.status='failed';
  }
})();
for(const b of scenarios) b.addEventListener('click',()=>mount(b.dataset.scenario).catch(()=>log('Preview scenario failed')));
