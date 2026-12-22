// Activity streak helpers.
//
// A "qualifying activity" is a COMPLETED learning topic or a COMPLETED task, placed on the
// LOCAL calendar day of its `completedAt` timestamp. Nothing is stored separately: activity is
// derived on demand from `completedAt` on topics and tasks, so there is a single source of truth,
// duplicates are impossible, and un-completing an item (which clears `completedAt`) removes its
// activity automatically. Items with a missing, invalid or future timestamp are ignored, and no
// history is ever generated or back-filled.

const DAY_MS = 24 * 60 * 60 * 1000;
const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const pad = (value) => String(value).padStart(2, '0');

// Local calendar day of a Date as 'YYYY-MM-DD'
function dateToKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// 'YYYY-MM-DD' -> whole-day index, or null if it is not a real calendar date.
// Uses UTC arithmetic on the calendar components, so DST changes never shift a day.
function keyToDayNumber(key) {
  const match = typeof key === 'string' ? DATE_KEY_PATTERN.exec(key) : null;
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const time = Date.UTC(year, month - 1, day);
  const check = new Date(time);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return time / DAY_MS;
}

// Any date-like value -> local 'YYYY-MM-DD', or null when missing/invalid
export function toLocalDateKey(value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value !== 'string' && typeof value !== 'number' && !(value instanceof Date)) {
    return null;
  }
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : dateToKey(date);
}

export function getTodayKey(now = new Date()) {
  return dateToKey(now);
}

// `today` may be a Date or a 'YYYY-MM-DD' key
function resolveTodayNumber(today) {
  if (typeof today === 'string') {
    const fromKey = keyToDayNumber(today);
    if (fromKey !== null) return fromKey;
  }
  const key = toLocalDateKey(today instanceof Date ? today : new Date());
  return keyToDayNumber(key);
}

const asArray = (value) => (Array.isArray(value) ? value : []);

// Day number of one completed item, or null if it does not count as activity
function getActivityDayNumber(item, todayNumber) {
  if (!item || typeof item !== 'object' || !item.completed) return null;
  const key = toLocalDateKey(item.completedAt);
  const dayNumber = key === null ? null : keyToDayNumber(key);
  if (dayNumber === null || dayNumber > todayNumber) return null;
  return dayNumber;
}

function dayNumberToKey(dayNumber) {
  return new Date(dayNumber * DAY_MS).toISOString().slice(0, 10);
}

// Sorted, de-duplicated activity days (oldest first) as 'YYYY-MM-DD' keys
export function getActivityDayKeys({ topics, tasks, today = new Date() } = {}) {
  const todayNumber = resolveTodayNumber(today);
  const days = new Set();
  [...asArray(topics), ...asArray(tasks)].forEach((item) => {
    const dayNumber = getActivityDayNumber(item, todayNumber);
    if (dayNumber !== null) days.add(dayNumber);
  });
  return [...days].sort((a, b) => a - b).map(dayNumberToKey);
}

export function calculateStreaks({ topics, tasks, today = new Date() } = {}) {
  const todayNumber = resolveTodayNumber(today);
  const days = getActivityDayKeys({ topics, tasks, today }).map(keyToDayNumber);

  if (days.length === 0) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      lastActiveDate: null,
      totalActiveDays: 0,
      activeToday: false,
    };
  }

  // Longest run of consecutive days anywhere in the recorded history
  let longestStreak = 1;
  let run = 1;
  for (let i = 1; i < days.length; i += 1) {
    run = days[i] - days[i - 1] === 1 ? run + 1 : 1;
    if (run > longestStreak) longestStreak = run;
  }

  // Current streak: the run that ends on the last active day, but only while that day is
  // today or yesterday. A streak is still alive until the end of the day after the last activity.
  const lastDay = days[days.length - 1];
  let currentStreak = 0;
  if (todayNumber - lastDay <= 1) {
    currentStreak = 1;
    for (let i = days.length - 1; i > 0 && days[i] - days[i - 1] === 1; i -= 1) {
      currentStreak += 1;
    }
  }

  return {
    currentStreak,
    longestStreak,
    lastActiveDate: dayNumberToKey(lastDay),
    totalActiveDays: days.length,
    activeToday: lastDay === todayNumber,
  };
}

// 'Today' | 'Yesterday' | 'Mon, Dec 14' (adds the year when it is not the current year)
export function formatLastActive(dateKey, today = new Date()) {
  const dayNumber = keyToDayNumber(dateKey);
  if (dayNumber === null) return null;
  const diff = resolveTodayNumber(today) - dayNumber;
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';

  const [year, month, day] = dateKey.split('-').map(Number);
  const todayYear = new Date(resolveTodayNumber(today) * DAY_MS).getUTCFullYear();
  return new Date(year, month - 1, day).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    ...(year !== todayYear ? { year: 'numeric' } : {}),
  });
}

// Completed items that cannot count as activity because they have no usable completion date
// (for example tasks completed before completion dates were recorded).
export function countUndatedCompletions({ topics, tasks, today = new Date() } = {}) {
  const todayNumber = resolveTodayNumber(today);
  const count = (list) =>
    asArray(list).filter(
      (item) => item && item.completed && getActivityDayNumber(item, todayNumber) === null
    ).length;
  return { topics: count(topics), tasks: count(tasks) };
}
