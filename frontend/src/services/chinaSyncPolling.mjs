const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const TERMINAL = new Set([
  'completed', 'partial', 'failed',
]);

const STATUSES = new Set([
  'queued', 'running', ...TERMINAL,
]);

const RESULT_FIELDS = [
  'received',
  'created',
  'updated',
  'failed',
  'duplicates',
  'containers_created',
  'packages_attached',
  'pages',
  'reported_count',
];

const FAILURE_CODES = new Set([
  'dispatch_failed',
  'integration_disabled',
  'requester_unauthorized',
  'import_failed',
  'invalid_result',
  'worker_failed',
  'timeout',
  'all_rows_failed',
]);

const MESSAGES = {
  invalid_response:
    'Invalid synchronization status response. Check the run before submitting again.',
  monitoring_timeout:
    'Monitoring stopped. The background run may still be active.',
  monitoring_cancelled:
    'Monitoring cancelled. The background run was not cancelled.',
  rate_limited:
    'Status request limit reached. Resume monitoring later.',
  unauthorized:
    'You are not authorized to view this synchronization run.',
  not_found:
    'Synchronization run is unavailable.',
  status_unavailable:
    'Synchronization status is unavailable. The background run may still be active.',
};

export const CHINA_SYNC_POLL_INTERVAL_MS = 5000;
export const CHINA_SYNC_MONITOR_TIMEOUT_MS = 20 * 60 * 1000;

export class ChinaSyncPollingError extends Error {
  constructor(code, runId = null) {
    super(MESSAGES[code] || MESSAGES.status_unavailable);
    this.name = 'ChinaSyncPollingError';
    this.code = code;
    this.runId = runId;
  }
}

function isCount(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function invalid(runId = null) {
  throw new ChinaSyncPollingError(
    'invalid_response', runId
  );
}

function validateId(id) {
  if (typeof id !== 'string' || !UUID.test(id)) {
    invalid();
  }

  return id;
}

export function isTerminalChinaSyncStatus(status) {
  return TERMINAL.has(status);
}

function normalizeResult(value, status, id) {
  if (value == null) {
    if (status === 'completed' || status === 'partial') {
      invalid(id);
    }

    return null;
  }

  if (
    !TERMINAL.has(status) ||
    typeof value !== 'object' ||
    Array.isArray(value)
  ) {
    invalid(id);
  }

  const result = {};

  for (const field of RESULT_FIELDS) {
    if (value[field] === undefined || value[field] === null) {
      continue;
    }

    if (!isCount(value[field])) {
      invalid(id);
    }

    result[field] = value[field];
  }

  for (const field of [
    'received', 'created', 'updated', 'failed',
  ]) {
    if (!isCount(result[field])) {
      invalid(id);
    }
  }

  const successful = result.created + result.updated;

  if (successful + result.failed !== result.received) {
    invalid(id);
  }

  if (
    (status === 'completed' && result.failed !== 0) ||
    (status === 'partial' &&
      (result.failed === 0 || successful === 0)) ||
    (status === 'failed' &&
      (successful !== 0 || result.failed === 0))
  ) {
    invalid(id);
  }

  return result;
}

export function normalizeChinaSyncRun(raw, expectedId = null) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    invalid(expectedId);
  }

  const id = validateId(raw.id);

  if (
    (expectedId !== null && id !== expectedId) ||
    !STATUSES.has(raw.status)
  ) {
    invalid(expectedId || id);
  }

  const status = raw.status;
  const result = normalizeResult(raw.result, status, id);

  const stage = raw.progress?.stage ??
    (status === 'running' ? 'starting' : status);

  const allowedStages = status === 'running'
    ? ['starting', 'fetching', 'importing']
    : [status];

  if (!allowedStages.includes(stage)) {
    invalid(id);
  }

  const fetchedRows = raw.progress?.fetched_rows ?? null;
  const fetchedPages = raw.progress?.fetched_pages ?? null;

  if (
    (fetchedRows !== null &&
      (!isCount(fetchedRows) || fetchedRows > 2000)) ||
    (fetchedPages !== null &&
      (!isCount(fetchedPages) ||
        fetchedPages < 1 ||
        fetchedPages > 20))
  ) {
    invalid(id);
  }

  if (
    (fetchedRows === null) !== (fetchedPages === null) ||
    (fetchedRows !== null && fetchedRows > fetchedPages * 100)
  ) {
    invalid(id);
  }

  if (
    stage === 'importing' &&
    (fetchedRows === null || fetchedPages === null)
  ) {
    invalid(id);
  }

  if (
    !TERMINAL.has(status) &&
    stage !== 'importing' &&
    fetchedRows !== null
  ) {
    invalid(id);
  }

  // Return only approved public fields.
  return {
    id,
    status,
    result,
    failure_code: FAILURE_CODES.has(raw.failure_code)
      ? raw.failure_code
      : null,
    progress: {
      stage,
      fetched_rows: fetchedRows,
      fetched_pages: fetchedPages,
    },
  };
}

