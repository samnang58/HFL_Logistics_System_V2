import React, {useEffect, useRef, useState} from 'react';
import {chinaSyncApi} from '../services/chinaSyncApi.js';
import {
  createChinaSyncSession,
  emptyChinaSyncState,
  canSubmitChinaSync,
} from '../services/chinaSyncSession.mjs';

export function useChinaSyncMonitor(submit = chinaSyncApi.run) {
  const sessionRef = useRef(null);
  const [state, setState] = useState(emptyChinaSyncState);

  useEffect(() => {
    const session = createChinaSyncSession({
      submit,
      getRun: chinaSyncApi.runStatus,
      onChange: setState,
    });

    sessionRef.current = session;
    setState(session.snapshot());

    return () => {
      session.dispose();

      if (sessionRef.current === session) {
        sessionRef.current = null;
      }
    };
  }, [submit]);

  return {
    ...state,
    canSubmit: canSubmitChinaSync(state),
    start: filters => sessionRef.current?.start(filters),
    resume: id => sessionRef.current?.resume(id),
    stop: () => sessionRef.current?.stop(),
    clear: () => sessionRef.current?.clear(),
  };
}

const STAGE_LABELS = {
  queued: 'Queued — waiting for worker',
  starting: 'Worker starting',
  fetching: 'Fetching China API data',
  importing: 'Importing retrieved data',
  completed: 'Synchronization completed',
  partial: 'Synchronization partially completed',
  failed: 'Synchronization failed',
};

const FAILURE_LABELS = {
  dispatch_failed: 'Job could not be dispatched.',
  integration_disabled: 'Integration is disabled.',
  requester_unauthorized: 'Requester is no longer authorized.',
  import_failed: 'Import execution failed.',
  invalid_result: 'Import result was invalid.',
  worker_failed: 'Worker execution failed.',
  timeout: 'Execution timed out.',
  all_rows_failed: 'All received rows failed.',
};

const COUNTERS = [
  ['received', 'Received'],
  ['created', 'Created'],
  ['updated', 'Updated'],
  ['failed', 'Failed'],
  ['duplicates', 'Duplicates'],
  ['containers_created', 'Containers created'],
  ['packages_attached', 'Packages attached'],
];

export default function ChinaSyncMonitor({
  monitor,
  onResume,
  t = value => value,
}) {
  const [manualId, setManualId] = useState('');

  const {
    run, runId, busy, submitting, uncertain, message,
  } = monitor;

  const stage = run?.progress?.stage;
  const result = run?.result;

  const tone = run?.status === 'completed'
    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
    : run?.status === 'partial'
      ? 'border-amber-200 bg-amber-50 text-amber-900'
      : run?.status === 'failed'
        ? 'border-red-200 bg-red-50 text-red-800'
        : 'border-blue-200 bg-blue-50 text-blue-900';

  const resume = id => {
    const value = id.trim();
    if (value) onResume(value);
  };

  const clear = () => {
    if (window.confirm(t(
      'Clear local monitoring only? This does not cancel the background job. Verify the existing run before submitting again.'
    ))) {
      monitor.clear();
      setManualId('');
    }
  };

  return (
    <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 text-sm">
      <h3 className="font-semibold text-slate-900">
        {t('China synchronization status')}
      </h3>

      {(runId || submitting || message || uncertain) && (
        <div className={'space-y-2 rounded-lg border p-3 ' + tone}>
          <div role="status" aria-live="polite">
            {submitting
              ? t('Submitting synchronization...')
              : stage
                ? t(STAGE_LABELS[stage] || 'Checking run status')
                : busy
                  ? t('Checking existing run status')
                  : t('Monitoring not active')}
          </div>

          {runId && (
            <label className="block">
              <span className="text-xs">{t('Run ID')}</span>
              <input
                readOnly
                value={runId}
                onFocus={event => event.target.select()}
                className="mt-1 w-full rounded border bg-white p-2 font-mono text-xs text-slate-800"
              />
            </label>
          )}

          {run?.progress?.fetched_rows != null && (
            <div>
              {t('Fetched rows')}: {run.progress.fetched_rows}
              {' · '}
              {t('Fetched pages')}: {run.progress.fetched_pages}
            </div>
          )}

          {stage === 'importing' && (
            <p>{t('Fetched rows are not yet committed results.')}</p>
          )}

          {result && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {COUNTERS
                .filter(([key]) => result[key] != null)
                .map(([key, label]) => (
                  <div key={key} className="rounded bg-white/70 p-2">
                    <div className="text-xs">{t(label)}</div>
                    <strong className="text-lg">{result[key]}</strong>
                  </div>
                ))}
            </div>
          )}

          {run?.failure_code && (
            <p>{t(FAILURE_LABELS[run.failure_code] || 'Run failed.')}</p>
          )}

          {message && (
            <p role="alert" className="font-medium">
              {t(message)}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            {busy && runId && !submitting && (
              <button type="button" onClick={monitor.stop}
                className="rounded border bg-white px-3 py-2">
                {t('Stop monitoring')}
              </button>
            )}

            {!busy && runId && (
              <button type="button" onClick={() => resume(runId)}
                className="rounded border bg-white px-3 py-2">
                {t('Resume monitoring')}
              </button>
            )}

            {!busy && (runId || uncertain) && (
              <button type="button" onClick={clear}
                className="rounded border bg-white px-3 py-2">
                {t('Clear local monitoring')}
              </button>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-end gap-2">
        <label className="min-w-0 flex-1">
          <span className="text-xs text-slate-600">
            {t('Monitor an existing run UUID')}
          </span>
          <input
            value={manualId}
            onChange={event => setManualId(event.target.value)}
            disabled={busy}
            maxLength={36}
            placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
            className="mt-1 w-full rounded-lg border p-2 font-mono text-xs"
          />
        </label>

        <button type="button"
          disabled={busy || !manualId.trim()}
          onClick={() => resume(manualId)}
          className="rounded-lg border px-3 py-2 font-medium disabled:opacity-50">
          {t('Check run')}
        </button>
      </div>

      <p className="text-xs text-slate-500">
        {t('Save the Run ID before leaving this page. Stopping monitoring does not cancel the background job.')}
      </p>
    </section>
  );
}
