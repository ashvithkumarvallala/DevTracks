// Database rows (snake_case) <-> app objects (camelCase). IDs are passed through unchanged.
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
  id: r.id, title: r.title, category: r.category, priority: r.priority, completed: r.completed,
  completedAt: r.completed_at, createdAt: r.created_at, importOrder: r.import_order ?? null,
});

export const fromGoal = (r) => ({
  id: r.id, title: r.title, timeframe: r.timeframe, target: r.target, current: r.current,
  unit: r.unit, dueDate: r.due_date ?? '', dueTime: r.due_time ?? '', createdAt: r.created_at,
  importOrder: r.import_order ?? null,
});

const COLUMNS = {
  categoryId: 'category_id', completedAt: 'completed_at', createdAt: 'created_at',
  dueDate: 'due_date', dueTime: 'due_time', shortLabel: 'short_label', sortOrder: 'sort_order',
};

// Converts only the keys that are present, so partial updates stay partial.
export function toRow(fields) {
  return Object.fromEntries(
    Object.entries(fields)
      .filter(([key, value]) => key !== 'importOrder' && value !== undefined)
      .map(([key, value]) => [COLUMNS[key] ?? key, value])
  );
}
