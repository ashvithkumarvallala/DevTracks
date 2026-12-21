import { addLocalDays, getDayDiffFromToday, startOfLocalDay, toDateInputValue } from './dateHelpers.js';

const round1 = (v) => Math.round(v * 10) / 10;

function isGoalCompleted(goal) {
  const target = Number(goal.target);
  return target > 0 && Number(goal.current) >= target;
}

function getGoalPercentage(goal) {
  const target = Number(goal.target);
  if (!(target > 0)) return 0;
  return Math.max(0, Math.min(100, Math.round(((Number(goal.current) || 0) / target) * 100)));
}

export function getPresetDateRange(period, now = new Date()) {
  const today = startOfLocalDay(now);
  if (period === 'daily') {
    const key = toDateInputValue(today.toISOString());
    return { startKey: key, endKey: key, label: 'Today' };
  }
  if (period === 'weekly') {
    const start = addLocalDays(today, -6);
    return {
      startKey: toDateInputValue(start.toISOString()),
      endKey: toDateInputValue(today.toISOString()),
      label: 'Last 7 days',
    };
  }
  const start = addLocalDays(today, -29);
  return {
    startKey: toDateInputValue(start.toISOString()),
    endKey: toDateInputValue(today.toISOString()),
    label: 'Last 30 days',
  };
}

function parseKeyToLocalDate(key) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key || '');
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day);
  return date.getFullYear() === year && date.getMonth() === month && date.getDate() === day
    ? date
    : null;
}

function inKeyRange(dateKey, startKey, endKey) {
  return Boolean(dateKey) && dateKey >= startKey && dateKey <= endKey;
}

