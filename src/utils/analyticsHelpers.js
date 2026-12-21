// Pure calculation helpers for the Analytics page.
// Everything here is derived from data already stored in the app (topics, tasks, categories).
// Nothing is estimated or back-filled: a completed topic with no usable completion date is
// excluded from the trend and reported in the data notes instead.
import { TASK_PRIORITIES } from './constants';

const DAY_MS = 24 * 60 * 60 * 1000;

// Trend ranges. Keys match the values in CHART_RANGES (constants.js).
//  - week:    7 daily bars
//  - month:  30 daily bars
//  - quarter: 13 weekly bars (91 days, rolling, ending today)
export const RANGE_CONFIG = {
  week: { days: 7, bucketDays: 1, description: 'Last 7 days · daily bars' },
  month: { days: 30, bucketDays: 1, description: 'Last 30 days · daily bars' },
  quarter: { days: 91, bucketDays: 7, description: 'Last 13 weeks · weekly bars' },
};

export const UNCATEGORIZED_ID = '__uncategorized';

const CATEGORY_DISPLAY_LABELS = {
  python: 'Python',
  'web-dev': 'Web Dev',
  java: 'Java',
  dsa: 'DSA',
  ml: 'ML',
};

const asArray = (value) => (Array.isArray(value) ? value : []);
const round1 = (value) => Math.round(value * 10) / 10;

// Estimated hours must be a positive finite number; anything else counts as 0
function toHours(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function toValidDate(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  if (value === '') return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function startOfLocalDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date, amount) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
}

// Whole-day index of a LOCAL calendar day (immune to DST shifts and timezone offsets)
function dayNumber(date) {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS);
}

function formatDate(date, options) {
  return date.toLocaleDateString('en-US', options);
}

// Calendar-day number of a completed topic's completion date, or null when the topic is
// not completed, has no valid date, or is dated in the future.
function getCompletionDay(topic, todayNumber) {
  if (!topic || !topic.completed) return null;
  const date = toValidDate(topic.completedAt);
  if (!date) return null;
  const day = dayNumber(date);
  return day > todayNumber ? null : day;
}

export const pluralize = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

export const formatHours = (hours) => `${round1(hours)}h`;

// Known tracks get compact labels; custom categories are truncated with an ellipsis
export function formatCategoryLabel(category, maxLength = 14) {
  const known = CATEGORY_DISPLAY_LABELS[category?.id];
  const name = String(known || category?.name || 'Untitled');
  return name.length > maxLength ? `${name.slice(0, maxLength - 1).trimEnd()}…` : name;
}

export function buildTopicStatus(completed, pending) {
  const done = Math.max(0, Number(completed) || 0);
  const open = Math.max(0, Number(pending) || 0);
  const total = done + open;
  const share = (count) => (total ? Math.round((count / total) * 100) : 0);

  return {
    total,
    completed: done,
    pending: open,
    percentage: share(done),
    slices: [
      {
        name: 'Completed',
        value: done,
        color: 'var(--accent-emerald)',
        tooltipRows: [
          { label: 'Completed', value: pluralize(done, 'topic'), color: 'var(--accent-emerald)' },
          { label: 'Share of topics', value: `${share(done)}%` },
        ],
      },
      {
        name: 'Pending',
        value: open,
        color: 'var(--accent-amber)',
        tooltipRows: [
          { label: 'Pending', value: pluralize(open, 'topic'), color: 'var(--accent-amber)' },
          { label: 'Share of topics', value: `${share(open)}%` },
        ],
      },
    ],
  };
}

export function buildCategoryProgress(categoryProgress) {
  return asArray(categoryProgress).map((category) => {
    const total = Number(category.total) || 0;
    const completed = Number(category.completed) || 0;
    const percentage = Math.max(0, Math.min(100, Number(category.percentage) || 0));
    return {
      id: category.id,
      name: category.name,
      color: category.color,
      label: formatCategoryLabel(category, 16),
      completed,
      total,
      percentage,
      tooltipTitle: category.name,
      tooltipRows:
        total === 0
          ? [{ label: 'Topics', value: 'No topics yet' }]
          : [
              {
                label: 'Completed',
                value: `${completed} of ${pluralize(total, 'topic')}`,
                color: category.color,
              },
              { label: 'Progress', value: `${percentage}%` },
            ],
    };
  });
}

