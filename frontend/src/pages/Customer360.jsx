import React,{useEffect,useState} from 'react';
import {useNavigate,useParams} from 'react-router-dom';
import {ArrowLeft,Boxes,Box,Truck,Container as ContainerIcon,Clock3,FileText,CircleDollarSign,Wallet,RefreshCw} from 'lucide-react';
import apiClient from '../api/apiClient.js';
import LegacyPackagesTab from '../components/LegacyPackagesTab.jsx';
import { formatHflDateTime } from '../utils/dateTime.js';

const money=n=>`USD ${Number(n||0).toFixed(2)}`;
const fmt=v=>formatHflDateTime(v);
const arr=v=>Array.isArray(v)?v:[];
// Handle either a plain payload, an API envelope, or an Axios-style response.
const unwrapCustomer360 = response => {
 const envelope = response?.data ?? response;
 return envelope?.data ?? envelope;
};
// Display a staff name, never the full staff object.
const customer360SalesOwnerName = (primary, secondary) => {
 for (const owner of [primary, secondary]) {
  if (typeof owner === 'string' && owner.trim()) return owner;
  if (owner && typeof owner === 'object' && !Array.isArray(owner)) {
   for (const key of ['name', 'full_name', 'username']) {
    if (typeof owner[key] === 'string' && owner[key].trim()) {
     return owner[key];
    }
   }
  }
 }
 return '—';
};
function Card({title,value}){return <div className="rounded-xl border bg-white p-4"><div className="text-xs text-slate-500">{title}</div><div className="mt-1 text-xl font-bold text-slate-900">{value}</div></div>}
function Table({headers,rows}){return <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50"><tr>{headers.map(h=><th key={h} className="px-3 py-3 text-left text-xs font-semibold text-slate-500">{h}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={i} className="border-t">{r.map((v,j)=><td key={j} className="px-3 py-3 whitespace-nowrap">{v??'—'}</td>)}</tr>)}</tbody></table></div>}
function Customer360Content(){
 const {id}=useParams(); const nav=useNavigate(); const [data,setData]=useState(null); const [tab,setTab]=useState('overview'); const [loading,setLoading]=useState(true); const [error,setError]=useState('');
 const load=async()=>{
  setLoading(true); setError('');
  try {
   const response=await apiClient.get(`/customers/${encodeURIComponent(id)}/360`);
   const payload=unwrapCustomer360(response);
   if (!payload || typeof payload!=='object' || Array.isArray(payload) || !payload.customer || typeof payload.customer!=='object' || Array.isArray(payload.customer)) {
    throw new Error('CUSTOMER_360_RESPONSE_INVALID');
   }
   setData(payload);
  } catch (e) {
   setData(null);
   const status=Number(e?.response?.status);
   if (Number.isInteger(status) && status>=400 && status<=599) {
    setError(`Customer 360 API returned HTTP ${status}.`);
   } else if (e?.message==='CUSTOMER_360_RESPONSE_INVALID') {
    setError('Customer 360 API returned an unexpected response.');
   } else {
    setError('Unable to load Customer 360. Please check the connection and retry.');
   }
  } finally {setLoading(false)}
 };
 useEffect(()=>{load()},[id]);
 if(loading)return <div className="p-10 text-center text-sm text-slate-500">Loading Customer 360...</div>;
 if(error||!data)return <div className="p-6"><div className="rounded-xl bg-red-50 p-4 text-red-700">{error||'Customer not found.'}</div></div>;
 const c=data.customer||{}, s=data.summary||{}, packages=arr(data.packages),containers=arr(data.containers),shipments=arr(data.shipments),tracking=arr(data.tracking),invoices=arr(data.invoices),payments=arr(data.payments);
 const tabs=[['overview','Overview'],['packages','Packages'],['legacy_packages','Old Packages'],['containers','Containers'],['shipments','Shipments'],['tracking','Tracking'],['invoices','Invoices'],['payments','Payments'],['statement','Statement']];
 return <div className="space-y-5">
  <div className="flex items-center justify-between gap-3"><button onClick={()=>nav('/customer')} className="h-9 px-3 border rounded-lg inline-flex items-center gap-2 text-sm"><ArrowLeft size={15}/>Customers</button><button onClick={load} className="h-9 px-3 border rounded-lg inline-flex items-center gap-2 text-sm"><RefreshCw size={15}/>Refresh</button></div>
  <section className="rounded-2xl border bg-white p-5"><div className="flex flex-wrap justify-between gap-4"><div><div className="text-xs text-blue-600 font-semibold">Customer 360</div><h1 className="text-2xl font-bold mt-1">{c.customer_id}</h1><p className="text-sm text-slate-500 mt-1">{c.full_name}{c.company_name?` · ${c.company_name}`:''} · {c.phone||'No phone'}</p></div><div className="text-right text-sm"><div className="font-semibold">{c.status||'—'}</div><div className="text-xs text-slate-400">{c.email||''}</div></div></div><div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-3 mt-5"><Card title="Packages" value={s.packages}/><Card title="Containers" value={s.containers}/><Card title="Shipments" value={s.shipments}/><Card title="CBM" value={Number(s.total_cbm||0).toFixed(3)}/><Card title="Weight" value={`${Number(s.total_weight||0).toFixed(2)} KG`}/><Card title="Invoiced" value={money(s.invoiced)}/><Card title="Paid" value={money(s.paid)}/><Card title="Outstanding" value={money(s.outstanding)}/></div></section>
  <div className="flex gap-1 overflow-x-auto border-b">{tabs.map(([k,l])=><button key={k} onClick={()=>setTab(k)} className={`px-4 py-3 text-xs font-semibold border-b-2 whitespace-nowrap ${tab===k?'border-blue-600 text-blue-600':'border-transparent text-slate-500'}`}>{l}</button>)}</div>
  {tab==='overview'&&<div className="grid md:grid-cols-2 gap-4"><section className="rounded-xl border bg-white p-5"><h2 className="font-bold flex gap-2 items-center"><Boxes size={18}/> Logistics Summary</h2><div className="mt-4 space-y-3 text-sm"><div className="flex justify-between"><span>Customer ID</span><b>{c.customer_id}</b></div><div className="flex justify-between"><span>Username</span><b>{c.username||'—'}</b></div><div className="flex justify-between"><span>Address</span><b>{c.address||'—'}</b></div><div className="flex justify-between"><span>Sales Owner</span><b>{customer360SalesOwnerName(c.sales_owner, c.salesOwner)}</b></div></div></section><section className="rounded-xl border bg-white p-5"><h2 className="font-bold flex gap-2 items-center"><CircleDollarSign size={18}/> Finance Summary</h2><div className="mt-4 grid grid-cols-3 gap-3"><Card title="Invoiced" value={money(s.invoiced)}/><Card title="Paid" value={money(s.paid)}/><Card title="Outstanding" value={money(s.outstanding)}/></div></section></div>}
  {tab==='legacy_packages'&&<LegacyPackagesTab customerId={id} />}
  {tab==='packages'&&<section className="rounded-xl border bg-white overflow-hidden"><Table headers={['Package','Tracking','Product','CBM','Weight','Status']} rows={packages.map(p=>[p.package_id,p.tracking_number,p.product_name,Number(p.total_cbm||0).toFixed(3),`${Number(p.total_weight||0).toFixed(2)} KG`,p.status])}/></section>}
  {tab==='containers'&&<section className="rounded-xl border bg-white overflow-hidden"><Table headers={['Container','Type','Shipment','Status','Location']} rows={containers.map(x=>[x.container_number,x.container_type,x.shipment?.shipment_number,x.status,x.current_location])}/></section>}
  {tab==='shipments'&&<section className="rounded-xl border bg-white overflow-hidden"><Table headers={['Shipment','Route','Mode','Status','ETA']} rows={shipments.map(x=>[x.shipment_number,`${x.origin} → ${x.destination}`,x.shipping_mode,x.status,x.eta])}/></section>}
  {tab==='tracking'&&<section className="rounded-xl border bg-white p-5"><div className="space-y-4">{tracking.map((e,i)=><div key={e.id||i} className="flex gap-3"><Clock3 size={17} className="text-blue-600 mt-0.5"/><div><b className="text-sm">{e.status}</b><div className="text-xs text-slate-500">{e.location||'—'} · {fmt(e.event_at)}</div><div className="text-xs mt-1">{e.note||''}</div></div></div>)}{!tracking.length&&<div className="text-sm text-slate-400">No tracking events.</div>}</div></section>}
  {tab==='invoices'&&<section className="rounded-xl border bg-white overflow-hidden"><Table headers={['Invoice','Total','Paid','Outstanding','Status','Due']} rows={invoices.map(x=>[x.invoice_no,money(x.grand_total),money(x.paid_amount),money(x.outstanding),x.status,x.due_date])}/></section>}
  {tab==='payments'&&<section className="rounded-xl border bg-white overflow-hidden"><Table headers={['Payment','Receipt','Invoice','Amount','Method','Date']} rows={payments.map(x=>[x.payment_no,x.receipt_no,x.invoice_id,money(x.amount),x.method,fmt(x.paid_at)])}/></section>}
  {tab==='statement'&&<section className="rounded-xl border bg-white p-5"><div className="grid md:grid-cols-3 gap-3 mb-5"><Card title="Invoiced" value={money(s.invoiced)}/><Card title="Paid" value={money(s.paid)}/><Card title="Outstanding" value={money(s.outstanding)}/></div><div className="space-y-2">{[...invoices.map(x=>({...x,_t:'Invoice',_d:x.created_at,_a:x.grand_total})),...payments.map(x=>({...x,_t:'Payment',_d:x.paid_at,_a:x.amount}))].sort((a,b)=>new Date(b._d)-new Date(a._d)).map((x,i)=><div key={i} className="border-b py-3 flex justify-between"><div><b>{x._t}</b><div className="text-xs text-slate-500">{x.invoice_no||x.payment_no||x.receipt_no} · {fmt(x._d)}</div></div><span className={x._t==='Payment'?'text-emerald-600':'text-slate-800'}>{money(x._a)}</span></div>)}</div></section>}
 </div>;
}


// Keep a Customer 360 rendering error from taking down the whole HFL screen.
class Customer360ErrorBoundary extends React.Component {
 constructor(props) { super(props); this.state = { failed: false }; }
 static getDerivedStateFromError() { return { failed: true }; }
 render() {
  if (this.state.failed) {
   return <section className="mx-auto mt-8 max-w-xl rounded-xl border border-rose-200 bg-white p-6">
    <h1 className="text-lg font-semibold text-slate-900">Customer 360 display error</h1>
    <p className="mt-2 text-sm text-slate-600">This view could not be displayed. No customer data was changed.</p>
    <button type="button" onClick={() => window.history.back()} className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Back to Customers</button>
   </section>;
  }
  return this.props.children;
 }
}

export default function Customer360() {
 return <Customer360ErrorBoundary><Customer360Content /></Customer360ErrorBoundary>;
}
