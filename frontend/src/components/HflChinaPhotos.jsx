import React, { useEffect, useRef, useState } from 'react';
import apiClient from '../api/apiClient.js';

export default function HflChinaPhotos({ packageId, hasLegacy }) {
  const [broken, setBroken] = useState({});
  const [photos, setPhotos] = useState([]);
  const [state, setState] = useState('loading');
  const [large, setLarge] = useState(null);
  const dialog = useRef(null);
  const generation = useRef(0);

  const [history, setHistory] = useState([]);
  const [next, setNext] = useState(null);
  async function load(photo = null, cursors = []) {
    const before = cursors[cursors.length - 1];
    const current = ++generation.current;
    if (!photo) {
      setHistory(cursors);
      setBroken({});
      setPhotos([]);
      setState('loading');
    } else {
      setLarge('loading');
      dialog.current?.showModal();
    }
    try {
      const path = '/packages/' + encodeURIComponent(packageId) + '/china-photos';
      const result = await apiClient.get(path + (photo ? '?photo=' + encodeURIComponent(photo) : before ? '?before=' + encodeURIComponent(before) : ''));
      if (current !== generation.current) return;
      const list = result.photos.filter(x => /^https:\/\//.test(x.url));
      if (photo) {
        setLarge(list.find(x => x.id === photo)?.url || 'error');
      } else {
        setHistory(cursors);
        setNext(result.next_before || null);
        setPhotos(list);
        setState(list.length || before ? 'ready' : 'hidden');
      }
    } catch (error) {
      if (current !== generation.current) return;
      if (photo) setLarge('error');
      else setState([403, 404].includes(error.status) ? 'hidden' : 'error');
    }
  }
  useEffect(() => {
    if (packageId) load();
    return () => { generation.current++; };
  }, [packageId]);

  if (state === 'loading' && packageId) return <p className="p-4 text-sm text-slate-500" role="status">Loading photos…</p>;
  if (!packageId || state === 'hidden') return hasLegacy ? null : <p className="p-4 text-sm text-slate-500">No photos available.</p>;
  return (
    <section className="border-t border-slate-100 p-4" aria-label="China warehouse photos">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-800">China warehouse photos</h3>
        <button type="button" onClick={() => load(null, history)} className="text-xs font-medium text-blue-700">Refresh</button>
      </div>
      {state === 'error' && <p role="status" className="mt-2 text-xs">Photos unavailable. Refresh to try again.</p>}
      <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
        {photos.map((photo, index) => broken[photo.id] ? (
          <button type="button" key={photo.id} onClick={() => load(null, history)}
            className="aspect-square rounded-lg bg-slate-100 text-xs text-blue-700">
            Photo {index + 1} unavailable · Retry
          </button>
        ) : (
          <button type="button" key={photo.id} onClick={() => load(photo.id)}
            className="overflow-hidden rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-600">
            <img loading="lazy" decoding="async" referrerPolicy="no-referrer" src={photo.url}
              alt={'Warehouse photo ' + (index + 1)} className="aspect-square w-full object-cover"
              onError={() => setBroken(prev => ({...prev, [photo.id]: true}))} />
          </button>
        ))}
      </div>
      {(history.length > 0 || next) && state === 'ready' && (
        <nav aria-label="Warehouse photo pages" className="mt-3 flex justify-between text-sm text-blue-700">
          <button type="button" disabled={!history.length} className="disabled:opacity-40"
            onClick={() => load(null, history.slice(0, -1))}>Previous</button>
          <span aria-live="polite">Page {history.length + 1}</span>
          <button type="button" disabled={!next} className="disabled:opacity-40"
            onClick={() => load(null, [...history, next])}>Next</button>
        </nav>
      )}
      <dialog ref={dialog} aria-label="Warehouse photo" className="m-auto max-w-[94vw] rounded-xl p-3 backdrop:bg-slate-900/70"
        onClose={() => { generation.current++; setLarge(null); }}>
        <div className="mb-2 flex justify-end">
          <button type="button" className="rounded-lg bg-slate-100 px-4 py-2 text-sm" onClick={() => dialog.current.close()}>Close</button>
        </div>
        {large === 'loading' ? <p role="status">Loading photo…</p> : large === 'error'
          ? <p role="alert">Photo unavailable. Close and reopen to retry.</p>
          : large && <img src={large} referrerPolicy="no-referrer" alt="Warehouse photo enlarged"
              onError={() => setLarge('error')} className="max-h-[76vh] max-w-full object-contain" />}
      </dialog>
    </section>
  );
}
