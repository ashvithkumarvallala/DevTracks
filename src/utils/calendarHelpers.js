import { addLocalDays, getDayDiffFromToday, startOfLocalDay, toDateInputValue } from './dateHelpers.js';

function isGoalCompleted(goal) {
  const target = Number(goal.target);
  const current = Number(goal.current);
  return target > 0 && current >= target;
}

function getGoalPercentage(goal) {
  const target = Number(goal.target);
  if (!(target > 0)) return 0;
  return Math.max(0, Math.min(100, Math.round(((Number(goal.current) || 0) / target) * 100)));
}

// Unified calendar items built directly from real tasks and goals (no duplicate records).
// Each item appears on its scheduledDate (if set), otherwise its dueDate.
export function buildCalendarEvents({ tasks = [], goals = [], now = new Date() }) {
  const events = [];

  tasks.forEach((task) => {
    const primaryIso = task.scheduledDate || task.dueDate;
    const dateKey = toDateInputValue(primaryIso);
    if (!dateKey) return;

    const overdueSource = task.dueDate || task.scheduledDate;
    const diff = getDayDiffFromToday(overdueSource, now);
    const status = task.completed ? 'completed' : diff !== null && diff < 0 ? 'overdue' : 'pending';
    const dueKey = toDateInputValue(task.dueDate);
    const scheduledKey = toDateInputValue(task.scheduledDate);

    events.push({
      id: `task:${task.id}`,
      entityType: 'task',
      entityId: task.id,
      title: task.title,
      dateKey,
      dueDate: task.dueDate || '',
      scheduledDate: task.scheduledDate || '',
      dueTime: task.dueTime || '',
      dateRole: dueKey && scheduledKey && dueKey !== scheduledKey ? 'scheduled' : dueKey ? 'due' : 'scheduled',
      status,
      priority: task.priority,
      category: task.category,
      completed: Boolean(task.completed),
      raw: task,
    });
  });

  goals.forEach((goal) => {
    const primaryIso = goal.scheduledDate || goal.dueDate;
    const dateKey = toDateInputValue(primaryIso);
    if (!dateKey) return;

    const completed = isGoalCompleted(goal);
    const diff = getDayDiffFromToday(goal.dueDate || goal.scheduledDate, now);
    const status = completed ? 'completed' : diff !== null && diff < 0 ? 'overdue' : 'pending';
    const dueKey = toDateInputValue(goal.dueDate);
    const scheduledKey = toDateInputValue(goal.scheduledDate);

    events.push({
      id: `goal:${goal.id}`,
      entityType: 'goal',
      entityId: goal.id,
      title: goal.title,
      dateKey,
      dueDate: goal.dueDate || '',
      scheduledDate: goal.scheduledDate || '',
      dueTime: goal.dueTime || '',
      dateRole: dueKey && scheduledKey && dueKey !== scheduledKey ? 'scheduled' : dueKey ? 'due' : 'scheduled',
      status,
      timeframe: goal.timeframe,
      current: Number(goal.current) || 0,
      target: Number(goal.target) || 0,
      unit: goal.unit || 'items',
      percentage: getGoalPercentage(goal),
      completed,
      raw: goal,
    });
  });

  const statusRank = { overdue: 0, pending: 1, completed: 2 };
  return events.sort((a, b) => {
    if (a.dateKey !== b.dateKey) return a.dateKey.localeCompare(b.dateKey);
    const rankDiff = (statusRank[a.status] ?? 9) - (statusRank[b.status] ?? 9);
    if (rankDiff !== 0) return rankDiff;
    return a.title.localeCompare(b.title);
  });
}

export function getMonthGrid(anchorDate, today = new Date()) {
  const year = anchorDate.getFullYear();
  const month = anchorDate.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const startOffset = firstOfMonth.getDay(); // Sunday = 0
  const gridStart = addLocalDays(firstOfMonth, -startOffset);
  const todayKey = toDateInputValue(today.toISOString());

  const lastOfMonth = new Date(year, month + 1, 0);
  const totalDaysNeeded = startOffset + lastOfMonth.getDate();
  const cellCount = totalDaysNeeded <= 35 ? 35 : 42;

  return Array.from({ length: cellCount }, (_, index) => {
    const date = addLocalDays(gridStart, index);
    const dateKey = toDateInputValue(date.toISOString());
    return {
      date,
      dateKey,
      dayNumber: date.getDate(),
      isCurrentMonth: date.getMonth() === month,
      isToday: dateKey === todayKey,
    };
  });
}

export function getWeekDays(anchorDate, today = new Date()) {
  const start = startOfLocalDay(anchorDate);
  const sunday = addLocalDays(start, -start.getDay());
  const todayKey = toDateInputValue(today.toISOString());

  return Array.from({ length: 7 }, (_, index) => {
    const date = addLocalDays(sunday, index);
    const dateKey = toDateInputValue(date.toISOString());
    return {
      date,
      dateKey,
      dayNumber: date.getDate(),
      weekday: date.toLocaleDateString('en-US', { weekday: 'short' }),
      monthLabel: date.toLocaleDateString('en-US', { month: 'short' }),
      isToday: dateKey === todayKey,
    };
  });
}

export function shiftCalendarDate(anchorDate, view, delta) {
  const base = startOfLocalDay(anchorDate);
  if (view === 'month') {
    return new Date(base.getFullYear(), base.getMonth() + delta, 1);
  }
  if (view === 'week') {
    return addLocalDays(base, delta * 7);
  }
  return addLocalDays(base, delta);
}

export function formatCalendarPeriod(anchorDate, view) {
  if (view === 'month') {
    return anchorDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }
  if (view === 'week') {
    const days = getWeekDays(anchorDate);
    const first = days[0].date;
    const last = days[6].date;
    if (first.getMonth() === last.getMonth()) {
      return `${first.toLocaleDateString('en-US', { month: 'long' })} ${first.getDate()} – ${last.getDate()}, ${last.getFullYear()}`;
    }
    return `${first.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${last.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
  }
  return anchorDate.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}
