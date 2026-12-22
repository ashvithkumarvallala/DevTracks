import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
  useSyncExternalStore,
} from 'react';
import { AuthContext } from './AuthContext';
import { supabase } from '../lib/supabaseClient';
import { createRepository } from '../repositories';
import { createDevTrackStore } from '../data/devTrackStore';
import {
  CATEGORY_COLORS,
  DEFAULT_DASHBOARD_CONFIG,
  DEFAULT_NOTIFICATION_PREFS,
  GOAL_TIMEFRAMES,
  MAX_CATEGORY_NAME_LENGTH,
  MAX_TITLE_LENGTH,
  MAX_UNIT_LENGTH,
} from '../utils/constants';
import { isToday, parseDateInputValue } from '../utils/dateHelpers';
import { calculateStreaks, getTodayKey } from '../utils/streakHelpers';
import { buildActivity } from '../utils/analyticsHelpers';
import { normalizeDashboardConfig, normalizeNotificationPrefs } from '../utils/dashboardConfig';
import { buildReminderCandidates } from '../utils/notificationHelpers';
import { loadDismissedKeys, rememberDismissedKeys } from '../utils/dismissedReminders';

export const DevTrackContext = createContext(null);

function createId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function buildShortLabel(name) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return words
      .slice(0, 3)
      .map((w) => w[0].toUpperCase())
      .join('');
  }
  return name.trim().slice(0, 3).replace(/\s+/g, '');
}

// A goal is completed when progress reaches its target. A missing/zero target never counts as completed.
function isGoalCompleted(goal) {
  const target = Number(goal.target);
  const current = Number(goal.current);
  return target > 0 && current >= target;
}

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

// Overdue = not completed and the due calendar day is before today (due today is NOT overdue)
function isGoalOverdue(goal) {
  if (isGoalCompleted(goal) || !goal.dueDate) return false;
  const due = new Date(goal.dueDate);
  if (Number.isNaN(due.getTime())) return false;
  return startOfDay(due) < startOfDay(new Date());
}

function isTaskOverdue(task) {
  if (task.completed || !task.dueDate) return false;
  const due = new Date(task.dueDate);
  if (Number.isNaN(due.getTime())) return false;
  return startOfDay(due) < startOfDay(new Date());
}

// Progress as a whole percentage clamped to 0..100. A missing/zero target yields 0 (never NaN/Infinity).
function getGoalPercentage(goal) {
  const target = Number(goal.target);
  if (!(target > 0)) return 0;
  const current = Number(goal.current) || 0;
  return Math.max(0, Math.min(100, Math.round((current / target) * 100)));
}

// Sort key for due dates. Missing or invalid dates sort after every valid date.
function getGoalDueTimestamp(goal) {
  if (!goal.dueDate) return Infinity;
  const time = new Date(goal.dueDate).getTime();
  return Number.isNaN(time) ? Infinity : time;
}

function parseGoalTarget(value) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : null;
}

const repository = supabase ? createRepository(supabase) : null;
const THEME_KEY = 'devtrack_theme'; // lets the login screen keep the last used theme

// Optimistic list edits. Each one is safe to apply more than once.
const addItem = (key, item, atStart) => (state) => {
  const rest = state[key].filter((x) => x.id !== item.id);
  return { ...state, [key]: atStart ? [item, ...rest] : [...rest, item] };
};
const patchItem = (key, id, changes) => (state) => ({
  ...state,
  [key]: state[key].map((x) => (x.id === id ? { ...x, ...changes } : x)),
});
const removeItem = (key, id) => (state) => ({ ...state, [key]: state[key].filter((x) => x.id !== id) });

