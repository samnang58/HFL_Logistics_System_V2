import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, Download, Upload, Filter, RotateCcw, Eye, Pencil, MoreHorizontal, Printer, Package, Truck, CheckCircle2, Clock3, AlertTriangle, Users, UserRound, Crown, Database, Plane, Ship, Tag, Boxes, Settings, Bell, Globe2, Building2, MapPin, Mail, Phone, Wrench, Save, RefreshCw, FileSpreadsheet, XCircle, CircleDollarSign, ChevronDown } from 'lucide-react';
import PrintPackageModal from './PrintPackageModal.jsx';
import userApi from '../services/userApi.js';
import StaffAvatar from '../components/StaffAvatar.jsx';
import WarehouseManagement from './WarehouseManagement.jsx';
import DataExportCenter from '../components/DataExportCenter.jsx';
import CompanySettingsPanel from '../components/CompanySettingsPanel.jsx';
import apiClient from '../api/apiClient.js';
import { formatHflDateTime } from '../utils/dateTime.js';

const cn=(...x)=>x.filter(Boolean).join(' ');
const statusMap={Delivered:'green', 'In Transit':'blue','At Warehouse':'purple','In Customs':'orange',Pending:'red',Active:'green',Inactive:'red',Completed:'green',Processing:'orange',Failed:'red'};
const tone={blue:'bg-blue-50 text-blue-600',green:'bg-emerald-50 text-emerald-600',purple:'bg-purple-50 text-purple-600',orange:'bg-orange-50 text-orange-600',red:'bg-red-50 text-red-600'};
function Button({children,primary=false,icon:Icon,...p}){return <button {...p} className={cn('h-10 px-4 rounded-lg border text-sm font-semibold inline-flex items-center justify-center gap-2 transition',primary?'bg-blue-600 text-white border-blue-600 hover:bg-blue-700':'bg-white text-slate-700 border-slate-200 hover:bg-slate-50',p.className)}>{Icon&&<Icon size={16}/>} {children}</button>}
function Select({label,children}){return <label className="flex-1 min-w-[150px]"><span className="block text-xs font-medium text-slate-600 mb-1.5">{label}</span><div className="h-10 border border-slate-200 bg-white rounded-lg px-3 flex items-center justify-between text-sm text-slate-600">{children||'All'}<ChevronDown size={15}/></div></label>}
function SearchBox({placeholder}){return <div className="h-10 flex-1 min-w-[220px] border border-slate-200 rounded-lg bg-white flex items-center gap-2 px-3"><Search size={17} className="text-slate-400"/><input className="outline-none flex-1 text-sm text-slate-700 placeholder:text-slate-400 bg-transparent" placeholder={placeholder}/></div>}
function Stat({icon:Icon,title,value,delta='12%',dir='up',color='blue'}){return <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-start gap-3"><div className={cn('w-12 h-12 rounded-xl flex items-center justify-center',tone[color])}><Icon size={26}/></div><div><div className="text-sm text-slate-500">{title}</div><div className="text-2xl font-bold text-slate-900 mt-0.5">{value}</div><div className={cn('text-sm font-semibold mt-1',dir==='down'?'text-red-500':'text-emerald-600')}>{dir==='down'?'↓':'↑'} {delta}</div><div className="text-xs text-slate-400">vs last month</div></div></div>}
function Status({value}){const c=statusMap[value]||'blue';return <span className={cn('inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold',tone[c])}><span className="w-1.5 h-1.5 rounded-full bg-current"/>{value}</span>}
function Actions({onView,onPrint}){return <div className="flex items-center justify-end gap-3 text-slate-500"><Eye size={17} className="cursor-pointer hover:text-blue-600" onClick={onView}/><Printer size={16} className="cursor-pointer hover:text-blue-600" onClick={onPrint}/><Pencil size={16} className="cursor-pointer hover:text-blue-600"/><MoreHorizontal size={18} className="cursor-pointer hover:text-blue-600"/></div>}
function TableShell({title,subtitle,children,tools=true}){return <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm"><div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between"><div><h3 className="font-bold text-slate-800">{title}</h3><p className="text-xs text-slate-400 mt-0.5">{subtitle}</p></div>{tools&&<div className="flex gap-2"><Button icon={Download}>Export</Button><Button icon={MoreHorizontal}> </Button></div>}</div>{children}</div>}
function Pagination({total='1,249'}){return <div className="px-4 py-3 flex items-center justify-between text-sm text-slate-500"><span>Show <span className="inline-flex h-9 min-w-14 px-3 items-center justify-center border rounded-lg mx-2">10⌄</span> per page</span><div className="flex items-center gap-1"><button className="w-9 h-9 border rounded-lg">‹</button><button className="w-9 h-9 bg-blue-600 text-white rounded-lg">1</button>{[2,3,4,5].map(n=><button key={n} className="w-9 h-9 border rounded-lg">{n}</button>)}<button className="w-9 h-9 border rounded-lg">…</button><button className="w-9 h-9 border rounded-lg">{total}</button><button className="w-9 h-9 border rounded-lg">›</button></div></div>}
function Page({icon:Icon,title,subtitle,actions,children}){return <div className="space-y-4"><div className="flex items-center justify-between"><div className="flex items-center gap-3"><div className="w-12 h-12 rounded-xl bg-blue-600 text-white flex items-center justify-center"><Icon size={26}/></div><div><h1 className="text-2xl font-bold text-slate-900">{title}</h1><p className="text-sm text-slate-500">{subtitle}</p></div></div><div className="flex gap-2">{actions}</div></div>{children}</div>}
function FilterBar({children}){return <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap gap-3 items-end">{children}<Button primary icon={Filter}>Filter</Button><Button icon={RotateCcw}>Reset</Button></div>}

const packages=[['HFL9727-JPZ','YC1000-01','HFL9727...','China','Cambodia','LAND','In Transit','2025-09-11','Clothes'],['HFL9702-EK','YC1000-02','HFL9702...','China','Cambodia','LAND','At Warehouse','2025-09-10','Health Products'],['HFL8692-JPZ','YC1000-03','HFL8692...','China','Cambodia','SEA','Delivered','2025-09-09','Electronics'],['HFL8293-JPZ','YC1000-04','HFL8293...','China','Cambodia','SEA','In Customs','2025-09-09','Food'],['VBUY-EK-SSA','YC1000-05','HFL9702...','China','Cambodia','AIR','Pending','2025-09-08','Shoes'],['KNG8688-JPZ','YC1000-06','HFL8688...','China','Cambodia','LAND','In Transit','2025-09-07','Bags'],['HFL3129-JPZ','YC1000-07','HFL3129...','China','Cambodia','LAND','Delivered','2025-09-07','Plastic Products'],['SDL2012-JPZ','YC1000-08','HFL2012...','China','Cambodia','SEA','At Warehouse','2025-09-06','Machinery Parts'],['HFL8538-JPZ','YC1000-09','HFL8538...','China','Cambodia','LAND','In Transit','2025-09-06','Household Items'],['HFL3110-EK','YC1000-10','HFL3110...','China','Cambodia','AIR','Pending','2025-09-05','Sample']];
export function HFLPackage(){
  const navigate=useNavigate();
  const [printRow,setPrintRow]=useState(null);
  const toPkgProp=(r)=>({ id:r[0], number:r[0].replace(/[^0-9]/g,'')||'—', status:r[6], customer:r[2], customerName:r[2], title:r[8], containerId:r[1], shippingDate:r[7], fromTo:`${r[3]} / ${r[4]}`, shippingMode:r[5], trackingNumber:'-', weight:'-', volume:'-', dimension:'-', sizeUom:'-', weightPrice:'-', volumePrice:'-', packagePrice:'-', pricingList:'-', fromWarehouse:r[3], toWarehouse:r[4], item:{code:r[1],name:r[8],uom:'-',qty:'1',price:'0.00',amount:'0.00'} });
  return <Page icon={Package} title="HFL Package" subtitle="Manage all incoming and outgoing packages" actions={<><Button icon={Upload}>Import</Button><Button icon={Download}>Export</Button><Button primary icon={Plus}>Add HFL Package</Button></>}><div className="grid grid-cols-2 xl:grid-cols-6 gap-3"><Stat icon={Package} title="Total Packages" value="12,486" color="blue"/><Stat icon={Truck} title="In Transit" value="3,245" color="green" delta="8%"/><Stat icon={Building2} title="At Warehouse" value="2,864" color="purple" delta="5%"/><Stat icon={AlertTriangle} title="In Customs" value="1,236" color="orange" delta="3%" dir="down"/><Stat icon={CheckCircle2} title="Delivered" value="4,892" color="green" delta="15%"/><Stat icon={AlertTriangle} title="Pending" value="249" color="red" delta="6%" dir="down"/></div><FilterBar><Select label="Status">All Status</Select><Select label="From Warehouse">All</Select><Select label="To Warehouse">All</Select><Select label="Shipping Mode">All</Select><Select label="Date Range">Start date → End date</Select><SearchBox placeholder="Search package, code, customer..."/></FilterBar><TableShell title="📦  Package List" subtitle="Showing 1,000 of 12,486 packages"><div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 text-xs text-slate-600"><tr>{['','ID','Code','Customer','From','To','Shipping Mode','Status','Shipping Date','Title / Description','Action'].map(h=><th key={h} className="text-left px-3 py-3 whitespace-nowrap">{h}</th>)}</tr></thead><tbody>{packages.map((r,i)=><tr key={i} className="border-t border-slate-100 hover:bg-slate-50"><td className="px-3 py-2"><input type="checkbox"/></td>{r.map((v,j)=><td key={j} className={`px-3 py-2 whitespace-nowrap ${j===0?'cursor-pointer text-blue-600 hover:underline':''}`} onClick={j===0?()=>navigate(`/hfl-package/${encodeURIComponent(r[0])}`):undefined}>{j===6?<Status value={v}/>:j===0?<b>{v}</b>:v}</td>)}<td className="px-3 py-2"><Actions onView={()=>navigate(`/hfl-package/${encodeURIComponent(r[0])}`)} onPrint={()=>setPrintRow(r)}/></td></tr>)}</tbody></table></div><Pagination/></TableShell><PrintPackageModal open={!!printRow} onClose={()=>setPrintRow(null)} pkg={printRow?toPkgProp(printRow):undefined}/></Page>;
}

const tracking=[['TRK750067363910','HFL9727-JPZ','HFL9727 - LAND','Delivered','2025-09-01 10:25','2025-09-11 16:40'],['TRK700884195907','HFL9702-EK','HFL9702 - LAND','In Transit','2025-09-02 09:12','2025-09-11 09:20'],['TRK700884195876','HFL8692-JPZ','HFL8692 - SEA','At Warehouse','2025-09-02 14:33','2025-09-10 18:05'],['TRK2102979','HFL8293-JPZ','HFL8293 - SEA','In Customs','2025-09-03 11:20','2025-09-09 13:10'],['TRK2102988','VBUY-EK-SSA','VBUY - AIR','Pending','2025-09-03 15:40','2025-09-08 10:22'],['TRK2103006','KNG8688-JPZ','KNG8688 - LAND','In Transit','2025-09-04 08:15','2025-09-07 16:33'],['TRK2103049','HFL3129-JPZ','HFL3129 - LAND','Delivered','2025-09-04 14:50','2025-09-07 11:12'],['TRK9820861500964','SDL2012-JPZ','SDL2012 - SEA','At Warehouse','2025-09-05 09:18','2025-09-06 17:45'],['TRK710066760019','HFL8538-JPZ','HFL8538 - LAND','In Transit','2025-09-05 11:02','2025-09-06 12:30'],['TRK78962189733656','HFL3110-EK','HFL3110 - AIR','Pending','2025-09-06 13:40','2025-09-05 16:20']];
export function TrackingNumber(){return <Page icon={Search} title="Tracking Number" subtitle="Manage all tracking numbers and their status" actions={<><Button icon={Upload}>Import</Button><Button icon={Download}>Export</Button><Button primary icon={Plus}>Add Tracking Number</Button></>}><div className="grid grid-cols-2 xl:grid-cols-4 gap-3"><Stat icon={Tag} title="Total Tracking Numbers" value="7,520"/><Stat icon={CheckCircle2} title="Delivered" value="3,860" color="green" delta="18%"/><Stat icon={Truck} title="In Transit" value="2,450" color="blue" delta="5%"/><Stat icon={Clock3} title="Pending" value="1,210" color="red" delta="8%" dir="down"/></div><FilterBar><SearchBox placeholder="Search tracking number..."/><SearchBox placeholder="Search package ID..."/><Select label="Customer">All Customers</Select><Select label="Status">All Status</Select><Select label="Date Range">Start date → End date</Select></FilterBar><TableShell title="🔎  Tracking Number List" subtitle="Showing 1,000 of 7,520 tracking numbers"><div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 text-xs"><tr>{['','Tracking Number','Package ID','Customer','Status','Created At','Updated At','Action'].map(h=><th key={h} className="text-left px-3 py-3">{h}</th>)}</tr></thead><tbody>{tracking.map((r,i)=><tr className="border-t border-slate-100" key={i}><td className="px-3 py-2"><input type="checkbox"/></td><td className="px-3 py-2 font-semibold">{r[0]}</td><td className="px-3 py-2 text-blue-600">{r[1]}</td><td className="px-3 py-2">{r[2]}</td><td className="px-3 py-2"><Status value={r[3]}/></td><td className="px-3 py-2">{r[4]}</td><td className="px-3 py-2">{r[5]}</td><td className="px-3 py-2"><Actions/></td></tr>)}</tbody></table></div><Pagination total="752"/></TableShell></Page>}

export function DataImport(){const rows=[['package_data_20250911.xlsx','HFL Package','1,250','1,230','20','Completed','Daneth Sok','2025-09-11 09:25'],['tracking_list.csv','Tracking Number','800','798','2','Completed','Samnang','2025-09-10 16:40'],['customer_data.xlsx','Customer','560','555','5','Completed','Koemhean','2025-09-09 14:20'],['pricing_list.xlsx','Pricing List','120','120','0','Completed','Daneth Sok','2025-09-08 10:15'],['user_list.xlsx','App User','45','44','1','Failed','Sokthy','2025-09-07 16:30'],['customer_group.csv','Customer Group','25','25','0','Completed','Ching','2025-09-06 11:12'],['shipping_mode.xlsx','Shipping Mode','12','12','0','Completed','Daneth Sok','2025-09-05 13:45'],['package_update.xlsx','HFL Package','980','970','10','Processing','Samnang','2025-09-04 09:20'],['invalid_data_test.xlsx','Customer','300','280','20','Failed','Koemhean','2025-09-03 17:10'],['tracking_import.csv','Tracking Number','760','760','0','Completed','Daneth Sok','2025-09-02 08:50']];return <Page icon={Database} title="Data Import" subtitle="Import data from Excel or CSV files into the system" actions={<Button icon={Download}>Import Template</Button>}><div className="grid grid-cols-2 xl:grid-cols-4 gap-3"><Stat icon={Upload} title="Total Imports" value="128" color="green"/><Stat icon={CheckCircle2} title="Completed" value="112" color="blue" delta="15%"/><Stat icon={Clock3} title="Processing" value="8" color="orange" delta="0%"/><Stat icon={XCircle} title="Failed" value="8" color="red" delta="20%" dir="down"/></div><div className="bg-white border rounded-xl overflow-hidden"><div className="flex gap-8 px-5 border-b"><button className="py-4 text-sm font-bold text-blue-600 border-b-2 border-blue-600">Import Data</button><button className="py-4 text-sm text-slate-500">Import History</button><button className="py-4 text-sm text-slate-500">Templates</button></div><div className="p-4 grid lg:grid-cols-3 gap-4"><div className="lg:col-span-2 border-2 border-dashed border-blue-100 rounded-xl min-h-48 flex flex-col items-center justify-center text-center"><Upload className="text-blue-400" size={38}/><b className="mt-3">Drag & drop your file here</b><span className="text-sm text-slate-400">or click to browse</span><span className="text-xs text-slate-400 mt-2">Supported file formats: .xlsx, .xls, .csv<br/>Maximum file size: 10 MB</span><Button primary className="mt-3">Choose File</Button></div><div className="bg-slate-50 rounded-xl p-4"><h3 className="font-bold text-blue-600">Import Options</h3><div className="grid grid-cols-2 gap-3 mt-4"><Select label="Import Type">HFL Package</Select><Select label="File Encoding">UTF-8 (Recommended)</Select></div>{['First row contains headers','Skip duplicate records','Send notification after import'].map((x,i)=><div className="flex items-center gap-3 mt-4" key={x}><div className={cn('w-9 h-5 rounded-full p-0.5',i<2?'bg-blue-600':'bg-slate-300')}><div className="w-4 h-4 bg-white rounded-full ml-auto"/></div><span className="text-sm">{x}</span></div>)}</div></div></div><TableShell title="Recent Imports" subtitle="Showing 10 of 128 imports" tools={false}><div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 text-xs"><tr>{['#','File Name','Import Type','Total Records','Success','Failed','Status','Imported By','Imported At','Action'].map(h=><th key={h} className="text-left px-3 py-3">{h}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr className="border-t" key={i}><td className="px-3 py-2">{i+1}</td>{r.map((v,j)=><td key={j} className="px-3 py-2 whitespace-nowrap">{j===5?<span className={v==='0'?'text-emerald-600':'text-red-500'}>{v}</span>:j===6?<Status value={v}/>:v}</td>)}<td className="px-3 py-2"><Actions/></td></tr>)}</tbody></table></div><Pagination total="13"/></TableShell></Page>}

const users=[['Daneth Sok','danethsok','daneth@hfl.com','Administrator','IT','Active','2025-09-12 08:46'],['Samnang','samnang','samnang@hfl.com','Website User','Marketing','Active','2025-09-12 07:20'],['Sokthy','sokthy','sokthy@hfl.com','Staff','Operation','Active','2025-09-11 18:32'],['Ching','ching','ching@hfl.com','Staff','Warehouse','Active','2025-09-11 16:10'],['Koemhean','koemhean','koemhean@hfl.com','Manager','Sales','Active','2025-09-10 14:45'],['Sineth','sineth','sineth@hfl.com','Staff','Customer Service','Active','2025-09-10 11:20'],['Dara','dara','dara@hfl.com','Staff','Operation','Inactive','2025-09-08 09:12'],['Visal','visal','visal@hfl.com','Staff','Warehouse','Active','2025-09-07 16:33'],['Sreyneang','sreyneang','sreyneang@hfl.com','Staff','Accounting','Active','2025-09-06 10:05'],['Ratha','ratha','ratha@hfl.com','Viewer','Management','Inactive','2025-09-05 08:21']];
export function AppUser(){
  const [usersList,setUsersList]=useState([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [search,setSearch]=useState('');
  const [role,setRole]=useState('');
  const [modal,setModal]=useState(null);
  const [saving,setSaving]=useState(false);
  const [photoFile,setPhotoFile]=useState(null);
  const [form,setForm]=useState({
    name:'',email:'',phone:'',department:'Sales',
    password:'',role:'Sales',permissions:[]
  });

  const roles=['Admin','Finance','Accounting','Sales','Warehouse','Delivery'];
  const departments=['Sales','Warehouse','Finance','Delivery','Customer Service','Admin','Management','Other'];
  const permissionGroups = [
  {
    title: 'Dashboard & Approvals',
    keys: ['dashboard.view', 'approvals.view']
  },
  {
  title: 'CRM & Customers',
  keys: [
    'crm.view',
    'crm.manage',
    'customers.view',
    'customers.manage'
  ]
},
  {
    title: 'Buying & Stock',
    keys: ['buying.view', 'stock.view']
  },
  {
    title: 'Sales & Pricing',
    keys: ['selling.view', 'pricing.view', 'pricing.manage', 'quotation.view', 'quotation.manage']
  },
    {
      title: 'Shipping & Delivery',
      keys: [
        'shipments.view',
        'shipments.manage',
        'shipping_modes.view',
        'shipping_modes.manage',
        'tracking.view',
        'tracking.manage',
        'deliveries.view',
        'deliveries.manage'
      ]
    },
  {
    title: 'Warehouse Management',
    keys: [
      'warehouses.view',
      'warehouses.manage',
      'china_warehouse.view',
      'china_sync.view',
      'china_sync.manage',
      'cambodia_warehouse.view',
      'cambodia_warehouse.manage',
      'containers.view',
      'containers.manage'
    ]
  },
  {
  title: 'HFL Packages',
  keys: [
    'packages.view', 'packages.photos.all',
    'packages.manage'
  ]
},
{
  title: 'Finance & Accounting',
  keys: [
    'finance.view',
    'income.view',
    'income.manage',
    'expenses.view',
    'expenses.manage',
    'cash.view',
    'cash.manage',
    'finance.close',
    'finance.reopen'
  ]
},
{
  title: 'Invoices & Payments',
  keys: [
    'invoice.view',
    'invoice.create',
    'invoice.print',
    'invoice.download',
    'payment.view',
    'payment.create'
  ]
},
{
  title: 'Billing Settings',
  keys: [
    'billing.settings'
  ]
},
  {
    title: 'Reports & HR',
    keys: ['report.view', 'hr.view']
  },
  {
    title: 'System & Data',
    keys: [
      'data_import.manage',
      'settings.manage',
      'test-data.manage'
    ]
  },
  {
    title: 'Telegram Bot',
    keys: ['telegram.admin_access']
  }
];

const permissions = permissionGroups.flatMap(group => group.keys);

  const load=async()=>{
    setLoading(true);
    setError('');
    try{
      setUsersList(await userApi.list({search,role}));
    }catch(e){
      setError(e?.message||'Failed to load staff');
    }finally{
      setLoading(false);
    }
  };

  React.useEffect(()=>{load();},[search,role]);

  const openCreate=()=>{
    setError('');
    setPhotoFile(null);
    setForm({
      name:'',email:'',phone:'',department:'Sales',
      password:'',role:'Sales',permissions:[]
    });
    setModal('create');
  };

  const openEdit=(u)=>{
    setError('');
    setPhotoFile(null);
    setForm({
      id:u.id,
      name:u.name||'',
      email:u.email||'',
      phone:u.phone||'',
      department:u.department||'Other',
      password:'',
      role:u.role||'Sales',
      permissions:Array.isArray(u.permissions)?u.permissions:[]
    });
    setModal('edit');
  };

  const save=async()=>{
    if(!form.name.trim()||!form.phone.trim()||!form.department){
    setError('Name, phone and department are required.');
    return;
    }

    if(modal==='create'&&(!form.password||form.password.length<8)){
      setError('A password of at least 8 characters is required for new staff.');
      return;
    }

    setSaving(true);
    setError('');
    try{
      const body={
        name:form.name.trim(),
        email:form.email.trim() || null,
        phone:form.phone.trim(),
        department:form.department,
        role:form.role,
        permissions:form.permissions
      };
      if(modal==='create') body.password=form.password;

      const saved = await (modal==='create'
        ? userApi.create(body)
        : userApi.update(form.id,body));
      const savedId = modal==='create' ? saved?.id : form.id;
      if (photoFile) {
        if (!savedId) {
          setError('Staff was saved but its ID was not returned. Reopen Edit Staff to upload the photo.');
          setModal(null);
          await load();
          return;
        }
        try {
          await userApi.uploadAvatar(savedId, photoFile);
        } catch (photoError) {
          const detail = photoError?.payload?.message || photoError?.message || 'Unknown upload error';
          const status = photoError?.status || 'Network error';
          console.error('Staff avatar upload failed:', {
            status,
            message: detail,
            errors: photoError?.errors || {},
          });
          setForm(f => ({...f, id: savedId, password: ''}));
          setModal('edit');
          await load();
          setError(`Staff details saved, but photo upload failed (${status}): ${detail}`);
          return;
        }
      }
      setPhotoFile(null);
      setModal(null);
      await load();
    }catch(e){
      setError(e?.message||'Unable to save staff');
    }finally{
      setSaving(false);
    }
  };

  const disableStaff=async(u)=>{
  if(String(u.role||'').trim().toLowerCase()==='super admin'){
    setError('Super Admin accounts cannot be disabled.');
    return;
  }

  if(!window.confirm(`Disable ${u.name}? This staff member will lose access to the system.`)){
    return;
  }

  setError('');

  try{
    await userApi.remove(u.id);
    await load();
  }catch(e){
    setError(e?.message||'Unable to disable staff');
  }
};

const enableStaff=async(u)=>{
  if(String(u.role||'').trim().toLowerCase()==='super admin'){
    setError('Super Admin accounts cannot be modified here.');
    return;
  }

  if(!window.confirm(`Enable ${u.name}?`)){
    return;
  }

  setError('');

  try{
    await userApi.update(u.id,{
      name:u.name,
      email:u.email||null,
      phone:u.phone,
      department:u.department,
      role:u.role,
      permissions:Array.isArray(u.permissions)?u.permissions:[],
      is_active:true
    });

    await load();
  }catch(e){
    setError(e?.message||'Unable to enable staff');
  }
};

  const reset=async(u)=>{
    const password=window.prompt(`New password for ${u.name} (minimum 8 characters):`);
    if(!password) return;
    if(password.length<8){
      setError('Password must contain at least 8 characters.');
      return;
    }
    try{
      await userApi.resetPassword(u.id,password);
      window.alert('Password reset successfully.');
    }catch(e){
      setError(e?.message||'Unable to reset password');
    }
  };

  const togglePermission=(name)=>setForm(f=>({
    ...f,
    permissions:f.permissions.includes(name)
      ? f.permissions.filter(x=>x!==name)
      : [...f.permissions,name]
  }));

  const active=usersList.filter(
      u=>u.is_active===true
    ).length;

  return <Page
    icon={Users}
    title="HFL Logistics Staff Management"
    subtitle="Manage staff profiles, departments, roles and individual access permissions"
    actions={<Button primary icon={Plus} onClick={openCreate}>Add Staff</Button>}
  >
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
      <Stat icon={UserRound} title="Total Staff" value={usersList.length}/>
      <Stat icon={UserRound} title="Active Staff" value={active} color="green"/>
      <Stat icon={UserRound} title="Inactive Staff" value={Math.max(0,usersList.length-active)} color="red"/>
      <Stat icon={Crown} title="Administrators" value={usersList.filter(u=>['Super Admin','Admin'].includes(u.role)).length} color="purple"/>
    </div>

    {error&&<div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-sm">{error}</div>}

    <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap gap-3 items-center">
      <div className="h-10 flex-1 min-w-[220px] border border-slate-200 rounded-lg bg-white flex items-center gap-2 px-3">
        <Search size={17} className="text-slate-400"/>
        <input
          value={search}
          onChange={e=>setSearch(e.target.value)}
          className="outline-none flex-1 text-sm"
          placeholder="Search name, email, phone or department..."
        />
      </div>
      <select value={role} onChange={e=>setRole(e.target.value)} className="h-10 border border-slate-200 rounded-lg px-3 text-sm">
        <option value="">All Roles</option>
        {roles.map(r=><option key={r} value={r}>{r}</option>)}
      </select>
      <Button icon={RotateCcw} onClick={()=>{setSearch('');setRole('');}}>Reset</Button>
    </div>

    <div className="bg-white border border-slate-200 rounded-xl p-4">
      <h3 className="text-sm font-semibold text-slate-800 mb-4">👥 Staff List</h3>
      {loading ? <p className="text-sm text-slate-500 py-8 text-center">Loading staff...</p> : null}
      {!loading && !usersList.length ? <p className="text-sm text-slate-500 py-8 text-center">No staff found.</p> : null}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {usersList.map(u => {
          const isSuper = String(u.role || '').trim().toLowerCase() === 'super admin';
          const permissionCount = Array.isArray(u.permissions) ? u.permissions.length : 0;
          return (
            <div key={u.id} className="border border-slate-200 rounded-xl p-4 flex flex-col gap-3 min-w-0 bg-white shadow-sm">
              <div className="flex items-center gap-3 min-w-0">
                <StaffAvatar id={u.id} name={u.name} hasAvatar={u.has_avatar} version={u.updated_at} className="w-14 h-14" />
                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-semibold text-slate-900 break-words">{u.name || 'Unnamed staff'}</h4>
                  <p className="text-xs text-slate-500 break-words">{u.role || '—'} · {u.department || '—'}</p>
                  <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-xs ${u.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                    {u.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>
              <div className="text-xs text-slate-600 space-y-1 min-w-0">
                <p className="truncate" title={u.email || ''}>{u.email || 'No email'}</p>
                <p className="truncate" title={u.phone || ''}>{u.phone || 'No phone'}</p>
                <p className="text-slate-500">{permissionCount} assigned permissions</p>
              </div>
              <div className="flex flex-wrap gap-2 pt-3 mt-auto border-t border-slate-100">
                {!isSuper ? <>
                  <button type="button" onClick={() => openEdit(u)} className="px-2.5 py-1.5 text-xs rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100">Edit / Photo</button>
                  <button type="button" onClick={() => reset(u)} className="px-2.5 py-1.5 text-xs rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50">Reset PW</button>
                  {u.is_active ? (
                    <button type="button" onClick={() => disableStaff(u)} className="px-2.5 py-1.5 text-xs rounded-md text-red-600 hover:bg-red-50">Disable</button>
                  ) : (
                    <button type="button" onClick={() => enableStaff(u)} className="px-2.5 py-1.5 text-xs rounded-md text-emerald-700 hover:bg-emerald-50">Enable</button>
                  )}
                </> : <span className="text-xs text-slate-400">Protected Super Admin</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>

    {modal&&<div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl w-full max-w-2xl shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="p-5 border-b flex items-center justify-between">
          <div>
            <h3 className="font-bold text-lg">{modal==='create'?'Add Staff':'Edit Staff'}</h3>
            <p className="text-xs text-slate-400">Staff data is saved through the existing Laravel API.</p>
          </div>
          <button onClick={()=>setModal(null)} aria-label="Close staff form"><XCircle/></button>
        </div>

        {error && <div role="alert" className="mx-5 mt-4 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800 break-words">{error}</div>}
        <div className="p-5 grid md:grid-cols-2 gap-4">
          <div className="md:col-span-2 rounded-xl border border-slate-200 p-3 flex items-center gap-4">
            {modal === 'edit' ? (
              <StaffAvatar id={form.id} name={form.name} hasAvatar={usersList.find(u => u.id === form.id)?.has_avatar} version={usersList.find(u => u.id === form.id)?.updated_at} className="w-16 h-16" />
            ) : <StaffAvatar name={form.name} className="w-16 h-16" />}
            <label className="block text-sm flex-1 min-w-0">
              <span className="block font-medium mb-1">Staff Profile Photo (optional)</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" className="block w-full text-xs text-slate-600"
                onChange={e => {
                  const file = e.target.files?.[0] || null;
                  setError(`File input event fired. Files: ${e.target.files?.length || 0}${file ? `; Name: ${file.name}; Type: ${file.type}` : ''}`);
                  if (file && (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024)) {
                    setError('Photo must be JPG, PNG or WebP, at most 2 MB.');
                    setPhotoFile(null);
                    e.target.value = '';
                    return;
                  }
                  setPhotoFile(file);
                  setError('');
                }} />
              {photoFile ? (
                <span className="block text-xs text-green-700 mt-2 break-all">
                  Selected: {photoFile.name} ({(photoFile.size / 1024).toFixed(1)} KB)
                </span>
              ) : (
                <span className="block text-xs text-slate-400 mt-1">No photo selected. JPG, PNG, WebP · 2 MB maximum.</span>
              )}
              <span className="block text-xs text-slate-400 mt-1">Saved securely by HFL Server.</span>
            </label>
          </div>
          <label className="text-sm">Full Name *
            <input required className="mt-1 w-full h-10 border rounded-lg px-3" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/>
          </label>
          <label className="text-sm">Email (Optional)
            <input
              type="email"
              className="mt-1 w-full h-10 border rounded-lg px-3"
              value={form.email}
              onChange={e=>setForm({...form,email:e.target.value})}
              placeholder="Enter email (optional)"
            />
          </label>
          <label className="text-sm">Phone *
            <input required type="tel" className="mt-1 w-full h-10 border rounded-lg px-3" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="Enter phone number"/>
          </label>
          <label className="text-sm">Department *
            <select required className="mt-1 w-full h-10 border rounded-lg px-3" value={form.department} onChange={e=>setForm({...form,department:e.target.value})}>
              {departments.map(d=><option key={d} value={d}>{d}</option>)}
            </select>
          </label>
          <label className="text-sm">Role *
            <select className="mt-1 w-full h-10 border rounded-lg px-3" value={form.role} onChange={e=>setForm({...form,role:e.target.value})}>
              {roles.map(r=><option key={r} value={r}>{r}</option>)}
            </select>
          </label>
          {modal==='create'&&<label className="text-sm">Password *
            <input required minLength={8} type="password" autoComplete="new-password" className="mt-1 w-full h-10 border rounded-lg px-3" value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/>
            <span className="block text-xs text-slate-400 mt-1">At least 8 characters</span>
          </label>}

          <div className="md:col-span-2">
  <div className="text-sm font-semibold mb-2">
    Staff Module Permissions
  </div>

  <p className="text-xs text-slate-500 mb-4">
    Select which modules and actions this staff member can access.
  </p>

  <div className="space-y-4">
    {permissionGroups.map(group => (
      <div
        key={group.title}
        className="border border-slate-200 rounded-xl p-4"
      >
        <h4 className="text-sm font-semibold text-slate-800 mb-3">
          {group.title}
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {group.keys.map(permission => (
            <label
              key={permission}
              className="flex items-center gap-2 text-xs text-slate-700"
            >
              <input
                type="checkbox"
                checked={form.permissions.includes(permission)}
                onChange={() => togglePermission(permission)}
                className="h-4 w-4"
              />

              <span>{permission}</span>
            </label>
          ))}
        </div>
      </div>
    ))}
  </div>
</div>
        </div>

        <div className="p-5 border-t flex justify-end gap-2">
          <Button onClick={()=>setModal(null)}>Cancel</Button>
          <Button primary onClick={save} disabled={saving}>{saving?'Saving...':modal==='create'?'Create Staff':'Save Changes'}</Button>
        </div>
      </div>
    </div>}
  </Page>;
}
const customers=[['HFL9168-JPZ','ABC Trading Co., Ltd.','Agency','China','+86 138 0012 3456','abc@trading.com','Active','2025-08-20'],['KNG8688-JPZ','Sokha Store','End User','Cambodia','+855 12 345 678','sokha.store@gmail.com','Active','2025-08-18'],['HFL7015-JPZ','Modern Home','Commercial','Cambodia','+855 98 765 432','modernhome@gmail.com','Active','2025-08-15'],['HFL8791','Ching Shop','Individual','China','+86 139 8765 4321','ching@qq.com','Active','2025-08-12'],['HFL6177','Ratha Import','Government','Cambodia','+855 77 123 456','ratha@gov.kh','Active','2025-08-10'],['HFL8640','Dara electronics','Commercial','Cambodia','+855 96 654 321','dara.elec@gmail.com','Active','2025-08-08'],['HFL8792-JPZ','Virak Buntham','Agency','Cambodia','+855 88 222 333','info@vbexpress.com','Active','2025-08-05'],['HFL8783','Samnang Retail','End User','Cambodia','+855 12 987 654','samnang.retail@gmail.com','Inactive','2025-08-03'],['HFL8772','Kimly Market','Individual','Cambodia','+855 70 888 222','kimly168@gmail.com','Active','2025-07-28'],['YW-HFL8633-JPZ','Yiwu Supplier','Commercial','China','+86 137 1234 5678','supplier@yiwu.com','Active','2025-07-25']];
export function Customer(){return <Page icon={Users} title="Customer" subtitle="Manage all customers and their information" actions={<><Button icon={Upload}>Import</Button><Button icon={Download}>Export</Button><Button primary icon={Plus}>Add Customer</Button></>}><div className="grid grid-cols-2 xl:grid-cols-4 gap-3"><Stat icon={Users} title="Total Customers" value="627"/><Stat icon={UserRound} title="Active Customers" value="582" color="green" delta="15%"/><Stat icon={UserRound} title="Inactive Customers" value="45" color="red" delta="8%" dir="down"/><Stat icon={Crown} title="VIP Customers" value="86" color="purple" delta="20%"/></div><FilterBar><SearchBox placeholder="Search customer name, code, phone or email..."/><Select label="Customer Group">All Groups</Select><Select label="Territory">All Territories</Select><Select label="Status">All Status</Select></FilterBar><TableShell title="👥  Customer List" subtitle="Showing 1 - 10 of 627 customers"><div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 text-xs"><tr>{['',' #','Customer Code','Customer Name','Customer Group','Territory','Phone','Email','Status','Created At','Action'].map(h=><th key={h} className="text-left px-3 py-3">{h}</th>)}</tr></thead><tbody>{customers.map((r,i)=><tr className="border-t" key={i}><td className="px-3 py-2"><input type="checkbox"/></td><td className="px-3 py-2">{i+1}</td>{r.map((v,j)=><td key={j} className="px-3 py-2 whitespace-nowrap">{j===2?<span className="px-2 py-1 rounded-full bg-blue-50 text-blue-600 text-xs font-semibold">{v}</span>:j===6?<Status value={v}/>:v}</td>)}<td className="px-3 py-2"><Actions/></td></tr>)}</tbody></table></div><Pagination total="63"/></TableShell></Page>}

const groups=[['Agency','Logistics agent, forwarder, partner company','86','Active','2025-07-01 10:25'],['End User','Individual or personal customer','182','Active','2025-07-01 10:30'],['Government','Government offices and public institutions','45','Active','2025-07-01 11:10'],['Non Profit','Non-profit organizations and NGOs','28','Active','2025-07-02 09:15'],['Commercial','Businesses, companies, retailers','213','Active','2025-07-02 14:20'],['Individual','Individual customers','67','Active','2025-07-03 08:45'],['All Customer Groups','System default group (includes all customers)','627','Active','2025-07-01 09:00']];
export function CustomerGroup(){return <Page icon={Users} title="Customer Group" subtitle="Manage customer groups and set group information" actions={<Button primary icon={Plus}>Add Customer Group</Button>}><div className="grid grid-cols-2 xl:grid-cols-4 gap-3"><Stat icon={Users} title="Total Groups" value="7"/><Stat icon={Users} title="Active Groups" value="7" color="green" delta="0%"/><Stat icon={Users} title="Inactive Groups" value="0" color="red" delta="0%"/><Stat icon={Users} title="Total Customers" value="627" color="purple" delta="12%"/></div><FilterBar><SearchBox placeholder="Search group name or description..."/><Select label="Status">All Status</Select></FilterBar><TableShell title="👥  Customer Group List" subtitle="Showing 1 - 7 of 7 customer groups"><div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 text-xs"><tr>{['',' #','Group Name','Description','Total Customers','Status','Created At','Action'].map(h=><th key={h} className="text-left px-3 py-3">{h}</th>)}</tr></thead><tbody>{groups.map((r,i)=><tr className="border-t" key={i}><td className="px-3 py-2"><input type="checkbox"/></td><td className="px-3 py-2">{i+1}</td>{r.map((v,j)=><td key={j} className="px-3 py-2">{j===3?<Status value={v}/>:v}</td>)}<td className="px-3 py-2"><Actions/></td></tr>)}</tbody></table></div><Pagination total="1"/></TableShell></Page>}

const prices=[['China - Cambodia (General)','LAND','China','Cambodia','$180.00','$1.20','$50.00','Active','2025-08-01'],['China - Cambodia (Fast)','LAND','China','Cambodia','$205.00','$1.50','$50.00','Active','2025-08-05'],['Guangzhou - Phnom Penh','SEA','China','Cambodia','$175.00','$0.80','$50.00','Active','2025-08-03'],['Yiwu - Phnom Penh','SEA','China','Cambodia','$165.00','$0.75','$50.00','Active','2025-08-02'],['China - Worldwide (Air)','AIR','China','Worldwide','$6.50','$6.50','$100.00','Active','2025-07-28'],['China - USA (Air)','AIR','China','USA','$7.20','$7.20','$100.00','Active','2025-07-20'],['China - Thailand (Land)','LAND','China','Thailand','$160.00','$1.10','$50.00','Inactive','2025-07-15'],['China - Vietnam (Land)','LAND','China','Vietnam','$150.00','$1.00','$50.00','Active','2025-07-10'],['Special Goods (Battery)','AIR','China','Cambodia','$8.00','$8.00','$150.00','Active','2025-07-05'],['Sample (Small Parcel)','AIR','China','Cambodia','$10.00','$10.00','$50.00','Active','2025-07-01']];
export function PricingList(){return <Page icon={Tag} title="HFL Pricing List" subtitle="Manage shipping rates and pricing for different routes, modes and services" actions={<><Button icon={Upload}>Import</Button><Button icon={Download}>Export</Button><Button primary icon={Plus}>Add Pricing</Button></>}><div className="grid grid-cols-2 xl:grid-cols-4 gap-3"><Stat icon={Database} title="Total Pricing Items" value="48"/><Stat icon={Plane} title="Air Freight Rates" value="12" color="green" delta="8%"/><Stat icon={Ship} title="Sea Freight Rates" value="18" color="blue" delta="20%"/><Stat icon={Truck} title="Land Freight Rates" value="18" color="green" delta="11%"/></div><FilterBar><SearchBox placeholder="Search country, route, rate name..."/><Select label="Shipping Mode">All Modes</Select><Select label="From Country">All Countries</Select><Select label="To Country">All Countries</Select><Select label="Status">All Status</Select></FilterBar><TableShell title="👥  Pricing List" subtitle="Showing 1 - 10 of 48 pricing items"><div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 text-xs"><tr>{['',' #','Rate Name','Shipping Mode','From Country','To Country','Volume Price (USD/CBM)','Weight Price (USD/KG)','Min. Charge','Status','Created At','Action'].map(h=><th key={h} className="text-left px-3 py-3 whitespace-nowrap">{h}</th>)}</tr></thead><tbody>{prices.map((r,i)=><tr className="border-t" key={i}><td className="px-3 py-2"><input type="checkbox"/></td><td className="px-3 py-2">{i+1}</td>{r.map((v,j)=><td key={j} className="px-3 py-2 whitespace-nowrap">{j===7?<Status value={v}/>:v}</td>)}<td className="px-3 py-2"><Actions/></td></tr>)}</tbody></table></div><Pagination total="48"/></TableShell></Page>}

const modes=[['AIR','Air Freight','✈','Air transportation for fast delivery (suitable for urgent cargo)','Active'],['SEA','Sea Freight','⚓','Sea transportation for large volume cargo (economical)','Active'],['LAND','Land Freight','🚚','Land transportation via truck (China - Cambodia)','Active'],['EXPRESS','Express Delivery','📦','Express courier service (small parcel)','Active'],['SPECIAL','Special Goods','⚠','Special cargo (battery, liquid, chemical, etc.)','Active']];
export function ShippingMode(){return <Page icon={Truck} title="Shipping Mode" subtitle="Manage shipping modes and their configurations" actions={<Button primary icon={Plus}>Add Shipping Mode</Button>}><div className="grid grid-cols-2 xl:grid-cols-5 gap-3"><Stat icon={Truck} title="Total Shipping Modes" value="5"/><Stat icon={Plane} title="Air Freight" value="1" color="green" delta="0%"/><Stat icon={Ship} title="Sea Freight" value="1" color="blue" delta="0%"/><Stat icon={Truck} title="Land Freight" value="1" color="green" delta="0%"/><Stat icon={Package} title="Express / Small Parcel" value="2" color="purple" delta="0%"/></div><FilterBar><SearchBox placeholder="Search shipping mode name or code..."/><Select label="Status">All Status</Select></FilterBar><TableShell title="🚚  Shipping Mode List" subtitle="Showing 1 - 5 of 5 shipping modes"><div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 text-xs"><tr>{['',' #','Mode Code','Mode Name','Icon','Description','Status','Created At','Action'].map(h=><th key={h} className="text-left px-3 py-3">{h}</th>)}</tr></thead><tbody>{modes.map((r,i)=><tr className="border-t" key={i}><td className="px-3 py-2"><input type="checkbox"/></td><td className="px-3 py-2">{i+1}</td>{r.map((v,j)=><td key={j} className="px-3 py-2">{j===4?<Status value={v}/>:v}</td>)}<td className="px-3 py-2"><Actions/></td></tr>)}</tbody></table></div><Pagination total="1"/></TableShell><div className="bg-white border rounded-xl p-5"><div className="flex items-center justify-between"><div><h3 className="font-bold text-slate-800">Mode Details</h3><div className="flex items-center gap-3 mt-3"><div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center"><Plane/></div><div><b>Air Freight</b> <Status value="Active"/><p className="text-sm text-slate-400">Fast and reliable air transportation</p></div></div></div><Button icon={Pencil}>Edit</Button></div><div className="grid grid-cols-2 md:grid-cols-5 gap-2 mt-4"><div className="bg-slate-50 p-3 rounded-lg"><small>Mode Code</small><b className="block mt-1">AIR</b></div><div className="bg-slate-50 p-3 rounded-lg"><small>Default Currency</small><b className="block mt-1">USD</b></div><div className="bg-slate-50 p-3 rounded-lg"><small>Typical Transit Time</small><b className="block mt-1">3 - 7 days</b></div><div className="bg-slate-50 p-3 rounded-lg"><small>Minimum Charge</small><b className="block mt-1">$100.00</b></div><div className="bg-slate-50 p-3 rounded-lg"><small>Description</small><b className="block mt-1 text-xs">Air transportation for fast delivery</b></div></div></div></Page>}

export function HFLSettings(){
  const [activeTab,setActiveTab]=useState('General');
  const [canExport,setCanExport]=useState(false);
  React.useEffect(()=>{
    let live=true;
    apiClient.get('/auth/me').then(response=>{
      const payload=response?.data ?? response;
      const user=payload?.user ?? payload?.data ?? payload;
      if(live) setCanExport(user?.role==='Super Admin');
    }).catch(()=>{if(live) setCanExport(false);});
    return ()=>{live=false;};
  },[]);

  const tabs=[
    'General','Company','Warehouse','Shipping','Pricing',
    'Tracking','Notifications','Integrations','Security','System',
    ...(canExport ? ['Data Export'] : [])
  ];

  return (
    <Page
      icon={Settings}
      title="HFL Settings"
      subtitle="Configure system settings, preferences and operational parameters"
    >
      <div className="bg-white border rounded-xl overflow-hidden">

        <div className="flex flex-wrap gap-1 p-2 border-b">
          {tabs.map((tab)=>(
            <button
              key={tab}
              type="button"
              onClick={()=>setActiveTab(tab)}
              className={cn(
                'px-4 py-2.5 rounded-lg text-sm font-semibold',
                activeTab===tab
                  ? 'bg-blue-50 text-blue-600'
                  : 'text-slate-600 hover:bg-slate-50'
              )}
            >
              {tab}
            </button>
          ))}
        </div>

        {['General','Company'].includes(activeTab) && (
          <CompanySettingsPanel tab={activeTab} canManage={canExport} onCompany={()=>setActiveTab('Company')} />
        )}

        {activeTab==='Warehouse' && (
          <div className="p-4">
            <WarehouseManagement />
          </div>
        )}

        {activeTab==='Data Export' && canExport && <DataExportCenter />}

        {!['General','Company','Warehouse','Data Export'].includes(activeTab) && (
          <div className="p-10">
            <div className="max-w-xl mx-auto text-center">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Settings size={30}/>
              </div>

              <h3 className="text-lg font-bold text-slate-800 mt-4">
                {activeTab} Settings
              </h3>

              <p className="text-sm text-slate-400 mt-2">
                Configuration for {activeTab.toLowerCase()} settings
                will be available in a future version.
              </p>

              <div className="mt-5 inline-flex items-center px-4 py-2 rounded-lg bg-slate-50 text-slate-500 text-sm">
                Coming Soon
              </div>
            </div>
          </div>
        )}

      </div>
    </Page>
  );
}
