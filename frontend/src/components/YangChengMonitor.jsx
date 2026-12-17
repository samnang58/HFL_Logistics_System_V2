import React, { useEffect, useRef, useState } from 'react';
import { RefreshCw, Inbox, Image, AlertTriangle } from 'lucide-react';
import apiClient from '../api/apiClient.js';
import { parseYangChengMonitor, YC_EVENT_LABELS, YC_JOB_LABELS, YC_ERROR_LABELS } from '../utils/yangchengMonitor.js';

const number = n => n.toLocaleString('en-US');
const date = value => new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'medium',timeZone:'Asia/Phnom_Penh'}).format(new Date(value));
const badge = state => state==='failed'?'bg-red-50 text-red-700':
  state==='ready'?'bg-emerald-50 text-emerald-700':
  state==='retry'||state==='other'?'bg-amber-50 text-amber-800':'bg-blue-50 text-blue-700';

export default function YangChengMonitor() {
  const [view,setView]=useState({state:'loading',data:null});
  const sequence=useRef(0);
  async function refresh() {
    const id=++sequence.current;
    setView({state:'loading',data:null});
    try {
      const data=parseYangChengMonitor(await apiClient.get('/china-sync/yangcheng-monitor'));
      if (id===sequence.current) setView({state:'ready',data});
    } catch(error) {
      if (id===sequence.current) setView({state:[401,403,404].includes(error?.status)?'hidden':'error',data:null});
    }
  }
  useEffect(()=>{refresh(); return ()=>{sequence.current++;};},[]);
  if (view.state==='hidden') return null;
  const {state,data}=view;
  const j=data?.jobs,e=data?.events;
  const attention=j && (j.missing+j.stale_claims+j.states.failed+j.states.other)>0;
  return <section aria-label="YangCheng draft monitor" className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="font-bold text-slate-900">YangCheng draft monitor</h2>
        <p className="mt-1 text-sm text-slate-500">Read-only review · Events and fixture jobs, not operational shipments or cloud uploads.</p>
        <p className="mt-1 text-xs text-slate-500" aria-live="polite">{state==='loading'?'Updating…':data?'Updated '+date(data.as_of)+' (Cambodia)': 'Monitor unavailable. Try refreshing.'}</p>
      </div>
      <button type="button" onClick={refresh} disabled={state==='loading'} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-blue-700 disabled:opacity-50">
        <RefreshCw size={15}/>Refresh monitor
      </button>
    </div>
    {data && <>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-600"><Inbox size={17} className="text-blue-600"/>Received events</div>
          <div className="my-2 text-2xl font-bold tabular-nums text-slate-900">{number(e.total)}</div>
          <p className="text-xs text-slate-500">{number(e.awaiting_review)} awaiting review</p>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">{Object.entries(YC_EVENT_LABELS).map(([key,label])=>
            <div className="flex justify-between gap-2" key={key}><dt className="text-slate-600">{label}</dt><dd className="font-semibold tabular-nums">{number(e.types[key])}</dd></div>)}</dl>
        </div>
        <div className="rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-600"><Image size={17} className="text-blue-600"/>Photo jobs</div>
          <div className="my-2 text-2xl font-bold tabular-nums text-slate-900">{number(j.total)}</div>
          <p className="text-xs text-slate-500">{number(j.retry_due)} retries due · {number(j.stale_claims)} stale claims</p>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">{Object.entries(YC_JOB_LABELS).map(([key,label])=>
            <div className="flex justify-between gap-2" key={key}><dt className="text-slate-600">{label}</dt><dd className="font-semibold tabular-nums">{number(j.states[key])}</dd></div>)}</dl>
        </div>
      </div>
      {attention && <div role="status" className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
        <AlertTriangle size={17} className="mt-0.5 shrink-0"/>Review needed: {number(j.missing)} missing jobs, {number(j.stale_claims)} stale claims, {number(j.states.failed)} failed, {number(j.states.other)} unknown.
      </div>}
      <div className="overflow-hidden rounded-xl border border-slate-200">
        <div className="border-b border-slate-200 p-3"><h3 className="font-semibold text-slate-900">Latest photo jobs</h3><p className="text-xs text-slate-500">Up to 20 most recently created jobs.</p></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500"><tr>{['Job reference','Status','Attempts','Review'].map(label=><th scope="col" key={label} className="px-4 py-3">{label}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-100">{j.recent.map(row=><tr key={row.job_id}>
            <td className="px-4 py-3 font-mono text-xs text-slate-600">#{row.job_id}</td>
            <td className="px-4 py-3"><span className={'rounded-full px-2 py-1 text-xs font-medium '+badge(row.state)}>{YC_JOB_LABELS[row.state]}</span></td>
            <td className="px-4 py-3 tabular-nums">{row.attempts}</td>
            <td className="px-4 py-3 text-slate-600">{[row.stale_claim?'Stale claim':null,row.retry_due?'Retry due':null,row.error?YC_ERROR_LABELS[row.error]:null].filter(Boolean).join(' · ')||'—'}</td>
          </tr>)}{j.recent.length===0 && <tr><td colSpan={4} className="p-7 text-center text-slate-500">No photo jobs received.</td></tr>}</tbody>
        </table></div>
      </div>
    </>}
  </section>;
}
