import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CHINA_SYNC_POLL_INTERVAL_MS,
  CHINA_SYNC_MONITOR_TIMEOUT_MS,
  ChinaSyncPollingError,
  isTerminalChinaSyncStatus,
  normalizeChinaSyncRun,
  readChinaSyncReceipt,
  pollChinaSyncRun,
} from '../src/services/chinaSyncPolling.mjs';

const ID = '00000000-0000-4000-8000-000000000001';
const OTHER_ID = '00000000-0000-4000-8000-000000000002';

function queued() {
  return {
    id: ID,
    status: 'queued',
    result: null,
    progress: {
      stage: 'queued',
      fetched_rows: null,
      fetched_pages: null,
    },
  };
}

function running(stage = 'fetching') {
  return {
    ...queued(),
    status: 'running',
    progress: {
      stage,
      fetched_rows: stage === 'importing' ? 3 : null,
      fetched_pages: stage === 'importing' ? 1 : null,
    },
  };
}

function completed() {
  return {
    ...queued(),
    status: 'completed',
    progress: {
      stage: 'completed',
      fetched_rows: 3,
      fetched_pages: 1,
    },
    result: {
      received: 3,
      created: 2,
      updated: 1,
      failed: 0,
    },
  };
}

function fakeClock() {
  let elapsed = 0;
  const delays = [];

  return {
    delays,
    now: () => elapsed,
    sleep: async ms => {
      delays.push(ms);
      elapsed += ms;
    },
  };
}

function hasErrorCode(code, runId = ID) {
  return error =>
    error instanceof ChinaSyncPollingError &&
    error.code === code &&
    error.runId === runId;
}

test('default polling budget matches the approved UI policy', () => {
  assert.equal(CHINA_SYNC_POLL_INTERVAL_MS, 5000);
  assert.equal(CHINA_SYNC_MONITOR_TIMEOUT_MS, 1200000);
});

test('receipt must be queued and contain a valid UUID', () => {
  const run = readChinaSyncReceipt(queued());

  assert.equal(run.id, ID);
  assert.equal(run.status, 'queued');
  assert.equal(run.result, null);

  assert.throws(() => readChinaSyncReceipt(completed()));
  assert.throws(() => readChinaSyncReceipt({
    created: 3,
    updated: 0,
  }));
  assert.throws(() => readChinaSyncReceipt({
    ...queued(),
    id: 'invalid-id',
  }));
});

test('polling waits for final completion and never overlaps requests', async () => {
  const clock = fakeClock();
  const updates = [];
  const responses = [
    queued(),
    running(),
    running('importing'),
    completed(),
  ];

  let calls = 0;
  let inFlight = 0;

  const final = await pollChinaSyncRun(ID, {
    ...clock,
    getRun: async id => {
      assert.equal(id, ID);
      inFlight++;
      assert.equal(inFlight, 1);

      await Promise.resolve();

      const value = responses[calls++];
      inFlight--;

      return value;
    },
    onUpdate: run => updates.push(run),
  });

  assert.equal(calls, 4);
  assert.deepEqual(clock.delays, [5000, 5000, 5000]);

  assert.deepEqual(
    updates.map(run => run.progress.stage),
    ['queued', 'fetching', 'importing', 'completed']
  );

  assert.equal(updates[2].result, null);
  assert.equal(updates[2].progress.fetched_rows, 3);
  assert.equal(final.status, 'completed');
  assert.equal(final.result.created, 2);
});

test('partial and failed runs are distinct terminal outcomes', async () => {
  const partial = {
    ...completed(),
    status: 'partial',
    progress: { stage: 'partial' },
    result: {
      received: 3,
      created: 1,
      updated: 1,
      failed: 1,
    },
  };

  const failed = {
    ...queued(),
    status: 'failed',
    progress: { stage: 'failed' },
    failure_code: 'import_failed',
  };

  const allFailed = {
    ...failed,
    failure_code: 'all_rows_failed',
    result: {
      received: 2,
      created: 0,
      updated: 0,
      failed: 2,
    },
  };

  for (const raw of [partial, failed, allFailed]) {
    let calls = 0;

    const final = await pollChinaSyncRun(ID, {
      ...fakeClock(),
      getRun: async () => {
        calls++;
        return raw;
      },
    });

    assert.equal(final.status, raw.status);
    assert.equal(calls, 1);
    assert.equal(isTerminalChinaSyncStatus(final.status), true);
    assert.notEqual(final.status, 'completed');
  }

  assert.equal(isTerminalChinaSyncStatus('running'), false);
});

