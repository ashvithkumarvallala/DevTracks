import { createContext, useEffect, useMemo, useState, useCallback } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { INITIAL_STATE } from '../utils/seedData';
import { LEARNING_CATEGORIES, CATEGORY_COLORS, GOAL_TIMEFRAMES } from '../utils/constants';
import { clearStorage } from '../utils/storage';
import { isToday } from '../utils/dateHelpers';
import { calculateStreaks, getTodayKey } from '../utils/streakHelpers';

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

// Goal helpers — tolerant of older saved LocalStorage data (missing/malformed goals)
function normalizeGoals(goals) {
  return Array.isArray(goals) ? goals : [];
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

// Accepts 'YYYY-MM-DD' (date input) or a full ISO string. Date-only values are stored at
// local noon so they never shift to a different calendar day across timezones.
function parseGoalDueDate(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  const trimmed = value.trim();

  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (dateOnly) {
    const year = Number(dateOnly[1]);
    const month = Number(dateOnly[2]) - 1;
    const day = Number(dateOnly[3]);
    const date = new Date(year, month, day, 12, 0, 0, 0);
    const isRealDate =
      date.getFullYear() === year && date.getMonth() === month && date.getDate() === day;
    return isRealDate ? date.toISOString() : null;
  }

  if (/^\d{4}-\d{2}-\d{2}T/.test(trimmed)) {
    const date = new Date(trimmed);
    return Number.isNaN(date.getTime()) ? null : trimmed;
  }

  return null;
}

export function DevTrackProvider({ children }) {
  const [data, setData] = useLocalStorage(INITIAL_STATE);
  const [searchQuery, setSearchQuery] = useState('');

  // Local calendar day, refreshed when the day rolls over (or the tab regains focus) so that
  // date-based stats such as the current streak stay correct without any data change.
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

  // Ensure older saved LocalStorage data without `categories` keeps working seamlessly
  const categories = useMemo(
    () => (Array.isArray(data.categories) && data.categories.length > 0
      ? data.categories
      : LEARNING_CATEGORIES),
    [data.categories]
  );

  // Always an array, even if older saved LocalStorage data has no (or malformed) `goals`
  const goals = useMemo(() => normalizeGoals(data.goals), [data.goals]);

  // Apply theme attribute to root html element for CSS variables
  useEffect(() => {
    const theme = data.preferences?.theme || 'light';
    document.documentElement.setAttribute('data-theme', theme);
  }, [data.preferences?.theme]);

  const toggleTheme = useCallback(() => {
    setData((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        theme: prev.preferences?.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  }, [setData]);

  // Category CRUD
  const addCategory = useCallback(
    ({ name, color }) => {
      const trimmed = name.trim();
      if (!trimmed) return { ok: false, error: 'Category name is required.' };

      const existing = Array.isArray(data.categories) && data.categories.length > 0
        ? data.categories
        : LEARNING_CATEGORIES;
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

      setData((prev) => {
        const currentCategories = Array.isArray(prev.categories) && prev.categories.length > 0
          ? prev.categories
          : LEARNING_CATEGORIES;
        return {
          ...prev,
          categories: [...currentCategories, newCategory],
        };
      });

      return { ok: true, category: newCategory };
    },
    [data.categories, setData]
  );

  // Topic CRUD
  const addTopic = useCallback(
    ({ categoryId, title, hours = 1 }) => {
      const trimmed = title.trim();
      if (!trimmed) return { ok: false, error: 'Topic name is required.' };
      if (!categoryId) return { ok: false, error: 'Please select a category.' };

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

      setData((prev) => ({
        ...prev,
        topics: [...prev.topics, newTopic],
      }));

      return { ok: true, topic: newTopic };
    },
    [setData]
  );

  const updateTopic = useCallback(
    (topicId, updates) => {
      const trimmed = typeof updates.title === 'string' ? updates.title.trim() : '';
      if (typeof updates.title === 'string' && !trimmed) {
        return { ok: false, error: 'Topic name cannot be empty.' };
      }

      setData((prev) => ({
        ...prev,
        topics: prev.topics.map((topic) =>
          topic.id === topicId
            ? {
                ...topic,
                ...(typeof updates.title === 'string' ? { title: trimmed } : {}),
                ...(updates.hours !== undefined
                  ? { hours: Math.max(0.5, Number(updates.hours) || topic.hours) }
                  : {}),
              }
            : topic
        ),
      }));

      return { ok: true };
    },
    [setData]
  );

  const deleteTopic = useCallback(
    (topicId) => {
      setData((prev) => ({
        ...prev,
        topics: prev.topics.filter((topic) => topic.id !== topicId),
      }));
    },
    [setData]
  );

  const toggleTopic = useCallback(
    (topicId) => {
      setData((prev) => ({
        ...prev,
        topics: prev.topics.map((topic) =>
          topic.id === topicId
            ? {
                ...topic,
                completed: !topic.completed,
                completedAt: !topic.completed ? new Date().toISOString() : null,
              }
            : topic
        ),
      }));
    },
    [setData]
  );

  // Task CRUD
  const addTask = useCallback(
    ({ title, category = 'General', priority = 'medium' }) => {
      const trimmed = title.trim();
      if (!trimmed) return { ok: false, error: 'Task title is required.' };

      const newTask = {
        id: createId('task'),
        title: trimmed,
        category: category.trim() || 'General',
        priority: ['high', 'medium', 'low'].includes(priority) ? priority : 'medium',
        completed: false,
        completedAt: null,
        createdAt: new Date().toISOString(),
      };

      setData((prev) => ({
        ...prev,
        tasks: [newTask, ...prev.tasks],
      }));

      return { ok: true, task: newTask };
    },
    [setData]
  );

  const deleteTask = useCallback(
    (taskId) => {
      setData((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((task) => task.id !== taskId),
      }));
    },
    [setData]
  );

  const toggleTask = useCallback(
    (taskId) => {
      setData((prev) => ({
        ...prev,
        tasks: prev.tasks.map((task) => {
          if (task.id !== taskId) return task;
          const completed = !task.completed;
          return {
            ...task,
            completed,
            completedAt: completed ? new Date().toISOString() : null,
          };
        }),
      }));
    },
    [setData]
  );

  // Goal CRUD
  const addGoal = useCallback(
    ({ title, timeframe = 'Weekly', target, unit = '', dueDate, dueTime = '' }) => {
      const trimmed = typeof title === 'string' ? title.trim() : '';
      if (!trimmed) return { ok: false, error: 'Goal title is required.' };

      if (!GOAL_TIMEFRAMES.some((option) => option.value === timeframe)) {
        return { ok: false, error: 'Please select a valid timeframe.' };
      }

      const parsedTarget = parseGoalTarget(target);
      if (parsedTarget === null) {
        return { ok: false, error: 'Target must be a whole number of at least 1.' };
      }

      const parsedDueDate = parseGoalDueDate(dueDate);
      if (!parsedDueDate) return { ok: false, error: 'Please choose a valid due date.' };

      const newGoal = {
        id: createId('goal'),
        title: trimmed,
        timeframe,
        target: parsedTarget,
        current: 0,
        unit: (typeof unit === 'string' && unit.trim()) || 'items',
        dueDate: parsedDueDate,
        dueTime: typeof dueTime === 'string' ? dueTime.trim() : '',
        createdAt: new Date().toISOString(),
      };

      setData((prev) => ({
        ...prev,
        goals: [newGoal, ...normalizeGoals(prev.goals)],
      }));

      return { ok: true, goal: newGoal };
    },
    [setData]
  );

  const updateGoal = useCallback(
    (goalId, updates = {}) => {
      const changes = {};

      if (updates.title !== undefined) {
        const trimmed = typeof updates.title === 'string' ? updates.title.trim() : '';
        if (!trimmed) return { ok: false, error: 'Goal title cannot be empty.' };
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
        changes.unit = (typeof updates.unit === 'string' && updates.unit.trim()) || 'items';
      }

      if (updates.dueDate !== undefined) {
        const parsedDueDate = parseGoalDueDate(updates.dueDate);
        if (!parsedDueDate) return { ok: false, error: 'Please choose a valid due date.' };
        changes.dueDate = parsedDueDate;
      }

      if (updates.dueTime !== undefined) {
        changes.dueTime = typeof updates.dueTime === 'string' ? updates.dueTime.trim() : '';
      }

      const touchesProgress = 'target' in changes || 'current' in changes;

      setData((prev) => ({
        ...prev,
        goals: normalizeGoals(prev.goals).map((goal) => {
          if (goal.id !== goalId) return goal;
          const merged = { ...goal, ...changes };
          // Keep progress within 0..target whenever target or progress is edited
          if (touchesProgress) {
            const target = Number(merged.target);
            if (target > 0) {
              merged.current = Math.max(0, Math.min(target, Number(merged.current) || 0));
            }
          }
          return merged;
        }),
      }));

      return { ok: true };
    },
    [setData]
  );

  const deleteGoal = useCallback(
    (goalId) => {
      setData((prev) => ({
        ...prev,
        goals: normalizeGoals(prev.goals).filter((goal) => goal.id !== goalId),
      }));
    },
    [setData]
  );

  // `delta` is a whole-number step (e.g. +1 / -1); progress stays within 0..target
  const updateGoalProgress = useCallback(
    (goalId, delta) => {
      const step = Math.trunc(Number(delta));
      if (!Number.isFinite(step) || step === 0) {
        return { ok: false, error: 'Progress change must be a non-zero whole number.' };
      }

      setData((prev) => ({
        ...prev,
        goals: normalizeGoals(prev.goals).map((goal) => {
          if (goal.id !== goalId) return goal;
          const target = Number(goal.target);
          if (!(target > 0)) return goal;
          const current = Number(goal.current) || 0;
          const next = Math.max(0, Math.min(target, current + step));
          return next === current ? goal : { ...goal, current: next };
        }),
      }));

      return { ok: true };
    },
    [setData]
  );

  const updateUsername = useCallback(
    (newName) => {
      const trimmed = newName.trim();
      if (!trimmed) return;
      setData((prev) => ({
        ...prev,
        profile: { ...prev.profile, name: trimmed },
      }));
    },
    [setData]
  );

  const resetAllData = useCallback(() => {
    clearStorage();
    setData(INITIAL_STATE);
    setSearchQuery('');
  }, [setData]);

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

    const todaysTasks = data.tasks.filter((t) => isToday(t.createdAt));

    // Activity streaks derived from topic/task completion timestamps (see streakHelpers.js)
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

    // Active (not completed) goals, earliest due date first; invalid/missing dates last.
    // Array.prototype.sort is stable, so goals with equal dates keep their stored order.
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

    return {
      totalTopics,
      completedTopics,
      pendingTopics,
      overallProgress,
      totalTasks,
      completedTasks,
      pendingTasks,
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
    };
  }, [data, categories, goals, todayKey]);

  const value = useMemo(
    () => ({
      data,
      categories,
      goals,
      stats,
      searchQuery,
      setSearchQuery,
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
      updateUsername,
      resetAllData,
    }),
    [
      data,
      categories,
      goals,
      stats,
      searchQuery,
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
      updateUsername,
      resetAllData,
    ]
  );

  return <DevTrackContext.Provider value={value}>{children}</DevTrackContext.Provider>;
}
