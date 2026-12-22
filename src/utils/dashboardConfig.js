import {
  DASHBOARD_WIDGETS,
  DEFAULT_DASHBOARD_CONFIG,
  DEFAULT_NOTIFICATION_PREFS,
} from './constants.js';

const MAIN_IDS = DASHBOARD_WIDGETS.filter((w) => w.column === 'main').map((w) => w.id);
const ASIDE_IDS = DASHBOARD_WIDGETS.filter((w) => w.column === 'aside').map((w) => w.id);
const ALL_IDS = new Set([...MAIN_IDS, ...ASIDE_IDS]);

function normalizeOrder(saved, defaults) {
  const valid = Array.isArray(saved)
    ? saved.filter((id, idx) => defaults.includes(id) && saved.indexOf(id) === idx)
    : [];
  const missing = defaults.filter((id) => !valid.includes(id));
  return [...valid, ...missing];
}

export function normalizeDashboardConfig(raw) {
  const input = raw && typeof raw === 'object' ? raw : {};
  const rawStats = input.stats && typeof input.stats === 'object' ? input.stats : {};
  const stats = Object.fromEntries(
    Object.entries(DEFAULT_DASHBOARD_CONFIG.stats).map(([key, fallback]) => [
      key,
      typeof rawStats[key] === 'boolean' ? rawStats[key] : fallback,
    ])
  );

  const hiddenWidgets = Array.isArray(input.hiddenWidgets)
    ? [...new Set(input.hiddenWidgets.filter((id) => ALL_IDS.has(id)))]
    : [];

  return {
    mainOrder: normalizeOrder(input.mainOrder, MAIN_IDS),
    asideOrder: normalizeOrder(input.asideOrder, ASIDE_IDS),
    hiddenWidgets,
    stats,
  };
}

export function normalizeNotificationPrefs(raw) {
  const input = raw && typeof raw === 'object' ? raw : {};
  const leadRaw = Number(input.leadDays);
  const leadDays = Number.isInteger(leadRaw) && leadRaw >= 1 && leadRaw <= 14
    ? leadRaw
    : DEFAULT_NOTIFICATION_PREFS.leadDays;

  return {
    enabled: typeof input.enabled === 'boolean' ? input.enabled : DEFAULT_NOTIFICATION_PREFS.enabled,
    taskUpcoming:
      typeof input.taskUpcoming === 'boolean'
        ? input.taskUpcoming
        : DEFAULT_NOTIFICATION_PREFS.taskUpcoming,
    taskOverdue:
      typeof input.taskOverdue === 'boolean'
        ? input.taskOverdue
        : DEFAULT_NOTIFICATION_PREFS.taskOverdue,
    goalUpcoming:
      typeof input.goalUpcoming === 'boolean'
        ? input.goalUpcoming
        : DEFAULT_NOTIFICATION_PREFS.goalUpcoming,
    goalOverdue:
      typeof input.goalOverdue === 'boolean'
        ? input.goalOverdue
        : DEFAULT_NOTIFICATION_PREFS.goalOverdue,
    leadDays,
  };
}

export function moveWidgetOrder(order, widgetId, direction) {
  const index = order.indexOf(widgetId);
  if (index === -1) return order;
  const target = index + direction;
  if (target < 0 || target >= order.length) return order;
  const next = [...order];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}
