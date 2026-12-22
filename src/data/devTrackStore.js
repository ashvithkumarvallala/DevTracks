import { DEFAULT_DASHBOARD_CONFIG, DEFAULT_NOTIFICATION_PREFS } from '../utils/constants.js';

// One store per signed-in user. Framework-free so it can be tested without React.
//
// confirmed = what the database is known to hold
// visible   = confirmed + every pending (optimistic) change applied in order
//
// A failed write is simply removed from the pending list, which rolls it back without
// disturbing later changes. Reads and writes share one queue, so a reload can never
// overwrite a newer change with older data.
export const EMPTY_DATA = Object.freeze({
  profile: { name: 'Developer', role: 'Developer' },
  preferences: { theme: 'light' },
  categories: [],
  topics: [],
  tasks: [],
  goals: [],
  notifications: [],
  dashboardConfig: DEFAULT_DASHBOARD_CONFIG,
  notificationPrefs: DEFAULT_NOTIFICATION_PREFS,
  migrationRecord: null,
});

const sameJson = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);

// A background refresh returns brand-new objects even when nothing changed. Keeping the
// previous reference for every unchanged part means React does not re-render or recompute
// statistics, and forms that depend on those values (for example unsaved settings) are not reset.
function shareUnchanged(previous, next) {
  if (previous === EMPTY_DATA) return next;
  const merged = {};
  let changed = false;
  Object.keys(next).forEach((key) => {
    if (sameJson(previous[key], next[key])) {
      merged[key] = previous[key];
    } else {
      merged[key] = next[key];
      changed = true;
    }
  });
  return changed || Object.keys(previous).length !== Object.keys(next).length ? merged : previous;
}

function describe(error) {
  if (error?.code === '23505') return 'An item with the same name or ID already exists.';
  if (error?.code === '23514') return 'One of the values is too long or not allowed.';
  if (/fetch|network/i.test(error?.message || '')) return 'Check your internet connection.';
  return error?.message || 'Unexpected error.';
}

export function createDevTrackStore({ userId, repo }) {
  let confirmed = EMPTY_DATA;
  let pending = [];
  let notices = [];
  let status = 'loading';
  let loadError = '';
  let active = false;
  let queue = Promise.resolve();
  let noticeId = 0;
  let snapshot;
  const listeners = new Set();

  function emit() {
    const data = pending.reduce((state, op) => op.apply(state), confirmed);
    snapshot = { userId, status, loadError, data, saving: pending.length, notices };
    listeners.forEach((listener) => listener());
  }
  emit();

  const enqueue = (task) => {
    const result = queue.then(() => (active ? task() : undefined));
    queue = result.catch(() => {});
    return result;
  };

  const notify = (type, message) => {
    notices = [...notices.slice(-2), { id: (noticeId += 1), type, message }];
  };

  function load({ silent = false } = {}) {
    if (!userId) return Promise.resolve();
    if (!silent && status !== 'ready') {
      status = 'loading';
      emit();
    }
    return enqueue(async () => {
      try {
        const data = await repo.fetchAll(userId);
        if (!active) return;
        confirmed = shareUnchanged(confirmed, data);
        status = 'ready';
        loadError = '';
      } catch (error) {
        if (!active) return;
        // A failed background refresh keeps the data already on screen.
        if (status !== 'ready') {
          status = 'error';
          loadError = describe(error);
        }
      }
      emit();
    });
  }

  // apply: pure optimistic change. run: the database write; it may return a function
  // that applies the saved row instead of the optimistic guess.
  function mutate({ label, success, apply, run }) {
    const op = { apply };
    pending = [...pending, op];
    emit();
    return enqueue(async () => {
      try {
        const saved = await run();
        confirmed = (typeof saved === 'function' ? saved : apply)(confirmed);
        if (success) notify('success', success);
      } catch (error) {
        notify('error', `Could not ${label}. ${describe(error)} The change was undone.`);
      }
      pending = pending.filter((item) => item !== op);
      if (active) emit();
    });
  }

  function importData(payload) {
    return enqueue(async () => {
      const result = await repo.migration.importData(userId, payload);
      try {
        confirmed = await repo.fetchAll(userId);
        emit();
      } catch {
        notify('error', 'Imported, but the screen could not refresh. Reload the page.');
        emit();
      }
      return result;
    });
  }

  return {
    userId,
    mutate,
    importData,
    reload: load,
    flush: () => queue,
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    dismissNotice(id) {
      notices = notices.filter((notice) => notice.id !== id);
      emit();
    },
    start() {
      active = true;
      return load();
    },
    stop() {
      active = false;
    },
  };
}