test('malformed or inconsistent results are rejected', () => {
  for (const raw of [
    { ...completed(), result: null },
    {
      ...completed(),
      result: { ...completed().result, failed: 1 },
    },
    {
      ...completed(),
      result: { ...completed().result, created: '2' },
    },
    {
      ...completed(),
      result: { ...completed().result, updated: -1 },
    },
    { ...queued(), result: completed().result },
    { ...queued(), status: 'unknown' },
    {
      ...running('importing'),
      progress: {
        stage: 'importing',
        fetched_rows: 2001,
        fetched_pages: 20,
      },
    },
    {
      ...running('importing'),
      progress: {
        stage: 'importing',
        fetched_rows: 5,
        fetched_pages: null,
      },
    },
  ]) {
    assert.throws(
      () => normalizeChinaSyncRun(raw),
      hasErrorCode('invalid_response')
    );
  }
});

test('private and unknown response fields are not propagated', () => {
  const normalized = normalizeChinaSyncRun({
    ...completed(),
    requested_by: 123,
    filters: 'synthetic-private-filter',
    active_slot: 'waybill',
    failure_code: 'synthetic-private-error',
    result: {
      ...completed().result,
      errors: ['synthetic-sensitive-error'],
      provider_payload: 'synthetic-private-payload',
    },
  });

  const output = JSON.stringify(normalized);

  assert.equal(normalized.failure_code, null);
  assert.equal(normalized.result.created, 2);
  assert.equal(output.includes('synthetic-private'), false);
  assert.equal(output.includes('synthetic-sensitive'), false);
  assert.equal('requested_by' in normalized, false);
  assert.equal('active_slot' in normalized, false);
});

test('wrong run identity and status regression stop monitoring', async () => {
  await assert.rejects(
    pollChinaSyncRun(ID, {
      ...fakeClock(),
      getRun: async () => ({
        ...completed(),
        id: OTHER_ID,
      }),
    }),
    hasErrorCode('invalid_response')
  );

  const responses = [running(), queued()];

  await assert.rejects(
    pollChinaSyncRun(ID, {
      ...fakeClock(),
      getRun: async () => responses.shift(),
    }),
    hasErrorCode('invalid_response')
  );
});

test('polling deadline stops requests without cancelling the run', async () => {
  const clock = fakeClock();
  let calls = 0;

  await assert.rejects(
    pollChinaSyncRun(ID, {
      ...clock,
      intervalMs: 5000,
      timeoutMs: 12000,
      getRun: async () => {
        calls++;
        return queued();
      },
    }),
    hasErrorCode('monitoring_timeout')
  );

  assert.equal(calls, 3);
  assert.deepEqual(clock.delays, [5000, 5000, 2000]);
});

test('cancellation before polling prevents any GET request', async () => {
  const controller = new AbortController();
  controller.abort();

  let calls = 0;

  await assert.rejects(
    pollChinaSyncRun(ID, {
      ...fakeClock(),
      signal: controller.signal,
      getRun: async () => {
        calls++;
        return queued();
      },
    }),
    hasErrorCode('monitoring_cancelled')
  );

  assert.equal(calls, 0);
});

test('cancellation during a request suppresses subsequent UI updates', async () => {
  const controller = new AbortController();

  let updates = 0;
  let calls = 0;

  await assert.rejects(
    pollChinaSyncRun(ID, {
      ...fakeClock(),
      signal: controller.signal,
      getRun: async () => {
        calls++;
        controller.abort();
        return completed();
      },
      onUpdate: () => updates++,
    }),
    hasErrorCode('monitoring_cancelled')
  );

  assert.equal(calls, 1);
  assert.equal(updates, 0);
});

test('HTTP status errors stop polling without automatic retry', async () => {
  for (const [status, code] of [
    [401, 'unauthorized'],
    [403, 'unauthorized'],
    [404, 'not_found'],
    [429, 'rate_limited'],
    [503, 'status_unavailable'],
    [undefined, 'status_unavailable'],
  ]) {
    let calls = 0;

    await assert.rejects(
      pollChinaSyncRun(ID, {
        ...fakeClock(),
        getRun: async () => {
          calls++;

          throw Object.assign(
            new Error('synthetic-private-provider-error'),
            { status }
          );
        },
      }),
      error => {
        assert.equal(hasErrorCode(code)(error), true);
        assert.equal(
          error.message.includes('synthetic-private'),
          false
        );

        return true;
      }
    );

    assert.equal(calls, 1);
  }
});

test('an empty successful import is a valid completed result', () => {
  const run = normalizeChinaSyncRun({
    ...completed(),
    progress: {
      stage: 'completed',
      fetched_rows: 0,
      fetched_pages: 1,
    },
    result: {
      received: 0,
      created: 0,
      updated: 0,
      failed: 0,
    },
  });

  assert.equal(run.status, 'completed');
  assert.equal(run.result.received, 0);
});
