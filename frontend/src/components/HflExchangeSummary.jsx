import React, { useEffect, useRef, useState } from 'react';
import { RefreshCw, ArrowUpRight, ArrowDownLeft, Image } from 'lucide-react';
import apiClient from '../api/apiClient.js';

function Metric({ icon:Icon, label, value, children }) {
  return <article className="rounded-xl border border-slate-200 bg-white p-4">
    <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
      <Icon size={16} className="text-blue-600" />{label}
    </div>
    <div className="my-2 text-2xl font-bold tabular-nums text-slate-900">{value}</div>
    <div className="text-xs leading-5 text-slate-600">{children}</div>
  </article>;
}

export default function HflExchangeSummary() {
  const [data,setData]=useState(null);
  const [state,setState]=useState('loading');
  const ref=useRef(0);
  async function refresh() {
    const n=++ref.current;
    setState('loading');
    try {
      const result=await apiClient.get('/china-sync/exchange-summary');
      if (ref.current!==n) return;
      const fields={customers:['total','pending','synced','failed','attention'], events:['total','pending'],media:['total','pending','working','ready','failed']};
      if (!Object.entries(fields).every(([key,names])=>names.every(k=>Number.isInteger(result?.[key]?.[k]) && result[key][k]>=0))
          || !Number.isFinite(Date.parse(result.as_of))) throw new Error();
      setData(result);
      setState('ready');
    } catch (error) {
      if(ref.current!==n) return;
      setData(null);
      setState([401,403,404].includes(error.status)?'hidden':'error');
    }
  }
  useEffect(()=>{refresh(); return ()=>{ref.current++;};},[]);
  if(state==='hidden') return null;
  const {customers:c,events:e,media:m}=data || {};
  return <section aria-label="China exchange overview" className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="font-bold text-slate-900">China exchange overview</h2>
        <p className="text-xs text-slate-500" aria-live="polite">
          {state==='loading'?'Updating…':data?'All records · Updated '+new Date(data.as_of).toLocaleString(): 'Summary unavailable. Try refreshing.'}
        </p>
      </div>
      <button type="button" disabled={state==='loading'} onClick={refresh}
        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-blue-700">
        <RefreshCw size={15}/>Refresh summary
      </button>
    </div>
    {data && <>
      <div className="grid gap-3 md:grid-cols-3">
        <Metric icon={ArrowUpRight} label="Customer sync records" value={c.total}>
          {c.synced} synced · {c.pending} pending · {c.failed} failed
        </Metric>
        <Metric icon={ArrowDownLeft} label="Waybill events received" value={e.total}>
          {e.pending} awaiting shipment review
        </Metric>
        <Metric icon={Image} label="Warehouse images" value={m.total}>
          {m.ready} ready · {m.pending} pending · {m.working} processing · {m.failed} failed
        </Metric>
      </div>
      {(c.attention+c.failed+m.failed)>0 && <div role="status" className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
        Review needed · {c.attention} pending customer records with errors · {c.failed} failed customer records · {m.failed} failed images
      </div>}
    </>}
  </section>;
}