// Estimated hours only: the sum of the hours entered on each topic, split by completion status
export function buildCategoryHours(categoryProgress) {
  return asArray(categoryProgress).map((category) => {
    let completedHours = 0;
    let remainingHours = 0;
    asArray(category.topics).forEach((topic) => {
      if (topic.completed) completedHours += toHours(topic.hours);
      else remainingHours += toHours(topic.hours);
    });
    completedHours = round1(completedHours);
    remainingHours = round1(remainingHours);
    const totalHours = round1(completedHours + remainingHours);

    return {
      id: category.id,
      name: category.name,
      color: category.color,
      label: formatCategoryLabel(category, 9),
      completedHours,
      remainingHours,
      totalHours,
      tooltipTitle: category.name,
      tooltipRows: [
        { label: 'Completed (est.)', value: formatHours(completedHours), color: category.color },
        {
          label: 'Remaining (est.)',
          value: formatHours(remainingHours),
          color: category.color,
          opacity: 0.35,
        },
        { label: 'Total (est.)', value: formatHours(totalHours) },
      ],
    };
  });
}

export function buildPriorityBreakdown(tasks) {
  const list = asArray(tasks);
  const rows = TASK_PRIORITIES.map((priority) => {
    const items = list.filter((task) => task && task.priority === priority.value);
    const completed = items.filter((task) => task.completed).length;
    const pending = items.length - completed;
    const rate = items.length ? Math.round((completed / items.length) * 100) : 0;
    return {
      key: priority.value,
      label: priority.label,
      completed,
      pending,
      total: items.length,
      rate,
      tooltipTitle: `${priority.label} priority`,
      tooltipRows:
        items.length === 0
          ? [{ label: 'Tasks', value: 'No tasks yet' }]
          : [
              { label: 'Completed', value: String(completed), color: 'var(--accent-emerald)' },
              { label: 'Pending', value: String(pending), color: 'var(--accent-amber)' },
              { label: 'Completion rate', value: `${rate}%` },
            ],
    };
  });

  const total = rows.reduce((sum, row) => sum + row.total, 0);
  const completed = rows.reduce((sum, row) => sum + row.completed, 0);
  return { rows, total, completed, unclassified: list.length - total };
}