export function readChinaSyncReceipt(raw) {
  const run = normalizeChinaSyncRun(raw);

  if (run.status !== 'queued') {
    invalid(run.id);
  }

  return run;
}

function checkCancelled(signal, id) {
  if (signal?.aborted) {
    throw new ChinaSyncPollingError(
      'monitoring_cancelled', id
    );
  }
}

function waitForNextPoll(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new Error('Monitoring cancelled.'));
      return;
    }

    const onAbort = () => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
      reject(new Error('Monitoring cancelled.'));
    };

    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    signal?.addEventListener('abort', onAbort, {
      once: true,
    });
  });
}

function statusError(error, id) {
  switch (error?.status) {
    case 401:
    case 403:
      return new ChinaSyncPollingError('unauthorized', id);
    case 404:
      return new ChinaSyncPollingError('not_found', id);
    case 429:
      return new ChinaSyncPollingError('rate_limited', id);
    default:
      return new ChinaSyncPollingError('status_unavailable', id);
  }
}

/**
 * Monitor an existing accepted run.
 *
 * Never submit, retry, cancel or release a background job.
 * getRun must perform only a bounded GET request.
 *
 * Cancellation stops future polling and UI updates.
 * An in-flight GET may finish under its request timeout.
 */
export async function pollChinaSyncRun(
  runId,
  {
    getRun,
    onUpdate = () => {},
    signal,
    intervalMs = CHINA_SYNC_POLL_INTERVAL_MS,
    timeoutMs = CHINA_SYNC_MONITOR_TIMEOUT_MS,
    now = () => performance.now(),
    sleep = waitForNextPoll,
  } = {}
) {
  const id = validateId(runId);

  if (
    typeof getRun !== 'function' ||
    !Number.isSafeInteger(intervalMs) ||
    intervalMs < 1 ||
    !Number.isSafeInteger(timeoutMs) ||
    timeoutMs < 1
  ) {
    throw new TypeError(
      'Invalid synchronization monitoring configuration.'
    );
  }

  const started = now();
  let previouslyRunning = false;

  function checkDeadline() {
    if (now() - started >= timeoutMs) {
      throw new ChinaSyncPollingError(
        'monitoring_timeout', id
      );
    }
  }

  while (true) {
    checkCancelled(signal, id);
    checkDeadline();

    let raw;

    try {
      raw = await getRun(id);
    } catch (error) {
      checkCancelled(signal, id);
      throw statusError(error, id);
    }

    checkCancelled(signal, id);
    checkDeadline();

    const run = normalizeChinaSyncRun(raw, id);

    if (previouslyRunning && run.status === 'queued') {
      invalid(id);
    }

    if (run.status === 'running') {
      previouslyRunning = true;
    }

    onUpdate(run);

    checkCancelled(signal, id);

    if (isTerminalChinaSyncStatus(run.status)) {
      return run;
    }

    const remaining = timeoutMs - (now() - started);

    if (remaining <= 0) {
      checkDeadline();
    }

    try {
      await sleep(
        Math.min(intervalMs, remaining),
        signal
      );
    } catch (error) {
      checkCancelled(signal, id);

      throw new ChinaSyncPollingError(
        'status_unavailable', id
      );
    }
  }
}
