// Remembers which automatic reminders a person dismissed, per account, in this browser.
//
// Reminders are generated from tasks and goals and deduplicated by `dedupeKey`. Deleting a
// reminder row alone is not enough: the next evaluation sees the key is missing and creates
// the same reminder again (immediately for "Clear all", or on the next page load). Keeping
// the dismissed keys here stops that. This is per browser by design: it needs no database
// change. Syncing dismissals across devices would need a column on `notifications`
// (see PHASE7_INCREMENT1_REPORT.md, recommendations).

const PREFIX = 'devtrack_dismissed_reminders:';
const MAX_KEYS = 1000;

const storageKey = (userId) => `${PREFIX}${userId}`;

export function loadDismissedKeys(userId) {
  if (!userId) return new Set();
  try {
    const parsed = JSON.parse(window.localStorage.getItem(storageKey(userId)) || '[]');
    return new Set(Array.isArray(parsed) ? parsed.filter((key) => typeof key === 'string') : []);
  } catch {
    return new Set();
  }
}

// Adds keys to the set (mutating it) and persists the newest MAX_KEYS entries.
export function rememberDismissedKeys(userId, keys, set) {
  keys.forEach((key) => {
    if (typeof key === 'string' && key) set.add(key);
  });
  if (!userId) return;
  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify([...set].slice(-MAX_KEYS)));
  } catch {
    /* storage unavailable: dismissal still holds for this session */
  }
}
