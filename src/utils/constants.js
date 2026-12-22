export const STORAGE_KEY = 'devtrack_app_data_v1';

export const LEARNING_CATEGORIES = [
  { id: 'python', name: 'Python', color: '#F5B718', shortLabel: 'Py' },
  { id: 'web-dev', name: 'Web Development', color: '#1D63F0', shortLabel: 'Web' },
  { id: 'java', name: 'Java', color: '#F06438', shortLabel: 'Jv' },
  { id: 'dsa', name: 'Data Structures & Algorithms', color: '#19C893', shortLabel: 'DSA' },
  { id: 'ml', name: 'Machine Learning', color: '#7C3AED', shortLabel: 'ML' },
];

// Mirrors the CHECK constraints in supabase/01_schema.sql and 07_phase5_features.sql, so
// over-long input is stopped in the form instead of failing at the database.
export const MAX_TITLE_LENGTH = 500; // tasks.title, goals.title, topics.title
export const MAX_CATEGORY_NAME_LENGTH = 200;
export const MAX_UNIT_LENGTH = 100; // goals.unit

export const NAV_ITEMS = [
  { label: 'Dashboard', path: '/', icon: 'LayoutDashboard' },
  { label: 'My Learning', path: '/learning', icon: 'BookOpen' },
  { label: 'Daily Tasks', path: '/tasks', icon: 'CheckSquare' },
  { label: 'Goals', path: '/goals', icon: 'Target' },
  { label: 'Calendar', path: '/calendar', icon: 'CalendarDays' },
  { label: 'Analytics', path: '/analytics', icon: 'BarChart3' },
  { label: 'Reports', path: '/reports', icon: 'FileBarChart2' },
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

// Phase 5: Dashboard personalization metadata and defaults
export const DASHBOARD_WIDGETS = [
  {
    id: 'overview',
    label: 'Profile & Stat Cards',
    description: 'Profile ring card, pastel summary tiles, and active track strip',
    column: 'main',
  },
  {
    id: 'chart',
    label: 'Focusing Activity Chart',
    description: 'Interactive multi-line learning hours chart',
    column: 'main',
  },
  {
    id: 'tasks',
    label: 'Today’s Tasks',
    description: 'Check off tasks directly from the dashboard',
    column: 'main',
  },
  {
    id: 'recent',
    label: 'Recently Completed',
    description: 'Latest completed learning topics',
    column: 'main',
  },
  {
    id: 'upcomingGoals',
    label: 'Upcoming Goals',
    description: 'Active goals ordered by due date',
    column: 'aside',
  },
  {
    id: 'areas',
    label: 'Developed Areas',
    description: 'Progress bars across your core technical tracks',
    column: 'aside',
  },
];

export const DASHBOARD_STAT_OPTIONS = [
  { id: 'completedTopicsCard', label: 'Completed Topics card', group: 'Summary tiles' },
  { id: 'pendingTasksCard', label: 'Pending Tasks card', group: 'Summary tiles' },
  { id: 'activeTracksStrip', label: 'Active Learning Tracks strip', group: 'Summary tiles' },
  { id: 'profileCard', label: 'Profile card', group: 'Profile & metrics' },
  { id: 'totalHours', label: 'Estimated hours pill', group: 'Profile & metrics' },
  { id: 'completedTopicsCount', label: 'Completed topics pill', group: 'Profile & metrics' },
  { id: 'streakPill', label: 'Streak days pill', group: 'Profile & metrics' },
  { id: 'goalSummaryStats', label: 'Goal status summary line', group: 'Right panel' },
];

export const DEFAULT_DASHBOARD_CONFIG = {
  mainOrder: ['overview', 'chart', 'tasks', 'recent'],
  asideOrder: ['upcomingGoals', 'areas'],
  hiddenWidgets: [],
  stats: {
    completedTopicsCard: true,
    pendingTasksCard: true,
    activeTracksStrip: true,
    profileCard: true,
    totalHours: true,
    completedTopicsCount: true,
    streakPill: true,
    goalSummaryStats: true,
  },
};

// Phase 5: In-app notification defaults
export const DEFAULT_NOTIFICATION_PREFS = {
  enabled: true,
  taskUpcoming: true,
  taskOverdue: true,
  goalUpcoming: true,
  goalOverdue: true,
  leadDays: 2,
};

export const NOTIFICATION_LEAD_OPTIONS = [1, 2, 3, 5, 7];
