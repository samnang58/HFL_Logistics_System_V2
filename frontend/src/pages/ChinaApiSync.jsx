import YangChengMonitor from "../components/YangChengMonitor.jsx";
import HflExchangeSummary from "../components/HflExchangeSummary.jsx";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import React,{useEffect,useState} from "react";
import {RefreshCw,CheckCircle2,AlertTriangle,Database,Clock3,Activity,Play,Eye,Server} from "lucide-react";
import { formatHflDateTime } from "../utils/dateTime.js";
import {chinaSyncApi} from "../services/chinaSyncApi.js";
import apiClient from "../api/apiClient.js";
import ChinaSyncMonitor, {useChinaSyncMonitor} from "../components/ChinaSyncMonitor.jsx";

import ChinaWaybillDetailPanel from "../components/ChinaWaybillDetailPanel.jsx";

const fmt=(v)=>formatHflDateTime(v);
const Badge=({ok,label})=><span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${ok?"border-emerald-200 bg-emerald-50 text-emerald-700":"border-amber-200 bg-amber-50 text-amber-700"}`}>{ok?<CheckCircle2 size={13}/>:<AlertTriangle size={13}/>} {label}</span>;
export default function ChinaApiSync({allowWaybillDetail = false}){
  const { t } = useLanguage();
  const translateStatus = value => {
    if (typeof value !== "string") return value;
    const key = value.charAt(0).toUpperCase() + value.slice(1);
    const translated = t(key);
    return translated === key ? value : translated;
  };
 const [status,setStatus]=useState(null),[logs,setLogs]=useState([]),[mockBusy,setMockBusy]=useState(false),[msg,setMsg]=useState(""),[filters,setFilters]=useState({inside_no:"",date_from:"",date_to:""}),[mockStatus,setMockStatus]=useState(null);
 const load=async()=>{try{const [s,l,m]=await Promise.all([chinaSyncApi.status(),chinaSyncApi.logs({per_page:10}), apiClient.get("/china-sync/mock/status")]);setStatus(s);setLogs(l?.data??[]);setMockStatus(m?.data??m)}catch(e){setMsg(e.message)}};
 useEffect(()=>{load()},[]);
  const sync = useChinaSyncMonitor();
  const busy = sync.busy;

  const finishSync = async (action) => {
    setMsg("");
    const final = await action();
    if (final) await load();
  };

  const run = () => finishSync(() => sync.start(filters));
 return <div className="space-y-5">
  <div className="flex flex-wrap items-start justify-between gap-4"><div><div className="flex items-center gap-2"><RefreshCw className="text-blue-600" size={22}/><h1 className="text-2xl font-bold text-slate-950">{t("China API Sync")}</h1></div><p className="mt-1 text-sm text-slate-500">{t("Yangcheng / 海发物流 → HFL Packages → Containers. No container number is hard-coded.")}</p></div><div className="flex flex-wrap gap-2"><button onClick={run} disabled={!sync.canSubmit || status?.configured !== true} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"><Play size={16}/>{t(busy?"Syncing...":"Sync Real China API")}</button></div></div>
  {allowWaybillDetail && <ChinaWaybillDetailPanel />}
  <HflExchangeSummary />
  <YangChengMonitor />
  <ChinaSyncMonitor monitor={sync}
    onResume={id => finishSync(() => sync.resume(id))} t={t}/>
  <div className="grid gap-4 md:grid-cols-5"><Card icon={Server} title={t("Connection")} value={t(status?.mode==="mock"?"Mock API":(status?.configured?"Real API":"Not configured"))}/><Card icon={Database} title={t("Mock Data")} value={mockStatus?`${mockStatus.packages_available} ${t("packages")} / ${mockStatus.containers_available} ${t("containers")}`:"—"}/><Card icon={Clock3} title={t("Last Sync")} value={fmt(status?.last_sync?.synced_at)}/><Card icon={Database} title={t("Last Received")} value={status?.last_sync?.received??0}/><Card icon={Activity} title={t("Last Status")} value={translateStatus(status?.last_sync?.status??"—")}/></div>
  {status?.configured !== true && <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"><b>{t("Real China API — Not Configured.")}</b>{" "}{t("Waiting for the authorized API URL and Token. Real synchronization is currently disabled.")}</div>}
  <section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center justify-between"><div><h2 className="font-bold">{t("Sync Scope")}</h2><p className="text-xs text-slate-400 mt-1">{t("Use a container or date range when needed. Each background import is limited to 2,000 rows and 20 pages.")}</p></div><Eye size={18} className="text-slate-400"/></div><div className="mt-4 grid gap-3 md:grid-cols-3"><input className="rounded-xl border px-3 py-2.5 text-sm" placeholder={t("Container / InsideNO (optional)")} value={filters.inside_no} onChange={e=>setFilters({...filters,inside_no:e.target.value})}/><input type="date" className="rounded-xl border px-3 py-2.5 text-sm" value={filters.date_from} onChange={e=>setFilters({...filters,date_from:e.target.value})}/><input type="date" className="rounded-xl border px-3 py-2.5 text-sm" value={filters.date_to} onChange={e=>setFilters({...filters,date_to:e.target.value})}/></div>{msg&&<div className="mt-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">{msg}</div>}</section>
  <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="border-b p-5"><h2 className="font-bold">{t("Sync History")}</h2></div><div className="overflow-x-auto"><table className="min-w-[900px] w-full text-sm"><thead className="bg-slate-50 text-left text-xs text-slate-500"><tr>{["Time","Status","Received","Created","Updated","Containers","Attached","Failed","Message"].map(x=><th className="px-4 py-3" key={x}>{t(x)}</th>)}</tr></thead><tbody className="divide-y">{logs.map(x=><tr key={x.id}><td className="px-4 py-3">{fmt(x.synced_at)}</td><td className="px-4"><Badge ok={x.status==='success'} label={translateStatus(x.status)}/></td><td className="px-4">{x.received}</td><td className="px-4">{x.created_count}</td><td className="px-4">{x.updated_count}</td><td className="px-4">{x.containers_created??"—"}</td><td className="px-4">{x.packages_attached??"—"}</td><td className="px-4">{x.failed_count}</td><td className="px-4 max-w-xs truncate">{x.message||"—"}</td></tr>)}{!logs.length&&<tr><td colSpan="9" className="p-10 text-center text-slate-400">{t("No sync history yet.")}</td></tr>}</tbody></table></div></section>
 </div>;
}
function Card({icon:Icon,title,value}){return <div className="rounded-2xl border border-slate-200 bg-white p-4"><Icon size={18} className="text-blue-600"/><div className="mt-4 text-xs text-slate-400">{title}</div><div className="mt-1 truncate text-lg font-bold text-slate-950">{value}</div></div>}
