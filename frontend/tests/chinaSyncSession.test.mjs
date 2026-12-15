import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createChinaSyncSession,
  canSubmitChinaSync,
} from '../src/services/chinaSyncSession.mjs';

const ID = '00000000-0000-4000-8000-000000000001';
const OTHER_ID = '00000000-0000-4000-8000-000000000002';

function queued() {
  return {
    id: ID,
    status: 'queued',
    result: null,
    progress: {stage: 'queued'},
  };
}

function completed() {
  return {
    id: ID,
    status: 'completed',
    result: {
      received: 1,
      created: 1,
      updated: 0,
      failed: 0,
    },
    progress: {
      stage: 'completed',
      fetched_rows: 1,
      fetched_pages: 1,
    },
  };
}

function deferred() {
  let resolve;
  const promise = new Promise(r => { resolve = r; });
  return {promise, resolve};
}

test('acceptance remains queued until terminal GET response', async () => {
  const response = deferred();
  const updates = [];
  let posts = 0;
  let gets = 0;

  const session = createChinaSyncSession({
    submit: async () => {
      posts++;
      return queued();
    },
    getRun: async id => {
      assert.equal(id, ID);
      gets++;
      return response.promise;
    },
    onChange: state => updates.push(state),
  });

  const work = session.start({});
  await Promise.resolve();

  assert.equal(session.snapshot().run.status, 'queued');
  assert.equal(session.snapshot().run.result, null);
  assert.equal(canSubmitChinaSync(session.snapshot()), false);

  response.resolve(completed());

  const final = await work;

  assert.equal(posts, 1);
  assert.equal(gets, 1);
  assert.equal(final.status, 'completed');
  assert.equal(session.snapshot().busy, false);
  assert.equal(canSubmitChinaSync(session.snapshot()), true);
  assert.ok(updates.some(state => state.submitting));
});

test('rapid repeated submission creates only one POST', async () => {
  const receipt = deferred();
  let posts = 0;

  const session = createChinaSyncSession({
    submit: async () => {
      posts++;
      return receipt.promise;
    },
    getRun: async () => completed(),
  });

  const first = session.start({});

  assert.equal(await session.start({}), null);
  assert.equal(await session.resume(ID), null);
  assert.equal(posts, 1);

  receipt.resolve(queued());

  assert.equal((await first).status, 'completed');
});

test('manual resume performs GET only', async () => {
  let gets = 0;

  const session = createChinaSyncSession({
    submit: async () => {
      assert.fail('Resume must not submit a job.');
    },
    getRun: async id => {
      assert.equal(id, ID);
      gets++;
      return completed();
    },
  });

  const result = await session.resume(ID);

  assert.equal(result.status, 'completed');
  assert.equal(gets, 1);
});

test('monitoring failure preserves ID and blocks submission', async () => {
  let posts = 0;
  let available = false;

  const session = createChinaSyncSession({
    submit: async () => {
      posts++;
      return queued();
    },
    getRun: async () => {
      if (!available) {
        throw Object.assign(
          new Error('synthetic-private-error'),
          {status: 429}
        );
      }

      return completed();
    },
  });

  assert.equal(await session.start({}), null);
  assert.equal(session.snapshot().runId, ID);
  assert.equal(session.snapshot().run.status, 'queued');
  assert.equal(canSubmitChinaSync(session.snapshot()), false);
  assert.equal(session.snapshot().message.includes('synthetic-private'), false);

  assert.equal(await session.start({}), null);
  assert.equal(await session.resume(OTHER_ID), null);
  assert.equal(posts, 1);

  available = true;

  assert.equal((await session.resume(ID)).status, 'completed');
  assert.equal(posts, 1);
});

test('unknown POST outcome requires explicit local acknowledgement', async () => {
  let posts = 0;

  const session = createChinaSyncSession({
    submit: async () => {
      posts++;
      throw new Error('synthetic-private-transport-error');
    },
    getRun: async () => {
      assert.fail('No confirmed run ID.');
    },
  });

  assert.equal(await session.start({}), null);
  assert.equal(session.snapshot().uncertain, true);
  assert.equal(canSubmitChinaSync(session.snapshot()), false);
  assert.equal(session.snapshot().message.includes('synthetic-private'), false);

  assert.equal(await session.start({}), null);
  assert.equal(posts, 1);

  assert.equal(session.clear(), true);
  assert.equal(canSubmitChinaSync(session.snapshot()), true);
});

test('HTTP 409 does not report completion or retry automatically', async () => {
  let posts = 0;

  const session = createChinaSyncSession({
    submit: async () => {
      posts++;
      throw Object.assign(new Error('Conflict'), {status: 409});
    },
    getRun: async () => {
      assert.fail('No accepted run.');
    },
  });

  assert.equal(await session.start({}), null);
  assert.equal(session.snapshot().run, null);
  assert.equal(session.snapshot().uncertain, false);
  assert.match(session.snapshot().message, /Another synchronization/);
  assert.equal(posts, 1);
});

test('stop suppresses late GET without cancelling server job', async () => {
  const response = deferred();

  const session = createChinaSyncSession({
    submit: async () => queued(),
    getRun: async () => response.promise,
  });

  const work = session.start({});
  await Promise.resolve();

  session.stop();
  response.resolve(completed());

  assert.equal(await work, null);
  assert.equal(session.snapshot().runId, ID);
  assert.equal(session.snapshot().run.status, 'queued');
  assert.match(session.snapshot().message, /not cancelled/);
  assert.equal(canSubmitChinaSync(session.snapshot()), false);
});

test('unmount during POST prevents polling and further updates', async () => {
  const receipt = deferred();
  const updates = [];
  let gets = 0;

  const session = createChinaSyncSession({
    submit: async () => receipt.promise,
    getRun: async () => {
      gets++;
      return completed();
    },
    onChange: state => updates.push(state),
  });

  const work = session.start({});

  session.dispose();

  const countBefore = updates.length;

  receipt.resolve(queued());

  assert.equal(await work, null);
  assert.equal(gets, 0);
  assert.equal(updates.length, countBefore);
});
