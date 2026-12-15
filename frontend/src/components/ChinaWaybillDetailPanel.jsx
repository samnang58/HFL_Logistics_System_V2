import React, { useRef, useState } from 'react';
import apiClient from '../api/apiClient.js';
import { validWaybill, validateWaybillDetail } from '../services/chinaWaybillDetail.mjs';

// Only mounted by the authenticated Super Admin page. Server authorization
// and the explicit provider-approved allowlist are independently enforced.
export default function ChinaWaybillDetailPanel() {
  const [input, setInput] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  async function lookup(event) {
    event.preventDefault();
    if (inFlight.current) return;
    const number = input.trim();
    setResult(null);
    setError('');
    if (!validWaybill(number)) {
      setError('Enter a valid waybill number (1–64 letters, digits or hyphens).');
      return;
    }
    inFlight.current = true;
    setBusy(true);
    try {
      const response = await apiClient.get('/china-waybill-detail', { waybillNumber: number });
      setResult(validateWaybillDetail(response, number));
    } catch (e) {
      const message = ({
        401: 'Please sign in again.',
        403: 'This lookup is not authorized.',
        422: 'Enter a valid waybill number.',
        429: 'Too many requests. Try again later.',
        503: 'The local waybill detail pilot is disabled.',
      })[e?.status];
      setError(message || 'Waybill lookup failed. No result was applied.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  return <section className="rounded-2xl border border-slate-200 bg-white p-5" aria-labelledby="waybill-detail-heading">
    <h2 id="waybill-detail-heading" className="font-bold text-slate-950">China Waybill Detail — pilot</h2>
    <p className="mt-1 text-sm text-slate-500">Approved waybills only. Provider counts are informational; this does not confirm warehouse receipt or import packages.</p>
    <form onSubmit={lookup} className="mt-4 flex flex-wrap items-end gap-3">
      <label className="flex flex-col gap-1 text-sm font-medium">Waybill number
        <input className="rounded-xl border px-3 py-2.5 text-sm" required maxLength={64} autoComplete="off" value={input} disabled={busy}
          onChange={e => { setInput(e.target.value); setResult(null); setError(''); }} />
      </label>
      <button type="submit" disabled={busy} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? 'Looking up…' : 'Look up waybill'}</button>
    </form>
    {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
    <div aria-live="polite" aria-busy={busy}>
      {result && <div className="mt-4">
        <p className="text-sm font-semibold">Waybill: {result.waybillNumber}</p>
        <dl className="mt-3 grid gap-3 sm:grid-cols-3">
          {[["Parcel count", result.parcelCount], ["Provider received count", result.receivedCount], ["Remaining count", result.remainingCount]].map(([label, value]) =>
            <div key={label} className="rounded-xl border p-3"><dt className="text-sm text-slate-500">{label}</dt><dd className="text-2xl font-bold">{value}</dd></div>)}
        </dl>
      </div>}
    </div>
  </section>;
}
