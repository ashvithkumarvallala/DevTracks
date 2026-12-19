import { createContext, useEffect, useMemo, useState, useCallback } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { INITIAL_STATE } from '../utils/seedData';
import { LEARNING_CATEGORIES, CATEGORY_COLORS } from '../utils/constants';
import { clearStorage } from '../utils/storage';
import { isToday } from '../utils/dateHelpers';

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

export function DevTrackProvider({ children }) {
  const [data, setData] = useLocalStorage(INITIAL_STATE);
  const [searchQuery, setSearchQuery] = useState('');

  // Ensure older saved LocalStorage data without `categories` keeps working seamlessly
  const categories = useMemo(
    () => (Array.isArray(data.categories) && data.categories.length > 0
      ? data.categories
      : LEARNING_CATEGORIES),
    [data.categories]
  );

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
        tasks: prev.tasks.map((task) =>
          task.id === taskId ? { ...task, completed: !task.completed } : task
        ),
      }));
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
      streak: data.profile.streak,
      categoryProgress,
      recentlyCompletedTopics,
      todaysTasks,
    };
  }, [data, categories]);

  const value = useMemo(
    () => ({
      data,
      categories,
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
      updateUsername,
      resetAllData,
    }),
    [
      data,
      categories,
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
      updateUsername,
      resetAllData,
    ]
  );

  return <DevTrackContext.Provider value={value}>{children}</DevTrackContext.Provider>;
}
