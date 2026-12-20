export const STORAGE_KEY = 'devtrack_app_data_v1';

export const LEARNING_CATEGORIES = [
  { id: 'python', name: 'Python', color: '#F5B718', shortLabel: 'Py' },
  { id: 'web-dev', name: 'Web Development', color: '#1D63F0', shortLabel: 'Web' },
  { id: 'java', name: 'Java', color: '#F06438', shortLabel: 'Jv' },
  { id: 'dsa', name: 'Data Structures & Algorithms', color: '#19C893', shortLabel: 'DSA' },
  { id: 'ml', name: 'Machine Learning', color: '#7C3AED', shortLabel: 'ML' },
];

export const NAV_ITEMS = [
  { label: 'Dashboard', path: '/', icon: 'LayoutDashboard' },
  { label: 'My Learning', path: '/learning', icon: 'BookOpen' },
  { label: 'Daily Tasks', path: '/tasks', icon: 'CheckSquare' },
  { label: 'Goals', path: '/goals', icon: 'Target' },
  { label: 'Analytics', path: '/analytics', icon: 'BarChart3' },
  { label: 'Settings', path: '/settings', icon: 'Settings' },
];

export const CATEGORY_COLORS = [
  '#1D63F0',
  '#F5B718',
  '#F06438',
  '#19C893',
  '#7C3AED',
  '#EC4899',
  '#06B6D4',
  '#6366F1',
];

export const TASK_PRIORITIES = [
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
];

// Values intentionally match the capitalized `timeframe` strings already stored on goals
export const GOAL_TIMEFRAMES = [
  { value: 'Weekly', label: 'Weekly' },
  { value: 'Monthly', label: 'Monthly' },
];

export const CHART_RANGES = [
  { value: 'week', label: 'Last week' },
  { value: 'month', label: 'Last month' },
  { value: 'quarter', label: 'Last 3 months' },
];
