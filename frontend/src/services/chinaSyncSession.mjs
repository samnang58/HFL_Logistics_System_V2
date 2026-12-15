import {
  ChinaSyncPollingError,
  readChinaSyncReceipt,
  pollChinaSyncRun,
  isTerminalChinaSyncStatus,
} from './chinaSyncPolling.mjs';

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function emptyChinaSyncState() {
  return {
    busy: false,
    submitting: false,
    runId: null,
    run: null,
    uncertain: false,
    message: '',
  };
}

export function hasPendingChinaSync(state) {
  return Boolean(
    state.runId &&
    !isTerminalChinaSyncStatus(state.run?.status)
  );
}

export function canSubmitChinaSync(state) {
  return !state.busy &&
    !state.uncertain &&
    !hasPendingChinaSync(state);
}

function submissionMessage(error) {
  switch (error?.status) {
    case 401:
    case 403:
      return 'You are not authorized to submit this synchronization.';
    case 409:
      return 'Another synchronization is active. Monitor its run ID if available.';
    case 422:
      return 'Invalid synchronization filters.';
    case 429:
      return 'Submission limit reached. Try again later.';
    case 503:
      return 'Synchronization is unavailable. Verify admission and run status before submitting again.';
    default:
      return 'Submission could not be confirmed. Check whether a run was created before submitting again.';
  }
}

export function createChinaSyncSession({
  submit,
  getRun,
  onChange = () => {},
  poll = pollChinaSyncRun,
}) {
  let state = emptyChinaSyncState();
  let active = null;
  let disposed = false;

  function publish(patch) {
    if (disposed) return;
    state = {...state, ...patch};
    onChange({...state});
  }

  async function execute(mode, input) {
    if (disposed || active) return null;

    if (mode === 'submit' && !canSubmitChinaSync(state)) {
      return null;
    }

    if (mode === 'resume') {
      if (typeof input !== 'string' || !UUID.test(input)) {
        publish({message: 'Enter a valid synchronization run UUID.'});
        return null;
      }

      if (hasPendingChinaSync(state) && state.runId !== input) {
        publish({
          message: 'Resume the existing run or explicitly clear its monitoring record first.',
        });
        return null;
      }
    }

    const controller = new AbortController();
    active = controller;

    publish({
      busy: true,
      submitting: mode === 'submit',
      uncertain: false,
      runId: mode === 'resume' ? input : null,
      run: null,
      message: '',
    });

    let id = mode === 'resume' ? input : null;

    try {
      if (mode === 'submit') {
        const raw = await submit(input);

        if (disposed || controller.signal.aborted) {
          return null;
        }

        const receipt = readChinaSyncReceipt(raw);
        id = receipt.id;

        publish({
          submitting: false,
          runId: id,
          run: receipt,
        });
      }

      const final = await poll(id, {
        getRun,
        signal: controller.signal,
        onUpdate: run => {
          if (!controller.signal.aborted) {
            publish({run});
          }
        },
      });

      if (disposed || controller.signal.aborted) {
        return null;
      }

      publish({run: final, message: ''});

      return final;
    } catch (error) {
      if (disposed) return null;

      if (id === null) {
        const rejected = [401, 403, 409, 422, 429]
          .includes(error?.status);

        publish({
          uncertain: !rejected,
          message: submissionMessage(error),
        });
      } else {
        publish({
          message: controller.signal.aborted
            ? 'Monitoring stopped. The background job was not cancelled.'
            : error instanceof ChinaSyncPollingError
              ? error.message
              : 'Monitoring is unavailable. Check the existing run before submitting again.',
        });
      }

      return null;
    } finally {
      if (active === controller) active = null;

      publish({
        busy: false,
        submitting: false,
      });
    }
  }

  return {
    snapshot: () => ({...state}),

    start: (filters = {}) => execute('submit', filters),

    resume: id => execute('resume', id),

    stop() {
      if (active && state.runId && !state.submitting) {
        active.abort();
      }
    },

    clear() {
      if (disposed || active) return false;
      publish(emptyChinaSyncState());
      return true;
    },

    dispose() {
      disposed = true;
      active?.abort();
    },
  };
}
