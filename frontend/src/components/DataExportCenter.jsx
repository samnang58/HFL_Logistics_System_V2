import React, {useRef,useState} from 'react';
import {Download,FileSpreadsheet} from 'lucide-react';
import apiClient from '../api/apiClient.js';
import {decodeDataExport} from '../services/dataExportDecode.mjs';

const categories = [
  ['containers','Containers','Actual arrival date'], ['shipments','Shipments','Actual arrival date'],
  ['packages','Packages','Created date'], ['customers','Customers','Registration date'],
  ['income','Income','Received date'], ['expenses','Expenses','Expense date; grouped by currency'],
  ['invoices','Invoices','Created date; current balances'], ['payments','Payments','Paid date'],
];
const today = () => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Phnom_Penh',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));
  return `${p.year}-${p.month}-${p.day}`;
};
export default function DataExportCenter(){
  const [selected,setSelected] = useState(['containers','income','expenses']);
  const [period,setPeriod] = useState('custom');
  const [from,setFrom] = useState(()=>today().slice(0,4)+'-01-01');
  const [to,setTo] = useState(today);
  const [mode,setMode] = useState('both');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [message,setMessage] = useState('');
  const lock = useRef(false);
  const invalid = !selected.length || (period==='custom' && (!from || !to || from>to));
  async function run(){
    if(lock.current || invalid) return;
    lock.current=true;setBusy(true);setError('');setMessage('');
    try {
      const result = decodeDataExport(await apiClient.get('/settings/data-export.xlsx',{
        categories:selected,mode,period,...(period==='custom'?{from,to}:{}),
      }));
      const url = URL.createObjectURL(new Blob([result.bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
      const a = document.createElement('a');
      try {a.href=url;a.download=result.filename;document.body.appendChild(a);a.click();}
      finally {a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
      setMessage(`Workbook generated: ${result.count} source records. Check your downloads.`);
    } catch(e){
      setError(e?.status===422?'Invalid selection, unsupported record, or export size limit. No partial file downloaded.':e?.status===429?'Too many exports. Try again shortly.':e?.status===403?'Super Admin access required.':'Export failed. Please try again.');
    } finally {lock.current=false;setBusy(false);}
  }
  return <section className="p-4 space-y-5">
    <div className="flex items-center gap-3"><FileSpreadsheet className="text-emerald-700"/><div><h2 className="font-bold text-lg">Data Export Center</h2><p className="text-sm text-slate-500">Super Admin · Excel workbook · Current HFL records</p></div></div>
    <fieldset disabled={busy} className="space-y-5">
      <div className="border rounded-xl p-4 space-y-3"><h3 className="font-semibold">Reporting Period</h3>
        <select className="border rounded-lg p-2" value={period} onChange={e=>setPeriod(e.target.value)}><option value="all">All Time</option><option value="custom">Custom Date Range</option></select>
        {period==='custom'&&<div className="grid sm:grid-cols-2 gap-3"><label>From<input className="block w-full border rounded p-2" type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label><label>To<input className="block w-full border rounded p-2" type="date" min={from} value={to} onChange={e=>setTo(e.target.value)}/></label></div>}
        <p className="text-xs text-slate-500">Date range is inclusive. Each category uses its own date field. Undated rows appear only in All Time.</p>
      </div>
      <div className="border rounded-xl p-4 space-y-3"><div className="flex justify-between items-center"><h3 className="font-semibold">Select Data</h3><button type="button" className="text-blue-700 text-sm" onClick={()=>setSelected(selected.length===categories.length?[]:categories.map(c=>c[0]))}>{selected.length===categories.length?'Clear All':'Select All'}</button></div>
        <div className="grid sm:grid-cols-2 gap-3">{categories.map(([id,name,basis])=><label key={id} className="flex gap-3 items-start border rounded-lg p-3"><input type="checkbox" checked={selected.includes(id)} onChange={e=>setSelected(old=>e.target.checked?[...old,id]:old.filter(x=>x!==id))}/><span><b>{name}</b><small className="block text-slate-500">{basis}</small></span></label>)}</div>
      </div>
      <div className="border rounded-xl p-4 space-y-3"><h3 className="font-semibold">Report Type</h3>{[['summary','Summary Only'],['details','Detailed Records'],['both','Summary + Details']].map(([id,label])=><label key={id} className="flex gap-2"><input name="data-export-mode" type="radio" checked={mode===id} onChange={()=>setMode(id)}/>{label}</label>)}</div>
      <p className="text-xs text-slate-500">Up to 5,000 combined records / 8 MiB per workbook. No partial exports. Expenses use expense date and current status, not cash flow. No currency conversion or payment/income double counting.</p>
      <button type="button" disabled={invalid||busy} onClick={run} className="flex items-center gap-2 bg-emerald-700 text-white rounded-lg px-4 py-3 disabled:opacity-50"><Download size={17}/>{busy?'Generating...':`Export Selected Data (${selected.length})`}</button>
    </fieldset>
    {error&&<p role="alert" className="text-red-700 text-sm">{error}</p>}{message&&<p role="status" className="text-emerald-700 text-sm">{message}</p>}
  </section>;
}