// Completed-topic trend, bucketed by LOCAL calendar day of `completedAt`.
// metric: 'hours' (estimated hours of completed topics) | 'topics' (number completed).
export function buildTrendData({
  topics,
  categories,
  range = 'month',
  metric = 'hours',
  now = new Date(),
}) {
  const config = RANGE_CONFIG[range] || RANGE_CONFIG.month;
  const safeCategories = asArray(categories);
  const today = startOfLocalDay(now);
  const todayNumber = dayNumber(today);
  const startNumber = todayNumber - (config.days - 1);
  const firstDay = addDays(today, -(config.days - 1));
  const bucketCount = Math.ceil(config.days / config.bucketDays);
  const isTopicMetric = metric === 'topics';

  const dated = asArray(topics)
    .map((topic) => ({ topic, day: getCompletionDay(topic, todayNumber) }))
    .filter((entry) => entry.day !== null);

  const knownIds = new Set(safeCategories.map((category) => category.id));
  const series = safeCategories.map((category, index) => ({
    id: category.id,
    key: `s${index}`,
    name: category.name,
    color: category.color,
  }));
  if (dated.some((entry) => !knownIds.has(entry.topic.categoryId))) {
    series.push({
      id: UNCATEGORIZED_ID,
      key: `s${series.length}`,
      name: 'Uncategorized',
      color: 'var(--text-muted)',
    });
  }
  const keyById = new Map(series.map((item) => [item.id, item.key]));
  const fallbackKey = keyById.get(UNCATEGORIZED_ID);

  const rows = Array.from({ length: bucketCount }, (_, index) => {
    const first = addDays(firstDay, index * config.bucketDays);
    const last = addDays(first, config.bucketDays - 1);
    const isDaily = config.bucketDays === 1;
    const row = {
      key: `b${index}`,
      label:
        isDaily && config.days <= 7
          ? formatDate(first, { weekday: 'short' })
          : formatDate(first, { month: 'short', day: 'numeric' }),
      fullLabel: isDaily
        ? formatDate(first, { weekday: 'short', month: 'short', day: 'numeric' })
        : `${formatDate(first, { month: 'short', day: 'numeric' })} – ${formatDate(last, {
            month: 'short',
            day: 'numeric',
          })}`,
      total: 0,
    };
    series.forEach((item) => {
      row[item.key] = 0;
    });
    return row;
  });

  let rangeTopics = 0;
  let rangeHours = 0;

  dated.forEach(({ topic, day }) => {
    const offset = day - startNumber;
    if (offset < 0 || offset >= config.days) return;
    const row = rows[Math.floor(offset / config.bucketDays)];
    const seriesKey = keyById.get(topic.categoryId) || fallbackKey;
    const hours = toHours(topic.hours);
    const value = isTopicMetric ? 1 : hours;
    row[seriesKey] += value;
    row.total += value;
    rangeTopics += 1;
    rangeHours += hours;
  });

  rows.forEach((row) => {
    series.forEach((item) => {
      row[item.key] = round1(row[item.key]);
    });
    row.total = round1(row.total);
  });

  const rangeTotal = isTopicMetric ? rangeTopics : round1(rangeHours);
  const peak = rows.reduce((best, row) => (row.total > (best?.total ?? 0) ? row : best), null);

  return {
    rows,
    series,
    rangeTopics,
    rangeHours: round1(rangeHours),
    rangeTotal,
    peak: peak ? { label: peak.fullLabel, total: peak.total } : null,
    datedCompletedCount: dated.length,
  };
}

// Counts of records that cannot be shown accurately, so the page can say so instead of guessing
export function getDataNotes({ topics, categories, tasks, now = new Date() }) {
  const todayNumber = dayNumber(startOfLocalDay(now));
  const knownIds = new Set(asArray(categories).map((category) => category.id));
  const topicList = asArray(topics);

  return {
    undatedCompletedTopics: topicList.filter(
      (topic) => topic && topic.completed && getCompletionDay(topic, todayNumber) === null
    ).length,
    uncategorizedTopics: topicList.filter((topic) => topic && !knownIds.has(topic.categoryId))
      .length,
    unclassifiedTasks: asArray(tasks).filter(
      (task) => !task || !TASK_PRIORITIES.some((p) => p.value === task.priority)
    ).length,
  };
}

// Dashboard "Focusing" chart: estimated hours of completed topics, by completion date.
const ACTIVITY_GROUPS = { python: 'coding', java: 'coding', 'web-dev': 'web', dsa: 'dsa', ml: 'ml' };

export function buildActivity(topics, todayKey) {
  const now = todayKey ? new Date(`${todayKey}T12:00:00`) : new Date();
  const categories = [...new Set(asArray(topics).map((t) => t.categoryId))].map((id) => ({ id, name: id }));
  return Object.fromEntries(
    Object.keys(RANGE_CONFIG).map((range) => {
      const trend = buildTrendData({ topics, categories, range, metric: 'hours', now });
      const rows = trend.rows.map((row) => {
        const point = { period: row.label, coding: 0, web: 0, dsa: 0, ml: 0, other: 0 };
        trend.series.forEach((series) => {
          const group = ACTIVITY_GROUPS[series.id] || 'other';
          point[group] = round1(point[group] + row[series.key]);
        });
        return point;
      });
      return [range, rows];
    })
  );
}
