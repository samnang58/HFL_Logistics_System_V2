export const YC_EVENT_LABELS = Object.freeze({
  WarehouseReceived:'Warehouse receipts',
  PackageMeasured:'Measurements',
  PackagePhotoChanged:'Photo change notices',
  WaybillParcelsLinked:'Waybill parcels',
  WaybillContainerLinked:'Container links',
  LogisticsStatusChanged:'Logistics updates',
  other:'Other events',
});
export const YC_JOB_LABELS = Object.freeze({
  pending_review:'Awaiting review',pending:'Queued',processing:'Processing',
  retry:'Retry waiting',ready:'Fixture ready',failed:'Failed',other:'Unknown state',
});
export const YC_ERROR_LABELS = Object.freeze({
  event_invalid:'Invalid event',query_failed:'Query failed',download_failed:'Download failed',
  image_invalid:'Invalid image',limit_exceeded:'Limit exceeded',storage_failed:'Storage failed',
  attempts_exhausted:'Attempts exhausted',other:'Unknown error',
});

const exact = (obj,keys) => obj!==null && typeof obj==='object' && !Array.isArray(obj)
  && Object.keys(obj).length===keys.length && keys.every(k=>Object.hasOwn(obj,k));
const count = n => Number.isSafeInteger(n) && n>=0;
const sum = values => values.reduce((a,b)=>a+b,0);
const requireValid = ok => { if (!ok) throw new Error('Invalid YangCheng summary'); };

// Reject surprising data instead of displaying untrusted strings or a misleading total.
export function parseYangChengMonitor(value) {
  requireValid(exact(value,['mode','as_of','events','jobs']) && value.mode==='draft_review'
    && typeof value.as_of==='string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|\+00:00)$/.test(value.as_of)
    && Number.isFinite(Date.parse(value.as_of)));
  const e=value.events,j=value.jobs;
  requireValid(exact(e,['total','awaiting_review','types']) && count(e.total)
    && count(e.awaiting_review) && e.awaiting_review<=e.total
    && exact(e.types,Object.keys(YC_EVENT_LABELS)) && Object.values(e.types).every(count)
    && sum(Object.values(e.types))===e.total);
  requireValid(exact(j,['total','states','missing','stale_claims','retry_due','recent'])
    && [j.total,j.missing,j.stale_claims,j.retry_due].every(count)
    && exact(j.states,Object.keys(YC_JOB_LABELS)) && Object.values(j.states).every(count)
    && sum(Object.values(j.states))===j.total && j.missing<=e.types.PackagePhotoChanged
    && j.stale_claims<=j.states.processing && j.retry_due<=j.states.retry
    && Array.isArray(j.recent) && j.recent.length===Math.min(20,j.total));
  const seen=new Set();
  for (const row of j.recent) {
    requireValid(exact(row,['job_id','state','attempts','error','stale_claim','retry_due'])
      && typeof row.job_id==='string' && /^[1-9]\d{0,19}$/.test(row.job_id) && !seen.has(row.job_id)
      && Object.hasOwn(YC_JOB_LABELS,row.state) && count(row.attempts) && row.attempts<=255
      && (row.error===null || Object.hasOwn(YC_ERROR_LABELS,row.error))
      && typeof row.stale_claim==='boolean' && (!row.stale_claim || row.state==='processing')
      && typeof row.retry_due==='boolean' && (!row.retry_due || row.state==='retry'));
    seen.add(row.job_id);
  }
  return value;
}
