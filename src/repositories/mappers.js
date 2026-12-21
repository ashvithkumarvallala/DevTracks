// Database rows (snake_case) <-> app objects (camelCase). IDs are passed through unchanged.
import { normalizeDashboardConfig, normalizeNotificationPrefs } from '../utils/dashboardConfig.js';

export const fromProfile = (row) => ({
  profile: { name: row?.name || 'Developer', role: row?.role || 'Developer' },
  preferences: { theme: row?.theme === 'dark' ? 'dark' : 'light' },
});

export const fromCategory = (r) => ({
  id: r.id, name: r.name, color: r.color, shortLabel: r.short_label, sortOrder: r.sort_order,
});

export const fromTopic = (r) => ({
  id: r.id, categoryId: r.category_id, title: r.title, completed: r.completed,
  hours: Number(r.hours), completedAt: r.completed_at, createdAt: r.created_at,
  importOrder: r.import_order ?? null,
});

export const fromTask = (r) => ({
  id: r.id,
  title: r.title,
  category: r.category,
  priority: r.priority,
  completed: r.completed,
  completedAt: r.completed_at,
  createdAt: r.created_at,
  dueDate: r.due_date ?? '',
  dueTime: r.due_time ?? '',
  scheduledDate: r.scheduled_date ?? '',
  importOrder: r.import_order ?? null,
});

export const fromGoal = (r) => ({
  id: r.id,
  title: r.title,
  timeframe: r.timeframe,
  target: r.target,
  current: r.current,
  unit: r.unit,
  dueDate: r.due_date ?? '',
  dueTime: r.due_time ?? '',
  scheduledDate: r.scheduled_date ?? '',
  createdAt: r.created_at,
  importOrder: r.import_order ?? null,
});

export const fromNotification = (r) => ({
  id: r.id,
  dedupeKey: r.dedupe_key,
  type: r.type,
  title: r.title,
  message: r.message ?? '',
  entityType: r.entity_type ?? null,
  entityId: r.entity_id ?? null,
  link: r.link ?? '/',
  isRead: Boolean(r.is_read),
  readAt: r.read_at ?? null,
  dueDate: r.due_date ?? '',
  createdAt: r.created_at,
});

export const fromUserPreferences = (row) => ({
  dashboardConfig: normalizeDashboardConfig(row?.dashboard_config),
  notificationPrefs: normalizeNotificationPrefs(row?.notification_prefs),
});

const COLUMNS = {
  categoryId: 'category_id',
  completedAt: 'completed_at',
  createdAt: 'created_at',
  dueDate: 'due_date',
  dueTime: 'due_time',
  scheduledDate: 'scheduled_date',
  shortLabel: 'short_label',
  sortOrder: 'sort_order',
  dedupeKey: 'dedupe_key',
  entityType: 'entity_type',
  entityId: 'entity_id',
  isRead: 'is_read',
  readAt: 'read_at',
};

// Converts only the keys that are present, so partial updates stay partial.
export function toRow(fields) {
  return Object.fromEntries(
    Object.entries(fields)
      .filter(([key, value]) => key !== 'importOrder' && value !== undefined)
      .map(([key, value]) => [COLUMNS[key] ?? key, value])
  );
}
