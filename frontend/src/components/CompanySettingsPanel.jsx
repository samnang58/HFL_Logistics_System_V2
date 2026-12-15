import React, { useEffect, useRef, useState } from 'react';
import { Building2, Save, RefreshCw } from 'lucide-react';
import apiClient from '../api/apiClient.js';

const fields = [
  ['company_name', 'Company Name', 'text', 255],
  ['phone', 'Phone', 'tel', 50], ['email', 'Email', 'email', 255],
  ['website', 'Website', 'url', 255], ['tax_id', 'Tax ID', 'text', 100],
  ['address', 'Company Address', 'textarea', 2000],
];
function parseProfile(response) {
  const data = response?.data;
  if (response?.success !== true || !data || !Number.isSafeInteger(data.revision) || data.revision < 1 ||
      data.company_code !== 'HFL' || typeof data.company_name !== 'string' || !data.company_name.trim() ||
      fields.some(([key]) => data[key] !== null && typeof data[key] !== 'string')) {
    throw new Error('Invalid company settings response.');
  }
  return data;
}
export default function CompanySettingsPanel({ tab, canManage, onCompany }) {
  const [profile, setProfile] = useState(null);
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [reloadRequired, setReloadRequired] = useState(false);
  const lock = useRef(false);
  const generation = useRef(0);
  const load = async () => {
    if (lock.current) return;
    lock.current = true;
    const id = ++generation.current;
    setBusy(true); setError(''); setSaved(false); setProfile(null); setDraft(null);
    try {
      const data = parseProfile(await apiClient.get('/settings/company-profile'));
      if (id !== generation.current) return;
      setProfile(data); setDraft(data); setReloadRequired(false);
    } catch { if (id === generation.current) setError('Unable to load company settings. Check permissions and database migration.'); }
    finally { if (id === generation.current) { lock.current = false; setBusy(false); } }
  };
  useEffect(() => {
    if (canManage) load();
    return () => { generation.current++; lock.current = false; };
  }, [canManage]);
  const save = async (event) => {
    event.preventDefault();
    if (!canManage || !draft || !profile || reloadRequired || lock.current) return;
    lock.current = true;
    const id = ++generation.current;
    setBusy(true); setError(''); setSaved(false);
    try {
      const payload = Object.fromEntries(fields.map(([key]) => [key, draft[key]?.trim() || null]));
      const data = parseProfile(await apiClient.put('/settings/company-profile', {revision: profile.revision, profile: payload}));
      if (id !== generation.current) return;
      setProfile(data); setDraft(data); setSaved(true);
    } catch (e) {
      if (id !== generation.current) return;
      if (e?.status === 422) { setError('Check the company name, email, website and field lengths.'); }
      else {
        setReloadRequired(true);
        setError(e?.status === 409 ? 'Another administrator changed the profile. Reload before saving.' : 'Save could not be confirmed. Reload before trying again.');
      }
    } finally { if (id === generation.current) { lock.current = false; setBusy(false); } }
  };
  if (!canManage) return <div className="p-5 text-sm text-slate-600">Company settings require Super Admin access.</div>;
  const dirty = Boolean(profile && draft && fields.some(([key]) => (profile[key] ?? '') !== (draft[key] ?? '')));
  return <section className="p-4 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-lg font-bold flex items-center gap-2"><Building2 size={20}/> {tab === 'General' ? 'General Information' : 'Company Profile'}</h2><p className="text-sm text-slate-500">Database-backed company profile · Super Admin</p></div>
      <button type="button" disabled={busy} onClick={() => { if (!dirty || window.confirm('Discard unsaved profile changes and reload?')) load(); }} className="border rounded-lg px-3 py-2 text-sm inline-flex gap-2 items-center disabled:opacity-50"><RefreshCw size={15}/> Reload</button>
    </div>
    {busy && <p role="status" className="text-sm text-slate-500">Working…</p>}
    {error && <p role="alert" className="rounded-lg bg-red-50 text-red-700 p-3 text-sm">{error}</p>}
    {saved && <p role="status" className="rounded-lg bg-emerald-50 text-emerald-700 p-3 text-sm">Company profile saved.</p>}
    {profile && tab === 'General' && <div className="border rounded-xl p-4 space-y-3">
      <div className="grid sm:grid-cols-2 gap-4">{fields.map(([key,label]) => <div key={key}><p className="text-xs text-slate-500">{label}</p><p className="text-sm font-medium break-words whitespace-pre-wrap">{profile[key] || 'Not configured'}</p></div>)}<div><p className="text-xs text-slate-500">Company Code</p><p className="font-medium">HFL</p></div></div>
      <button type="button" onClick={onCompany} className="bg-blue-600 text-white rounded-lg px-4 py-2 text-sm">Edit Company Profile</button>
    </div>}
    {profile && draft && tab === 'Company' && <form onSubmit={save} className="border rounded-xl p-4 space-y-4">
      <fieldset disabled={busy || reloadRequired} className="grid sm:grid-cols-2 gap-4 disabled:opacity-70">
        {fields.map(([key,label,type,maxLength]) => <label key={key} className={type==='textarea'?'sm:col-span-2 text-sm font-medium':'text-sm font-medium'}>{label}{key==='company_name'?' *':''}
          {type==='textarea' ? <textarea rows={3} maxLength={maxLength} value={draft[key] ?? ''} onChange={e=>{setDraft(d=>({...d,[key]:e.target.value}));setSaved(false);}} className="mt-1 w-full border rounded-lg p-2"/> : <input type={type} required={key==='company_name'} maxLength={maxLength} value={draft[key] ?? ''} onChange={e=>{setDraft(d=>({...d,[key]:e.target.value}));setSaved(false);}} className="mt-1 w-full border rounded-lg p-2"/>}
        </label>)}
        <label className="text-sm font-medium">Company Code<input readOnly value="HFL" className="mt-1 w-full border rounded-lg p-2 bg-slate-50"/></label>
      </fieldset>
      <button type="submit" disabled={busy || !dirty || reloadRequired} className="bg-blue-600 text-white rounded-lg px-4 py-2 text-sm inline-flex items-center gap-2 disabled:opacity-50"><Save size={16}/> Save Changes</button>
    </form>}
    <div className="rounded-xl border p-4 text-sm text-slate-600 space-y-2">
      <h3 className="font-semibold text-slate-900">Operational settings — unchanged</h3>
      <p>Currency, time zone, language, date formats, notification rules and maintenance are not editable in this version. Existing runtime configuration remains in effect.</p>
      <p>Company profile is stored here. Logo upload and use in invoice, quotation and receipt templates require a separate integration step.</p>
    </div>
  </section>;
}
