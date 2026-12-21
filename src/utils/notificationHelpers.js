import { formatShortDate, getDayDiffFromToday, toDateInputValue } from './dateHelpers.js';

function isGoalCompleted(goal) {
  const target = Number(goal.target);
  const current = Number(goal.current);
  return target > 0 && current >= target;
}

function makeNotificationId(dedupeKey) {
  return `notif-${dedupeKey.replace(/[^a-zA-Z0-9_-]/g, '_')}`.slice(0, 180);
}

function describeDayDiff(diff) {
  if (diff === 0) return 'due today';
  if (diff === 1) return 'due tomorrow';
  if (diff > 1) return `due in ${diff} days`;
  const daysLate = Math.abs(diff);
  return `${daysLate} ${daysLate === 1 ? 'day' : 'days'} overdue`;
}

// Pure reminder generator. Uses deterministic `dedupeKey` tied to entity + due date so
// refreshing the page or signing in on another device never creates duplicate reminders.
export function buildReminderCandidates({
  tasks = [],
  goals = [],
  prefs,
  now = new Date(),
}) {
  if (!prefs?.enabled) return [];
  const leadDays = Number.isInteger(prefs.leadDays) ? prefs.leadDays : 2;
  const createdAt = now.toISOString();
  const candidates = [];

  tasks.forEach((task) => {
    if (!task || task.completed || !task.dueDate) return;
    const dueKey = toDateInputValue(task.dueDate);
    if (!dueKey) return;
    const diff = getDayDiffFromToday(task.dueDate, now);
    if (diff === null) return;

    if (diff < 0 && prefs.taskOverdue) {
      const dedupeKey = `task_overdue:${task.id}:${dueKey}`;
      candidates.push({
        id: makeNotificationId(dedupeKey),
        dedupeKey,
        type: 'task_overdue',
        title: `Overdue task: ${task.title}`,
        message: `${task.category} · ${describeDayDiff(diff)} (${formatShortDate(task.dueDate)})`,
        entityType: 'task',
        entityId: task.id,
        link: '/calendar',
        isRead: false,
        readAt: null,
        dueDate: task.dueDate,
        createdAt,
      });
    } else if (diff >= 0 && diff <= leadDays && prefs.taskUpcoming) {
      const dedupeKey = `task_upcoming:${task.id}:${dueKey}`;
      candidates.push({
        id: makeNotificationId(dedupeKey),
        dedupeKey,
        type: 'task_upcoming',
        title: `Upcoming task: ${task.title}`,
        message: `${task.category} · ${describeDayDiff(diff)}${task.dueTime ? ` at ${task.dueTime}` : ''}`,
        entityType: 'task',
        entityId: task.id,
        link: '/calendar',
        isRead: false,
        readAt: null,
        dueDate: task.dueDate,
        createdAt,
      });
    }
  });

  goals.forEach((goal) => {
    if (!goal || isGoalCompleted(goal) || !goal.dueDate) return;
    const dueKey = toDateInputValue(goal.dueDate);
    if (!dueKey) return;
    const diff = getDayDiffFromToday(goal.dueDate, now);
    if (diff === null) return;

    if (diff < 0 && prefs.goalOverdue) {
      const dedupeKey = `goal_overdue:${goal.id}:${dueKey}`;
      candidates.push({
        id: makeNotificationId(dedupeKey),
        dedupeKey,
        type: 'goal_overdue',
        title: `Overdue goal: ${goal.title}`,
        message: `${goal.current}/${goal.target} ${goal.unit} · ${describeDayDiff(diff)}`,
        entityType: 'goal',
        entityId: goal.id,
        link: '/goals',
        isRead: false,
        readAt: null,
        dueDate: goal.dueDate,
        createdAt,
      });
    } else if (diff >= 0 && diff <= leadDays && prefs.goalUpcoming) {
      const dedupeKey = `goal_upcoming:${goal.id}:${dueKey}`;
      candidates.push({
        id: makeNotificationId(dedupeKey),
        dedupeKey,
        type: 'goal_upcoming',
        title: `Goal deadline: ${goal.title}`,
        message: `${goal.current}/${goal.target} ${goal.unit} · ${describeDayDiff(diff)}`,
        entityType: 'goal',
        entityId: goal.id,
        link: '/goals',
        isRead: false,
        readAt: null,
        dueDate: goal.dueDate,
        createdAt,
      });
    }
  });

  return candidates;
}
