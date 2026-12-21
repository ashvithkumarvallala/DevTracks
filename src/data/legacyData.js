// Read-only access to the pre-Supabase LocalStorage data. Nothing here ever writes to or
// removes the legacy key: it stays in the browser as the backup.
import { STORAGE_KEY, LEARNING_CATEGORIES, CATEGORY_COLORS } from '../utils/constants';
import { INITIAL_STATE } from '../utils/seedData';

const SKIP_KEY = 'devtrack_migration_skip_v1';
const CLAIM_KEY = 'devtrack_migration_claim_v1';
const RECOVERED = { id: 'recovered', name: 'Recovered topics', color: '#6366F1', shortLabel: 'Rec' };

function read(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* only affects whether the prompt is shown again */
  }
}

export function readLegacyData() {
  const raw = read(STORAGE_KEY);
  if (!raw) return { exists: false };
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== 'object') throw new Error('not an object');
    return { exists: true, corrupt: false, value };
  } catch {
    return { exists: true, corrupt: true };
  }
}

export const wasSkipped = (userId) => read(`${SKIP_KEY}:${userId}`) === 'yes';
export const rememberSkip = (userId) => write(`${SKIP_KEY}:${userId}`, 'yes');
export const rememberImport = (userId) => write(CLAIM_KEY, userId);
export const importedByAnotherUser = (userId) => {
  const owner = read(CLAIM_KEY);
  return Boolean(owner) && owner !== userId;
};

export const hasAccountData = (data) =>
  data.topics.length + data.tasks.length + data.goals.length > 0 ||
  data.categories.some((c) => !LEARNING_CATEGORIES.some((d) => d.id === c.id));

const list = (value) => (Array.isArray(value) ? value : []);
const text = (value) => (typeof value === 'string' ? value.trim() : '');
const isoOrNull = (value) => {
  if (typeof value !== 'string' || !value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

// An item counts as untouched demo data when it still matches what the old app generated.
function isSample(kind, item) {
  const seed = INITIAL_STATE[kind].find((s) => s.id === item?.id);
  if (!seed || seed.title !== item.title) return false;
  if (kind === 'goals') return Number(item.current) === seed.current && Number(item.target) === seed.target;
  return Boolean(item.completed) === seed.completed && (kind !== 'topics' || Number(item.hours) === seed.hours);
}

// Turns legacy data into a payload that satisfies the database rules, and reports every
// record that is left out or changed. No dates or completion history are ever invented.
export function buildImportPlan(value, { excludeSample = true, includeProfile = false } = {}) {
  const issues = [];
  let sampleCount = 0;

  const records = (kind, label, convert) => {
    const seen = new Set();
    return list(value[kind]).flatMap((item) => {
      if (isSample(kind, item)) {
        sampleCount += 1;
        if (excludeSample) return [];
      }
      const id = text(item?.id);
      const title = text(item?.title);
      if (!id || id.length > 200 || !title || seen.has(id)) {
        issues.push(`Skipped one ${label}: ${!title ? 'it has no title' : 'its ID is missing or repeated'}.`);
        return [];
      }
      seen.add(id);
      if (title.length > 500) issues.push(`Shortened a long ${label} title to 500 characters.`);
      return [convert(item, { id, title: title.slice(0, 500), createdAt: isoOrNull(item.createdAt) })];
    });
  };

  const completion = (item) => ({
    completed: Boolean(item.completed),
    completedAt: item.completed ? isoOrNull(item.completedAt) : null,
  });

  const categories = [];
  const idMap = new Map();
  const addCategory = (item) => {
    const id = text(item?.id);
    const name = text(item?.name).slice(0, 200);
    if (!id || id.length > 200 || !name || idMap.has(id)) return;
    const same = categories.find((c) => c.name.toLowerCase() === name.toLowerCase());
    if (same) {
      idMap.set(id, same.id);
      return;
    }
    idMap.set(id, id);
    categories.push({
      id,
      name,
      color: /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(item.color)
        ? item.color
        : CATEGORY_COLORS[categories.length % CATEGORY_COLORS.length],
      shortLabel: (text(item.shortLabel) || name.slice(0, 3)).slice(0, 12),
    });
  };
  (list(value.categories).length ? value.categories : LEARNING_CATEGORIES).forEach(addCategory);

  const topics = records('topics', 'topic', (item, base) => {
    let categoryId = idMap.get(text(item.categoryId));
    if (!categoryId) {
      const known = LEARNING_CATEGORIES.find((c) => c.id === item.categoryId) || RECOVERED;
      addCategory(known);
      categoryId = idMap.get(known.id);
      if (known === RECOVERED) issues.push(`Moved “${base.title}” to “${RECOVERED.name}” (its category is missing).`);
    }
    const hours = Number(item.hours);
    const safeHours = Number.isFinite(hours) && hours >= 0.5 ? Math.min(hours, 99999) : 1;
    if (safeHours !== hours) issues.push(`Adjusted the estimated hours of “${base.title}” to ${safeHours}.`);
    return { ...base, ...completion(item), categoryId, hours: safeHours };
  });

  const tasks = records('tasks', 'task', (item, base) => ({
    ...base,
    ...completion(item),
    category: text(item.category).slice(0, 200) || 'General',
    priority: ['high', 'medium', 'low'].includes(item.priority) ? item.priority : 'medium',
  }));

  const goals = records('goals', 'goal', (item, base) => {
    const target = Math.min(Math.max(1, Math.round(Number(item.target) || 1)), 1e9);
    const current = Math.min(Math.max(0, Math.round(Number(item.current) || 0)), target);
    if (target !== Number(item.target) || current !== (Number(item.current) || 0)) {
      issues.push(`Adjusted the progress numbers of “${base.title}”.`);
    }
    return {
      ...base,
      timeframe: item.timeframe === 'Monthly' ? 'Monthly' : 'Weekly',
      target,
      current,
      unit: text(item.unit).slice(0, 100) || 'items',
      dueDate: isoOrNull(item.dueDate),
      dueTime: text(item.dueTime).slice(0, 32),
    };
  });

  // Built-in categories every account already has are not worth counting on their own.
  const custom = categories.filter((c) => !LEARNING_CATEGORIES.some((d) => d.id === c.id));
  const savedName = text(value.profile?.name).slice(0, 80);
  const profile = savedName
    ? { name: savedName, theme: value.preferences?.theme === 'dark' ? 'dark' : 'light' }
    : null;

  return {
    payload: { categories, topics, tasks, goals, ...(includeProfile && profile ? { profile } : {}) },
    counts: { categories: categories.length, topics: topics.length, tasks: tasks.length, goals: goals.length },
    importable: topics.length + tasks.length + goals.length + custom.length + (includeProfile && profile ? 1 : 0) > 0,
    sampleCount,
    profile,
    issues,
  };
}
