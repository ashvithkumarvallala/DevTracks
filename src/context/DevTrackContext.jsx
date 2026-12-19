import { createContext, useEffect, useMemo, useState, useCallback } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { INITIAL_STATE } from '../utils/seedData';
import { LEARNING_CATEGORIES } from '../utils/constants';
import { clearStorage } from '../utils/storage';
import { isToday } from '../utils/dateHelpers';

export const DevTrackContext = createContext(null);

export function DevTrackProvider({ children }) {
  const [data, setData] = useLocalStorage(INITIAL_STATE);
  const [searchQuery, setSearchQuery] = useState('');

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

    const categoryProgress = LEARNING_CATEGORIES.map((category) => {
      const items = data.topics.filter((t) => t.categoryId === category.id);
      const done = items.filter((t) => t.completed).length;
      const percentage = items.length ? Math.round((done / items.length) * 100) : 0;
      return {
        ...category,
        total: items.length,
        completed: done,
        percentage,
      };
    });

    const recentlyCompletedTopics = [...data.topics]
      .filter((t) => t.completed && t.completedAt)
      .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt))
      .slice(0, 4)
      .map((topic) => {
        const category = LEARNING_CATEGORIES.find((c) => c.id === topic.categoryId);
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
      overallProgress,
      totalTasks,
      completedTasks,
      pendingTasks,
      taskCompletionRate,
      prioritizedRate,
      additionalRate,
      totalHours: completedHours || data.profile.totalHours,
      streak: data.profile.streak,
      categoryProgress,
      recentlyCompletedTopics,
      todaysTasks,
    };
  }, [data]);

  const value = useMemo(
    () => ({
      data,
      stats,
      searchQuery,
      setSearchQuery,
      toggleTheme,
      toggleTask,
      toggleTopic,
      updateUsername,
      resetAllData,
    }),
    [data, stats, searchQuery, toggleTheme, toggleTask, toggleTopic, updateUsername, resetAllData]
  );

  return <DevTrackContext.Provider value={value}>{children}</DevTrackContext.Provider>;
}