// Pure productivity report builder using strictly real user data from Supabase.
// No synthetic/sample numbers are ever invented.
export function buildProductivityReport({
  tasks = [],
  goals = [],
  topics = [],
  categories = [],
  startKey,
  endKey,
  now = new Date(),
}) {
  const startDate = parseKeyToLocalDate(startKey);
  const endDate = parseKeyToLocalDate(endKey);
  if (!startDate || !endDate || startDate > endDate) {
    return { valid: false, error: 'Please select a valid date range.' };
  }

  // Tasks created & completed in range
  const tasksCreatedList = [];
  const tasksCompletedList = [];
  let undatedCompletedTasks = 0;

  tasks.forEach((task) => {
    const createdKey = toDateInputValue(task.createdAt);
    if (inKeyRange(createdKey, startKey, endKey)) {
      tasksCreatedList.push(task);
    }
    if (task.completed) {
      const completedKey = toDateInputValue(task.completedAt);
      if (!completedKey) undatedCompletedTasks += 1;
      else if (inKeyRange(completedKey, startKey, endKey)) {
        tasksCompletedList.push(task);
      }
    }
  });

  const overdueOpenTasks = tasks.filter(
    (t) => !t.completed && t.dueDate && getDayDiffFromToday(t.dueDate, now) < 0
  ).length;

  // Overall & range completion rate (if tasks were created in range, rate = created & completed / created;
  // also report overall completion rate for honesty when completions come from older tasks).
  const createdAndDone = tasksCreatedList.filter((t) => t.completed).length;
  const rangeCompletionRate = tasksCreatedList.length
    ? Math.round((createdAndDone / tasksCreatedList.length) * 100)
    : tasks.length
      ? Math.round((tasks.filter((t) => t.completed).length / tasks.length) * 100)
      : 0;
  const overallTaskRate = tasks.length
    ? Math.round((tasks.filter((t) => t.completed).length / tasks.length) * 100)
    : 0;

  // Learning topics completed in range
  const topicsCompletedList = [];
  let undatedCompletedTopics = 0;
  let rangeTopicHours = 0;

  topics.forEach((topic) => {
    if (!topic.completed) return;
    const completedKey = toDateInputValue(topic.completedAt);
    if (!completedKey) {
      undatedCompletedTopics += 1;
      return;
    }
    if (inKeyRange(completedKey, startKey, endKey)) {
      topicsCompletedList.push(topic);
      rangeTopicHours += Number(topic.hours) > 0 ? Number(topic.hours) : 0;
    }
  });

  // Goal progress (snapshot + goals due in selected range)
  const completedGoals = goals.filter(isGoalCompleted).length;
  const overdueGoals = goals.filter(
    (g) => !isGoalCompleted(g) && g.dueDate && getDayDiffFromToday(g.dueDate, now) < 0
  ).length;
  const avgGoalProgress = goals.length
    ? Math.round(goals.reduce((sum, g) => sum + getGoalPercentage(g), 0) / goals.length)
    : 0;
  const goalsDueInRange = goals.filter((g) => inKeyRange(toDateInputValue(g.dueDate), startKey, endKey));

  const goalChartRows = goals.slice(0, 8).map((goal) => ({
    name: goal.title.length > 22 ? `${goal.title.slice(0, 21).trimEnd()}…` : goal.title,
    fullTitle: goal.title,
    percentage: getGoalPercentage(goal),
    current: Number(goal.current) || 0,
    target: Number(goal.target) || 0,
    unit: goal.unit || 'items',
    status: isGoalCompleted(goal)
      ? 'completed'
      : goal.dueDate && getDayDiffFromToday(goal.dueDate, now) < 0
        ? 'overdue'
        : 'active',
  }));

  // Daily trend rows across [startDate, endDate] (auto-bucket by week if range > 31 days)
  const daySpan = Math.round((endDate - startDate) / (24 * 60 * 60 * 1000)) + 1;
  const bucketSize = daySpan > 31 ? 7 : 1;
  const bucketCount = Math.ceil(daySpan / bucketSize);

  const trendMap = Array.from({ length: bucketCount }, (_, idx) => {
    const bucketStart = addLocalDays(startDate, idx * bucketSize);
    const rawEnd = addLocalDays(bucketStart, bucketSize - 1);
    const bucketEnd = rawEnd > endDate ? endDate : rawEnd;
    const label =
      bucketSize === 1
        ? daySpan <= 7
          ? bucketStart.toLocaleDateString('en-US', { weekday: 'short' })
          : bucketStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        : bucketStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const fullLabel =
      bucketSize === 1
        ? bucketStart.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
        : `${bucketStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${bucketEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;

    return {
      key: `r-${idx}`,
      startKey: toDateInputValue(bucketStart.toISOString()),
      endKey: toDateInputValue(bucketEnd.toISOString()),
      label,
      fullLabel,
      tasksCreated: 0,
      tasksCompleted: 0,
      topicsCompleted: 0,
      topicHours: 0,
    };
  });

  const findBucket = (dateKey) =>
    trendMap.find((b) => dateKey >= b.startKey && dateKey <= b.endKey);

  tasksCreatedList.forEach((task) => {
    const bucket = findBucket(toDateInputValue(task.createdAt));
    if (bucket) bucket.tasksCreated += 1;
  });
  tasksCompletedList.forEach((task) => {
    const bucket = findBucket(toDateInputValue(task.completedAt));
    if (bucket) bucket.tasksCompleted += 1;
  });
  topicsCompletedList.forEach((topic) => {
    const bucket = findBucket(toDateInputValue(topic.completedAt));
    if (bucket) {
      bucket.topicsCompleted += 1;
      bucket.topicHours = round1(bucket.topicHours + (Number(topic.hours) > 0 ? Number(topic.hours) : 0));
    }
  });

  // Category breakdown for topics completed inside the range (plus overall total)
  const categoryRows = categories.map((category) => {
    const allInCat = topics.filter((t) => t.categoryId === category.id);
    const doneAll = allInCat.filter((t) => t.completed).length;
    const doneInRange = topicsCompletedList.filter((t) => t.categoryId === category.id);
    const hoursInRange = round1(
      doneInRange.reduce((sum, t) => sum + (Number(t.hours) > 0 ? Number(t.hours) : 0), 0)
    );
    return {
      id: category.id,
      name: category.name,
      color: category.color,
      totalTopics: allInCat.length,
      completedAll: doneAll,
      overallPct: allInCat.length ? Math.round((doneAll / allInCat.length) * 100) : 0,
      completedInRange: doneInRange.length,
      hoursInRange,
    };
  });

  const hasActivity =
    tasksCreatedList.length > 0 ||
    tasksCompletedList.length > 0 ||
    topicsCompletedList.length > 0;

  return {
    valid: true,
    daySpan,
    bucketSize,
    summary: {
      tasksCreated: tasksCreatedList.length,
      tasksCompleted: tasksCompletedList.length,
      overdueOpenTasks,
      taskCompletionRate: rangeCompletionRate,
      overallTaskRate,
      usedOverallTaskRate: tasksCreatedList.length === 0 && tasks.length > 0,
      topicsCompleted: topicsCompletedList.length,
      totalTopics: topics.length,
      overallCompletedTopics: topics.filter((t) => t.completed).length,
      topicHours: round1(rangeTopicHours),
      totalGoals: goals.length,
      completedGoals,
      overdueGoals,
      avgGoalProgress,
      goalsDueInRange: goalsDueInRange.length,
    },
    trendRows: trendMap,
    goalChartRows,
    categoryRows,
    hasActivity,
    notes: {
      undatedCompletedTasks,
      undatedCompletedTopics,
    },
  };
}