export function DevTrackProvider({ children }) {
  // AuthContext is absent on the configuration-error screen.
  const userId = useContext(AuthContext)?.user?.id ?? null;
  // A new user gets a brand-new, empty store during the same render, so another
  // account's data can never be shown, not even for one frame.
  const store = useMemo(() => createDevTrackStore({ userId, repo: repository }), [userId]);
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const { data: stored, status, loadError, saving, notices } = snapshot;
  const [migrationRequested, setMigrationRequested] = useState(null);
  // Tracks reminder dedupeKeys already dispatched during this session to prevent
  // duplicate writes under React StrictMode or rapid state updates.
  const attemptedReminderKeysRef = useRef(new Set());
  // Reminders the person dismissed (kept per account in this browser) are never regenerated.
  const dismissedReminderKeysRef = useRef(new Set());
  useEffect(() => {
    attemptedReminderKeysRef.current = new Set();
    dismissedReminderKeysRef.current = loadDismissedKeys(userId);
  }, [userId]);

  useEffect(() => {
    if (!userId) return undefined;
    store.start();
    let lastRefresh = Date.now();
    // Pick up changes made on another device when the tab is used again.
    const refresh = () => {
      if (document.visibilityState !== 'visible' || Date.now() - lastRefresh < 30000) return;
      lastRefresh = Date.now();
      store.reload({ silent: true });
    };
    const warnIfSaving = (event) => {
      if (store.getSnapshot().saving) {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    window.addEventListener('beforeunload', warnIfSaving);
    return () => {
      store.stop();
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('beforeunload', warnIfSaving);
    };
  }, [store, userId]);

  // Local calendar day, refreshed when the day rolls over (or the tab regains focus) so that
  // date-based stats such as the current streak and reminders stay correct without any data change.
  const [todayKey, setTodayKey] = useState(() => getTodayKey());
  useEffect(() => {
    const refreshToday = () => setTodayKey(getTodayKey());
    const interval = setInterval(refreshToday, 60 * 1000);
    document.addEventListener('visibilitychange', refreshToday);
    window.addEventListener('focus', refreshToday);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', refreshToday);
      window.removeEventListener('focus', refreshToday);
    };
  }, []);

  const { categories, goals } = stored;
  const notifications = useMemo(
    () => (Array.isArray(stored.notifications) ? stored.notifications : []),
    [stored.notifications]
  );
  const dashboardConfig = useMemo(
    () => normalizeDashboardConfig(stored.dashboardConfig || DEFAULT_DASHBOARD_CONFIG),
    [stored.dashboardConfig]
  );
  const notificationPrefs = useMemo(
    () => normalizeNotificationPrefs(stored.notificationPrefs || DEFAULT_NOTIFICATION_PREFS),
    [stored.notificationPrefs]
  );

  // Depends only on topics, so changing a task, goal or notification does not rebuild the chart data.
  const activity = useMemo(() => buildActivity(stored.topics, todayKey), [stored.topics, todayKey]);
  const data = useMemo(() => ({ ...stored, activity }), [stored, activity]);

  // Apply theme attribute to root html element for CSS variables
  const theme = status === 'ready' ? stored.preferences.theme : null;
  useEffect(() => {
    let next = theme;
    try {
      if (next) window.localStorage.setItem(THEME_KEY, next);
      else next = window.localStorage.getItem(THEME_KEY);
    } catch {
      /* theme caching is optional */
    }
    document.documentElement.setAttribute('data-theme', next || 'light');
  }, [theme]);

  // Phase 5: Automatic, deduplicated in-app reminder generation
  useEffect(() => {
    if (status !== 'ready' || !userId || !repository || !notificationPrefs.enabled) return;

    const existingKeys = new Set(notifications.map((n) => n.dedupeKey));
    const candidates = buildReminderCandidates({
      tasks: stored.tasks,
      goals: stored.goals,
      prefs: notificationPrefs,
      now: new Date(),
    }).filter(
      (item) =>
        !existingKeys.has(item.dedupeKey) &&
        !attemptedReminderKeysRef.current.has(item.dedupeKey) &&
        !dismissedReminderKeysRef.current.has(item.dedupeKey)
    );

    if (candidates.length === 0) return;

    candidates.forEach((item) => attemptedReminderKeysRef.current.add(item.dedupeKey));

    store.mutate({
      label: 'sync reminders',
      apply: (state) => {
        const present = new Set((state.notifications || []).map((n) => n.dedupeKey));
        const fresh = candidates.filter((item) => !present.has(item.dedupeKey));
        return fresh.length
          ? { ...state, notifications: [...fresh, ...(state.notifications || [])] }
          : state;
      },
      run: () =>
        repository.notifications.createMany(userId, candidates).then((inserted) => (state) => {
          const present = new Set((state.notifications || []).map((n) => n.dedupeKey));
          const fresh = inserted.filter((item) => !present.has(item.dedupeKey));
          return fresh.length
            ? { ...state, notifications: [...fresh, ...(state.notifications || [])] }
            : state;
        }),
    });
  }, [status, userId, stored.tasks, stored.goals, notifications, notificationPrefs, todayKey, store]);

  // Reads the latest optimistic state, so quick repeated clicks build on each other.
  const current = useCallback(() => store.getSnapshot().data, [store]);
  const notReady = useCallback(
    () => (store.getSnapshot().status === 'ready' ? null : { ok: false, error: 'Your data is still loading.' }),
    [store]
  );

  const toggleTheme = useCallback(() => {
    if (notReady()) return;
    const next = current().preferences.theme === 'dark' ? 'light' : 'dark';
    store.mutate({
      label: 'save the theme',
      apply: (state) => ({ ...state, preferences: { ...state.preferences, theme: next } }),
      run: () => repository.profiles.update(userId, { theme: next }),
    });
  }, [store, userId, current, notReady]);

  // Category CRUD
  const addCategory = useCallback(
    ({ name, color }) => {
      const trimmed = name.trim();
      if (!trimmed) return { ok: false, error: 'Category name is required.' };

      if (notReady()) return notReady();
      if (trimmed.length > MAX_CATEGORY_NAME_LENGTH) return { ok: false, error: 'Category name is too long.' };
      const existing = current().categories;
      const duplicate = existing.some(
        (cat) => cat.name.toLowerCase() === trimmed.toLowerCase()
      );
      if (duplicate) {
        return { ok: false, error: 'A category with this name already exists.' };
      }

      const slug = trimmed
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const newCategory = {
        id: existing.some((c) => c.id === slug) || !slug ? createId('cat') : slug,
        name: trimmed,
        color: color || CATEGORY_COLORS[existing.length % CATEGORY_COLORS.length],
        shortLabel: buildShortLabel(trimmed),
      };

      newCategory.sortOrder = existing.reduce((max, c) => Math.max(max, c.sortOrder ?? 0), -1) + 1;
      store.mutate({
        label: `add the category “${trimmed}”`,
        success: 'Category added.',
        apply: addItem('categories', newCategory),
        run: () => repository.categories.create(userId, newCategory).then(() => undefined),
      });

      return { ok: true, category: newCategory };
    },
    [store, userId, current, notReady]
  );

  const updateCategory = useCallback(
    (categoryId, updates = {}) => {
      if (notReady()) return notReady();
      const changes = {};
      if (updates.name !== undefined) {
        const name = String(updates.name).trim();
        if (!name || name.length > MAX_CATEGORY_NAME_LENGTH) return { ok: false, error: `Category name is required (${MAX_CATEGORY_NAME_LENGTH} characters at most).` };
        if (current().categories.some((c) => c.id !== categoryId && c.name.toLowerCase() === name.toLowerCase())) {
          return { ok: false, error: 'A category with this name already exists.' };
        }
        changes.name = name;
        changes.shortLabel = buildShortLabel(name);
      }
      if (updates.color !== undefined) changes.color = updates.color;
      if (!Object.keys(changes).length) return { ok: true };
      store.mutate({
        label: 'update the category',
        success: 'Category updated.',
        apply: patchItem('categories', categoryId, changes),
        run: () => repository.categories.update(userId, categoryId, changes).then(() => undefined),
      });
      return { ok: true };
    },
    [store, userId, current, notReady]
  );

  // Refused while the category still has topics, so nothing is removed by cascade.
  const deleteCategory = useCallback(
    (categoryId) => {
      if (notReady()) return notReady();
      if (current().topics.some((t) => t.categoryId === categoryId)) {
        return { ok: false, error: 'Delete the topics in this category first.' };
      }
      store.mutate({
        label: 'delete the category',
        success: 'Category deleted.',
        apply: removeItem('categories', categoryId),
        run: () => repository.categories.remove(userId, categoryId),
      });
      return { ok: true };
    },
    [store, userId, current, notReady]
  );

  // Topic CRUD
  const addTopic = useCallback(
    ({ categoryId, title, hours = 1 }) => {
      const trimmed = title.trim();
      if (!trimmed) return { ok: false, error: 'Topic name is required.' };
      if (trimmed.length > MAX_TITLE_LENGTH) return { ok: false, error: `Topic name must be ${MAX_TITLE_LENGTH} characters or fewer.` };
      if (!categoryId) return { ok: false, error: 'Please select a category.' };

      if (notReady()) return notReady();
      const parsedHours = Math.max(0.5, Number(hours) || 1);
      const newTopic = {
        id: createId('topic'),
        categoryId,
        title: trimmed,
        completed: false,
        hours: parsedHours,
        completedAt: null,
        createdAt: new Date().toISOString(),
      };

      store.mutate({
        label: `add the topic “${trimmed}”`,
        success: 'Topic added.',
        apply: addItem('topics', newTopic),
        run: () => repository.topics.create(userId, newTopic).then((saved) => addItem('topics', saved)),
      });

      return { ok: true, topic: newTopic };
    },
    [store, userId, notReady]
  );

  const updateTopic = useCallback(
    (topicId, updates) => {
      const trimmed = typeof updates.title === 'string' ? updates.title.trim() : '';
      if (typeof updates.title === 'string' && !trimmed) {
        return { ok: false, error: 'Topic name cannot be empty.' };
      }
      if (trimmed.length > MAX_TITLE_LENGTH) {
        return { ok: false, error: `Topic name must be ${MAX_TITLE_LENGTH} characters or fewer.` };
      }
      if (notReady()) return notReady();
      const topic = current().topics.find((t) => t.id === topicId);
      if (!topic) return { ok: false, error: 'This topic no longer exists.' };

      const changes = {
        ...(typeof updates.title === 'string' ? { title: trimmed } : {}),
        ...(updates.hours !== undefined
          ? { hours: Math.max(0.5, Number(updates.hours) || topic.hours) }
          : {}),
      };
      if (!Object.keys(changes).length) return { ok: true };
      store.mutate({
        label: `update the topic “${topic.title}”`,
        success: 'Topic updated.',
        apply: patchItem('topics', topicId, changes),
        run: () => repository.topics.update(userId, topicId, changes).then(() => undefined),
      });

      return { ok: true };
    },
    [store, userId, current, notReady]
  );

  const deleteTopic = useCallback(
    (topicId) => {
      if (notReady()) return;
      store.mutate({
        label: 'delete the topic',
        success: 'Topic deleted.',
        apply: removeItem('topics', topicId),
        run: () => repository.topics.remove(userId, topicId),
      });
    },
    [store, userId, notReady]
  );

  const toggleCompletion = useCallback(
    (key, id) => {
      if (notReady()) return;
      const item = current()[key].find((x) => x.id === id);
      if (!item) return;
      const completed = !item.completed;
      const completedAt = completed ? new Date().toISOString() : null;
      store.mutate({
        label: `update “${item.title}”`,
        apply: patchItem(key, id, { completed, completedAt }),
        run: () =>
          repository[key]
            .setCompleted(userId, id, completed, completedAt)
            .then((saved) => patchItem(key, id, saved)),
      });
    },
    [store, userId, current, notReady]
  );

  const toggleTopic = useCallback((topicId) => toggleCompletion('topics', topicId), [toggleCompletion]);

  // Task CRUD (with optional dueDate, dueTime, scheduledDate for Calendar & Reminders)
  const addTask = useCallback(
    ({
      title,
      category = 'General',
      priority = 'medium',
      dueDate = '',
      dueTime = '',
      scheduledDate = '',
    }) => {
      const trimmed = title.trim();
      if (!trimmed) return { ok: false, error: 'Task title is required.' };
      if (trimmed.length > MAX_TITLE_LENGTH) {
        return { ok: false, error: `Task title must be ${MAX_TITLE_LENGTH} characters or fewer.` };
      }

      const parsedDueDate = dueDate ? parseDateInputValue(dueDate) : null;
      if (dueDate && !parsedDueDate) {
        return { ok: false, error: 'Please choose a valid due date.' };
      }

      const parsedScheduledDate = scheduledDate ? parseDateInputValue(scheduledDate) : null;
      if (scheduledDate && !parsedScheduledDate) {
        return { ok: false, error: 'Please choose a valid scheduled date.' };
      }

      if (notReady()) return notReady();
      const newTask = {
        id: createId('task'),
        title: trimmed,
        category: category.trim() || 'General',
        priority: ['high', 'medium', 'low'].includes(priority) ? priority : 'medium',
        completed: false,
        completedAt: null,
        dueDate: parsedDueDate,
        dueTime: typeof dueTime === 'string' ? dueTime.trim() : '',
        scheduledDate: parsedScheduledDate,
        createdAt: new Date().toISOString(),
      };

      store.mutate({
        label: `add the task “${trimmed}”`,
        success: 'Task added.',
        apply: addItem('tasks', {
          ...newTask,
          dueDate: newTask.dueDate ?? '',
          scheduledDate: newTask.scheduledDate ?? '',
        }, true),
        run: () => repository.tasks.create(userId, newTask).then((saved) => addItem('tasks', saved, true)),
      });

      return { ok: true, task: newTask };
    },
    [store, userId, notReady]
  );

  const updateTask = useCallback(
    (taskId, updates = {}) => {
      if (notReady()) return notReady();
      const changes = {};
      if (updates.title !== undefined) {
        changes.title = String(updates.title).trim();
        if (!changes.title) return { ok: false, error: 'Task title is required.' };
        if (changes.title.length > MAX_TITLE_LENGTH) {
          return { ok: false, error: `Task title must be ${MAX_TITLE_LENGTH} characters or fewer.` };
        }
      }
      if (updates.category !== undefined) changes.category = String(updates.category).trim() || 'General';
      if (['high', 'medium', 'low'].includes(updates.priority)) changes.priority = updates.priority;

      if (updates.dueDate !== undefined) {
        if (!updates.dueDate) {
          changes.dueDate = null;
        } else {
          const parsed = parseDateInputValue(updates.dueDate);
          if (!parsed) return { ok: false, error: 'Please choose a valid due date.' };
          changes.dueDate = parsed;
        }
      }

      if (updates.scheduledDate !== undefined) {
        if (!updates.scheduledDate) {
          changes.scheduledDate = null;
        } else {
          const parsed = parseDateInputValue(updates.scheduledDate);
          if (!parsed) return { ok: false, error: 'Please choose a valid scheduled date.' };
          changes.scheduledDate = parsed;
        }
      }

      if (updates.dueTime !== undefined) {
        changes.dueTime = typeof updates.dueTime === 'string' ? updates.dueTime.trim() : '';
      }

      if (!Object.keys(changes).length) return { ok: true };

      const optimisticChanges = {
        ...changes,
        ...(changes.dueDate === null ? { dueDate: '' } : {}),
        ...(changes.scheduledDate === null ? { scheduledDate: '' } : {}),
      };

      store.mutate({
        label: 'update the task',
        success: 'Task updated.',
        apply: patchItem('tasks', taskId, optimisticChanges),
        run: () => repository.tasks.update(userId, taskId, changes).then(() => undefined),
      });
      return { ok: true };
    },
    [store, userId, notReady]
  );

  const deleteTask = useCallback(
    (taskId) => {
      if (notReady()) return;
      store.mutate({
        label: 'delete the task',
        success: 'Task deleted.',
        apply: removeItem('tasks', taskId),
        run: () => repository.tasks.remove(userId, taskId),
      });
    },
    [store, userId, notReady]
  );

  const toggleTask = useCallback((taskId) => toggleCompletion('tasks', taskId), [toggleCompletion]);

  // Goal CRUD (with optional scheduledDate for Calendar)
  const addGoal = useCallback(
    ({ title, timeframe = 'Weekly', target, unit = '', dueDate, dueTime = '', scheduledDate = '' }) => {
      const trimmed = typeof title === 'string' ? title.trim() : '';
      if (!trimmed) return { ok: false, error: 'Goal title is required.' };
      if (trimmed.length > MAX_TITLE_LENGTH) {
        return { ok: false, error: `Goal title must be ${MAX_TITLE_LENGTH} characters or fewer.` };
      }
      if (typeof unit === 'string' && unit.trim().length > MAX_UNIT_LENGTH) {
        return { ok: false, error: `Unit must be ${MAX_UNIT_LENGTH} characters or fewer.` };
      }

      if (!GOAL_TIMEFRAMES.some((option) => option.value === timeframe)) {
        return { ok: false, error: 'Please select a valid timeframe.' };
      }

      const parsedTarget = parseGoalTarget(target);
      if (parsedTarget === null) {
        return { ok: false, error: 'Target must be a whole number of at least 1.' };
      }

      const parsedDueDate = parseDateInputValue(dueDate);
      if (!parsedDueDate) return { ok: false, error: 'Please choose a valid due date.' };

      const parsedScheduledDate = scheduledDate ? parseDateInputValue(scheduledDate) : null;
      if (scheduledDate && !parsedScheduledDate) {
        return { ok: false, error: 'Please choose a valid scheduled date.' };
      }

      if (notReady()) return notReady();
      const newGoal = {
        id: createId('goal'),
        title: trimmed,
        timeframe,
        target: parsedTarget,
        current: 0,
        unit: (typeof unit === 'string' && unit.trim()) || 'items',
        dueDate: parsedDueDate,
        dueTime: typeof dueTime === 'string' ? dueTime.trim() : '',
        scheduledDate: parsedScheduledDate,
        createdAt: new Date().toISOString(),
      };

      store.mutate({
        label: `add the goal “${trimmed}”`,
        success: 'Goal added.',
        apply: addItem('goals', {
          ...newGoal,
          scheduledDate: newGoal.scheduledDate ?? '',
        }, true),
        run: () => repository.goals.create(userId, newGoal).then((saved) => addItem('goals', saved, true)),
      });

      return { ok: true, goal: newGoal };
    },
    [store, userId, notReady]
  );

  const updateGoal = useCallback(
    (goalId, updates = {}) => {
      const changes = {};

      if (updates.title !== undefined) {
        const trimmed = typeof updates.title === 'string' ? updates.title.trim() : '';
        if (!trimmed) return { ok: false, error: 'Goal title cannot be empty.' };
        if (trimmed.length > MAX_TITLE_LENGTH) {
          return { ok: false, error: `Goal title must be ${MAX_TITLE_LENGTH} characters or fewer.` };
        }
        changes.title = trimmed;
      }

      if (updates.timeframe !== undefined) {
        if (!GOAL_TIMEFRAMES.some((option) => option.value === updates.timeframe)) {
          return { ok: false, error: 'Please select a valid timeframe.' };
        }
        changes.timeframe = updates.timeframe;
      }

      if (updates.target !== undefined) {
        const parsedTarget = parseGoalTarget(updates.target);
        if (parsedTarget === null) {
          return { ok: false, error: 'Target must be a whole number of at least 1.' };
        }
        changes.target = parsedTarget;
      }

      if (updates.current !== undefined) {
        const parsedCurrent = Number(updates.current);
        if (!Number.isInteger(parsedCurrent) || parsedCurrent < 0) {
          return { ok: false, error: 'Progress must be a whole number of 0 or more.' };
        }
        changes.current = parsedCurrent;
      }

      if (updates.unit !== undefined) {
        if (typeof updates.unit === 'string' && updates.unit.trim().length > MAX_UNIT_LENGTH) {
          return { ok: false, error: `Unit must be ${MAX_UNIT_LENGTH} characters or fewer.` };
        }
        changes.unit = (typeof updates.unit === 'string' && updates.unit.trim()) || 'items';
      }

      if (updates.dueDate !== undefined) {
        const parsedDueDate = parseDateInputValue(updates.dueDate);
        if (!parsedDueDate) return { ok: false, error: 'Please choose a valid due date.' };
        changes.dueDate = parsedDueDate;
      }

      if (updates.dueTime !== undefined) {
        changes.dueTime = typeof updates.dueTime === 'string' ? updates.dueTime.trim() : '';
      }

      if (updates.scheduledDate !== undefined) {
        if (!updates.scheduledDate) {
          changes.scheduledDate = null;
        } else {
          const parsedScheduledDate = parseDateInputValue(updates.scheduledDate);
          if (!parsedScheduledDate) {
            return { ok: false, error: 'Please choose a valid scheduled date.' };
          }
          changes.scheduledDate = parsedScheduledDate;
        }
      }

      if (notReady()) return notReady();
      const goal = current().goals.find((g) => g.id === goalId);
      if (!goal) return { ok: false, error: 'This goal no longer exists.' };

      // Keep progress within 0..target whenever target or progress is edited
      if ('target' in changes || 'current' in changes) {
        const merged = { ...goal, ...changes };
        const target = Number(merged.target);
        if (target > 0) changes.current = Math.max(0, Math.min(target, Number(merged.current) || 0));
      }
      if (!Object.keys(changes).length) return { ok: true };

      const optimisticChanges = {
        ...changes,
        ...(changes.scheduledDate === null ? { scheduledDate: '' } : {}),
      };

      store.mutate({
        label: `update the goal “${goal.title}”`,
        success: 'Goal updated.',
        apply: patchItem('goals', goalId, optimisticChanges),
        run: () => repository.goals.update(userId, goalId, changes).then(() => undefined),
      });

      return { ok: true };
    },
    [store, userId, current, notReady]
  );

  const deleteGoal = useCallback(
    (goalId) => {
      if (notReady()) return;
      store.mutate({
        label: 'delete the goal',
        success: 'Goal deleted.',
        apply: removeItem('goals', goalId),
        run: () => repository.goals.remove(userId, goalId),
      });
    },
    [store, userId, notReady]
  );

  // `delta` is a whole-number step (e.g. +1 / -1); progress stays within 0..target
  const updateGoalProgress = useCallback(
    (goalId, delta) => {
      const step = Math.trunc(Number(delta));
      if (!Number.isFinite(step) || step === 0) {
        return { ok: false, error: 'Progress change must be a non-zero whole number.' };
      }
      if (notReady()) return notReady();
      const goal = current().goals.find((g) => g.id === goalId);
      if (!goal || !(Number(goal.target) > 0)) return { ok: true };
      const before = Number(goal.current) || 0;
      const next = Math.max(0, Math.min(Number(goal.target), before + step));
      if (next === before) return { ok: true };

      store.mutate({
        label: `save progress on “${goal.title}”`,
        apply: patchItem('goals', goalId, { current: next }),
        run: () => repository.goals.update(userId, goalId, { current: next }).then(() => undefined),
      });

      return { ok: true };
    },
    [store, userId, current, notReady]
  );

  // Phase 5: Notifications actions
  const markNotificationRead = useCallback(
    (id) => {
      if (notReady()) return;
      const target = (current().notifications || []).find((n) => n.id === id);
      if (!target || target.isRead) return;
      const readAt = new Date().toISOString();
      store.mutate({
        label: 'mark the notification as read',
        apply: patchItem('notifications', id, { isRead: true, readAt }),
        run: () =>
          repository.notifications
            .markRead(userId, id, readAt)
            .then((saved) => patchItem('notifications', id, saved)),
      });
    },
    [store, userId, current, notReady]
  );

  const markAllNotificationsRead = useCallback(() => {
    if (notReady()) return;
    const hasUnread = (current().notifications || []).some((n) => !n.isRead);
    if (!hasUnread) return;
    const readAt = new Date().toISOString();
    store.mutate({
      label: 'mark notifications as read',
      success: 'All notifications marked as read.',
      apply: (state) => ({
        ...state,
        notifications: (state.notifications || []).map((n) =>
          n.isRead ? n : { ...n, isRead: true, readAt }
        ),
      }),
      run: () => repository.notifications.markAllRead(userId, readAt).then(() => undefined),
    });
  }, [store, userId, current, notReady]);

  const deleteNotification = useCallback(
    (id) => {
      if (notReady()) return;
      const target = (current().notifications || []).find((n) => n.id === id);
      if (target?.dedupeKey) {
        rememberDismissedKeys(userId, [target.dedupeKey], dismissedReminderKeysRef.current);
      }
      store.mutate({
        label: 'remove the notification',
        apply: removeItem('notifications', id),
        run: () => repository.notifications.remove(userId, id),
      });
    },
    [store, userId, current, notReady]
  );

  const clearNotifications = useCallback(() => {
    if (notReady()) return;
    const existing = current().notifications || [];
    if (existing.length === 0) return;
    rememberDismissedKeys(userId, existing.map((n) => n.dedupeKey), dismissedReminderKeysRef.current);
    store.mutate({
      label: 'clear notifications',
      success: 'Notifications cleared.',
      apply: (state) => ({ ...state, notifications: [] }),
      run: () => repository.notifications.clearAll(userId).then(() => undefined),
    });
  }, [store, userId, current, notReady]);

  // Phase 5: Personalization & Notification preferences actions
  const updateDashboardConfig = useCallback(
    (nextConfig) => {
      if (notReady()) return notReady();
      const normalized = normalizeDashboardConfig(nextConfig);
      store.mutate({
        label: 'save dashboard layout',
        success: 'Dashboard preferences saved.',
        apply: (state) => ({ ...state, dashboardConfig: normalized }),
        run: () =>
          repository.userPreferences
            .save(userId, { dashboardConfig: normalized })
            .then((saved) => (state) => ({ ...state, dashboardConfig: saved.dashboardConfig })),
      });
      return { ok: true };
    },
    [store, userId, notReady]
  );

  const resetDashboardConfig = useCallback(() => {
    if (notReady()) return notReady();
    const defaults = normalizeDashboardConfig(DEFAULT_DASHBOARD_CONFIG);
    store.mutate({
      label: 'reset dashboard layout',
      success: 'Dashboard reset to default layout.',
      apply: (state) => ({ ...state, dashboardConfig: defaults }),
      run: () =>
        repository.userPreferences
          .save(userId, { dashboardConfig: defaults })
          .then((saved) => (state) => ({ ...state, dashboardConfig: saved.dashboardConfig })),
    });
    return { ok: true };
  }, [store, userId, notReady]);

  const updateNotificationPrefs = useCallback(
    (nextPrefs) => {
      if (notReady()) return notReady();
      const normalized = normalizeNotificationPrefs(nextPrefs);
      // Allow newly enabled reminder rules to generate immediately without requiring reload
      attemptedReminderKeysRef.current = new Set();
      store.mutate({
        label: 'save notification preferences',
        success: 'Notification preferences saved.',
        apply: (state) => ({ ...state, notificationPrefs: normalized }),
        run: () =>
          repository.userPreferences
            .save(userId, { notificationPrefs: normalized })
            .then((saved) => (state) => ({
              ...state,
              notificationPrefs: saved.notificationPrefs,
            })),
      });
      return { ok: true };
    },
    [store, userId, notReady]
  );

  const updateProfile = useCallback(
    ({ name, role }) => {
      const changes = { name: String(name ?? '').trim(), role: String(role ?? '').trim() };
      if (!changes.name || changes.name.length > 80) return { ok: false, error: 'Name must be 1 to 80 characters.' };
      if (!changes.role || changes.role.length > 120) return { ok: false, error: 'Role must be 1 to 120 characters.' };
      if (notReady()) return notReady();
      store.mutate({
        label: 'save your profile',
        success: 'Profile saved.',
        apply: (state) => ({ ...state, profile: { ...state.profile, ...changes } }),
        run: () => repository.profiles.update(userId, changes),
      });
      return { ok: true };
    },
    [store, userId, notReady]
  );

  const updateUsername = useCallback(
    (newName) => updateProfile({ name: newName, role: current().profile.role }),
    [updateProfile, current]
  );

  // Cloud data is never wiped in bulk, and the LocalStorage backup is never removed.
  const resetAllData = useCallback(
    () => ({ ok: false, error: 'Resetting all data is not available. Delete items individually.' }),
    []
  );

  // Derived analytics & dashboard statistics
  const stats = useMemo(() => {
    const totalTopics = data.topics.length;
    const completedTopics = data.topics.filter((t) => t.completed).length;
    const pendingTopics = totalTopics - completedTopics;
    const overallProgress = totalTopics
      ? Math.round((completedTopics / totalTopics) * 100)
      : 0;

    const totalTasks = data.tasks.length;
    const completedTasks = data.tasks.filter((t) => t.completed).length;
    const pendingTasks = totalTasks - completedTasks;
    const overdueTasks = data.tasks.filter(isTaskOverdue).length;
    const taskCompletionRate = totalTasks
      ? Math.round((completedTasks / totalTasks) * 100)
      : 0;

    const highPriorityTasks = data.tasks.filter((t) => t.priority === 'high');
    const highPriorityDone = highPriorityTasks.filter((t) => t.completed).length;
    const prioritizedRate = highPriorityTasks.length
      ? Math.round((highPriorityDone / highPriorityTasks.length) * 100)
      : 0;

    const otherTasks = data.tasks.filter((t) => t.priority !== 'high');
    const otherDone = otherTasks.filter((t) => t.completed).length;
    const additionalRate = otherTasks.length
      ? Math.round((otherDone / otherTasks.length) * 100)
      : 0;

    const completedHours = data.topics
      .filter((t) => t.completed)
      .reduce((sum, t) => sum + (Number(t.hours) || 0), 0);

    const categoryProgress = categories.map((category) => {
      const items = data.topics.filter((t) => t.categoryId === category.id);
      const done = items.filter((t) => t.completed).length;
      const percentage = items.length ? Math.round((done / items.length) * 100) : 0;
      const hoursDone = items
        .filter((t) => t.completed)
        .reduce((sum, t) => sum + (Number(t.hours) || 0), 0);
      return {
        ...category,
        topics: items,
        total: items.length,
        completed: done,
        pending: items.length - done,
        hoursDone,
        percentage,
      };
    });

    const recentlyCompletedTopics = [...data.topics]
      .filter((t) => t.completed && t.completedAt)
      .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt))
      .slice(0, 4)
      .map((topic) => {
        const category = categories.find((c) => c.id === topic.categoryId);
        return {
          ...topic,
          categoryName: category?.name || 'General',
          categoryColor: category?.color || '#1D63F0',
        };
      });

    const todaysTasks = data.tasks.filter(
      (t) => isToday(t.scheduledDate) || isToday(t.dueDate) || isToday(t.createdAt)
    );

    const streakInfo = calculateStreaks({
      topics: data.topics,
      tasks: data.tasks,
      today: todayKey,
    });

    const totalGoals = goals.length;
    const completedGoals = goals.filter(isGoalCompleted).length;
    const activeGoals = totalGoals - completedGoals;
    const overdueGoals = goals.filter(isGoalOverdue).length;
    const weeklyGoals = goals.filter((g) => g.timeframe === 'Weekly').length;
    const monthlyGoals = goals.filter((g) => g.timeframe === 'Monthly').length;
    const goalCompletionRate = totalGoals
      ? Math.round((completedGoals / totalGoals) * 100)
      : 0;

    const upcomingGoals = goals
      .filter((g) => !isGoalCompleted(g))
      .map((g) => ({
        ...g,
        percentage: getGoalPercentage(g),
        isOverdue: isGoalOverdue(g),
      }))
      .sort((a, b) => {
        const aTime = getGoalDueTimestamp(a);
        const bTime = getGoalDueTimestamp(b);
        if (aTime === bTime) return 0;
        return aTime < bTime ? -1 : 1;
      });

    const unreadNotificationCount = notifications.filter((n) => !n.isRead).length;
    const overdueTotal = overdueTasks + overdueGoals;

    return {
      totalTopics,
      completedTopics,
      pendingTopics,
      overallProgress,
      totalTasks,
      completedTasks,
      pendingTasks,
      overdueTasks,
      overdueTotal,
      taskCompletionRate,
      prioritizedRate,
      additionalRate,
      totalHours: Math.round(completedHours * 10) / 10,
      streak: streakInfo.currentStreak,
      longestStreak: streakInfo.longestStreak,
      lastActiveDate: streakInfo.lastActiveDate,
      totalActiveDays: streakInfo.totalActiveDays,
      activeToday: streakInfo.activeToday,
      categoryProgress,
      recentlyCompletedTopics,
      todaysTasks,
      totalGoals,
      activeGoals,
      completedGoals,
      overdueGoals,
      weeklyGoals,
      monthlyGoals,
      goalCompletionRate,
      upcomingGoals,
      unreadNotificationCount,
    };
  }, [data, categories, goals, notifications, todayKey]);

  const value = useMemo(
    () => ({
      data,
      categories,
      goals,
      notifications,
      dashboardConfig,
      notificationPrefs,
      stats,
      todayKey,
      toggleTheme,
      addCategory,
      addTopic,
      updateTopic,
      deleteTopic,
      toggleTopic,
      addTask,
      deleteTask,
      toggleTask,
      addGoal,
      updateGoal,
      deleteGoal,
      updateGoalProgress,
      markNotificationRead,
      markAllNotificationsRead,
      deleteNotification,
      clearNotifications,
      updateDashboardConfig,
      resetDashboardConfig,
      updateNotificationPrefs,
      updateUsername,
      resetAllData,
      updateCategory,
      deleteCategory,
      updateTask,
      updateProfile,
      userId,
      status,
      loadError,
      saving,
      notices,
      dismissNotice: store.dismissNotice,
      reload: store.reload,
      flushWrites: store.flush,
      importData: store.importData,
      migrationRequested: migrationRequested === userId && userId !== null,
      openMigration: () => setMigrationRequested(userId),
      closeMigration: () => setMigrationRequested(null),
    }),
    [
      data,
      categories,
      goals,
      notifications,
      dashboardConfig,
      notificationPrefs,
      stats,
      todayKey,
      toggleTheme,
      addCategory,
      addTopic,
      updateTopic,
      deleteTopic,
      toggleTopic,
      addTask,
      deleteTask,
      toggleTask,
      addGoal,
      updateGoal,
      deleteGoal,
      updateGoalProgress,
      markNotificationRead,
      markAllNotificationsRead,
      deleteNotification,
      clearNotifications,
      updateDashboardConfig,
      resetDashboardConfig,
      updateNotificationPrefs,
      updateUsername,
      resetAllData,
      updateCategory,
      deleteCategory,
      updateTask,
      updateProfile,
      userId,
      status,
      loadError,
      saving,
      notices,
      store,
      migrationRequested,
    ]
  );

  return <DevTrackContext.Provider value={value}>{children}</DevTrackContext.Provider>;
}
