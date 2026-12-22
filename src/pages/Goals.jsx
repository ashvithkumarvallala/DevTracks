import { useCallback, useMemo, useState } from 'react';
import { Plus, Target, Sparkles, SearchX } from 'lucide-react';
import { useDevTrack } from '../hooks/useDevTrack';
import { useSearch } from '../hooks/useSearch';
import { GOAL_TIMEFRAMES, MAX_TITLE_LENGTH, MAX_UNIT_LENGTH } from '../utils/constants';
import GoalCard, { toDateInputValue, formatTimeForStorage } from '../components/GoalCard';
import ProgressBar from '../components/ProgressBar';
import './Goals.css';

const FILTER_TABS = [
  { value: 'all', label: 'All' },
  { value: 'Weekly', label: 'Weekly' },
  { value: 'Monthly', label: 'Monthly' },
  { value: 'completed', label: 'Completed' },
];

function isCompleted(goal) {
  const target = Number(goal.target);
  return target > 0 && Number(goal.current) >= target;
}

function defaultDueDate() {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  return toDateInputValue(d.toISOString());
}

function dueTimestamp(goal) {
  const t = new Date(goal.dueDate).getTime();
  return Number.isNaN(t) ? Infinity : t;
}

const EMPTY_FORM = () => ({
  title: '',
  timeframe: 'Weekly',
  target: '5',
  unit: '',
  dueDate: defaultDueDate(),
  scheduledDate: '',
  dueTime: '',
});

export default function Goals() {
  const {
    goals,
    stats,
    addGoal,
    updateGoal,
    deleteGoal,
    updateGoalProgress,
  } = useDevTrack();
  const { searchQuery, setSearchQuery } = useSearch();

  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  const updateForm = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (error) setError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = form.title.trim();
    if (!trimmed) {
      setError('Please enter a goal title.');
      return;
    }
    if (trimmed.length < 3) {
      setError('Goal title should be at least 3 characters.');
      return;
    }

    const result = addGoal({
      title: trimmed,
      timeframe: form.timeframe,
      target: form.target,
      unit: form.unit,
      dueDate: form.dueDate,
      scheduledDate: form.scheduledDate,
      dueTime: formatTimeForStorage(form.dueTime),
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }

    setForm(EMPTY_FORM());
    setError('');
  };

  // Mark complete = push progress up to the target (context clamps to 0..target)
  const handleComplete = useCallback(
    (goal) => {
      const remaining = Number(goal.target) - (Number(goal.current) || 0);
      if (remaining > 0) updateGoalProgress(goal.id, remaining);
    },
    [updateGoalProgress]
  );

  const query = searchQuery.trim().toLowerCase();

  const searchedGoals = useMemo(() => {
    if (!query) return goals;
    return goals.filter(
      (goal) =>
        String(goal.title || '').toLowerCase().includes(query) ||
        String(goal.unit || '').toLowerCase().includes(query) ||
        String(goal.timeframe || '').toLowerCase().includes(query)
    );
  }, [goals, query]);

  // Tab counts follow the search so the numbers match what the person will see
  const tabCounts = useMemo(
    () => ({
      all: searchedGoals.length,
      Weekly: searchedGoals.filter((g) => g.timeframe === 'Weekly').length,
      Monthly: searchedGoals.filter((g) => g.timeframe === 'Monthly').length,
      completed: searchedGoals.filter(isCompleted).length,
    }),
    [searchedGoals]
  );

  // Active goals first (soonest due date first), completed goals after
  const visibleGoals = useMemo(() => {
    const byTab = searchedGoals.filter((goal) => {
      if (filter === 'all') return true;
      if (filter === 'completed') return isCompleted(goal);
      return goal.timeframe === filter;
    });
    return [...byTab].sort((a, b) => {
      const doneDiff = Number(isCompleted(a)) - Number(isCompleted(b));
      if (doneDiff !== 0) return doneDiff;
      return dueTimestamp(a) - dueTimestamp(b);
    });
  }, [searchedGoals, filter]);

  const hasDone = stats.completedGoals > 0;

  return (
    <div className="goals-page">
      {/* Summary */}
      <section className="goals-summary" aria-label="Goal progress summary">
        <div className="goals-summary__progress">
          <div className="goals-summary__top">
            <div>
              <h2 className="goals-summary__title">Learning Goals</h2>
              <p className="goals-summary__subtitle">
                {stats.completedGoals} completed · {stats.activeGoals} active
                {stats.overdueGoals > 0 ? ` · ${stats.overdueGoals} overdue` : ''}
              </p>
            </div>
            <span className="goals-summary__pct">{stats.goalCompletionRate}%</span>
          </div>
          <ProgressBar
            value={stats.goalCompletionRate}
            color="var(--text-on-pastel)"
            height={10}
            label="Goal completion rate"
          />
        </div>

        <div className="goals-summary__metrics">
          <div className="goals-metric">
            <span className="goals-metric__label">Total</span>
            <span className="goals-metric__value">{stats.totalGoals}</span>
          </div>
          <div className="goals-metric">
            <span className="goals-metric__label">Active</span>
            <span className="goals-metric__value">{stats.activeGoals}</span>
          </div>
          <div className="goals-metric">
            <span className="goals-metric__label">Done</span>
            <span className="goals-metric__value">{stats.completedGoals}</span>
          </div>
          <div className="goals-metric">
            <span className="goals-metric__label">Overdue</span>
            <span className="goals-metric__value">{stats.overdueGoals}</span>
          </div>
          <div className="goals-metric">
            <span className="goals-metric__label">Weekly</span>
            <span className="goals-metric__value">{stats.weeklyGoals}</span>
          </div>
          <div className="goals-metric">
            <span className="goals-metric__label">Monthly</span>
            <span className="goals-metric__value">{stats.monthlyGoals}</span>
          </div>
        </div>
      </section>

      {/* Add Goal */}
      <section className="add-goal-card" aria-label="Add a new goal">
        <div>
          <h3 className="add-goal-card__title">Add a new goal</h3>
          <p className="add-goal-card__subtitle">
            Set a measurable target and track it with a due date.
          </p>
        </div>

        <form className="add-goal-form" onSubmit={handleSubmit} noValidate>
          <div className="add-goal-form__grid">
            <div className="add-goal-form__field add-goal-form__field--wide">
              <label htmlFor="goal-new-title" className="goals-label">
                Goal title
              </label>
              <input
                id="goal-new-title"
                type="text"
                className={`goals-input ${error ? 'goals-input--error' : ''}`}
                maxLength={MAX_TITLE_LENGTH}
                placeholder="e.g., Solve 10 graph problems"
                value={form.title}
                onChange={(e) => updateForm('title', e.target.value)}
                aria-invalid={Boolean(error)}
              />
            </div>

            <div className="add-goal-form__field">
              <label htmlFor="goal-new-timeframe" className="goals-label">
                Timeframe
              </label>
              <select
                id="goal-new-timeframe"
                className="goals-select"
                value={form.timeframe}
                onChange={(e) => updateForm('timeframe', e.target.value)}
              >
                {GOAL_TIMEFRAMES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="add-goal-form__field">
              <label htmlFor="goal-new-target" className="goals-label">
                Target
              </label>
              <input
                id="goal-new-target"
                type="number"
                min="1"
                step="1"
                className="goals-input"
                value={form.target}
                onChange={(e) => updateForm('target', e.target.value)}
              />
            </div>

            <div className="add-goal-form__field">
              <label htmlFor="goal-new-unit" className="goals-label">
                Unit
              </label>
              <input
                id="goal-new-unit"
                maxLength={MAX_UNIT_LENGTH}
                type="text"
                className="goals-input"
                placeholder="e.g., problems"
                value={form.unit}
                onChange={(e) => updateForm('unit', e.target.value)}
              />
            </div>

            <div className="add-goal-form__field">
              <label htmlFor="goal-new-due" className="goals-label">
                Due date
              </label>
              <input
                id="goal-new-due"
                type="date"
                className="goals-input"
                value={form.dueDate}
                onChange={(e) => updateForm('dueDate', e.target.value)}
              />
            </div>

            <div className="add-goal-form__field">
              <label htmlFor="goal-new-scheduled" className="goals-label">
                Schedule <span className="goals-label__optional">(optional)</span>
              </label>
              <input
                id="goal-new-scheduled"
                type="date"
                className="goals-input"
                value={form.scheduledDate}
                onChange={(e) => updateForm('scheduledDate', e.target.value)}
              />
            </div>

            <div className="add-goal-form__field">
              <label htmlFor="goal-new-time" className="goals-label">
                Due time <span className="goals-label__optional">(optional)</span>
              </label>
              <input
                id="goal-new-time"
                type="time"
                className="goals-input"
                value={form.dueTime}
                onChange={(e) => updateForm('dueTime', e.target.value)}
              />
            </div>

            <button type="submit" className="goals-submit-btn">
              <Plus size={17} strokeWidth={2.4} />
              <span>Add Goal</span>
            </button>
          </div>

          {error && (
            <p className="goals-error" role="alert">
              {error}
            </p>
          )}
        </form>
      </section>

      {/* Tabs */}
      <div className="goals-toolbar">
        <div className="goals-tabs" role="tablist" aria-label="Filter goals">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={filter === tab.value}
              className={`goals-tab ${filter === tab.value ? 'goals-tab--active' : ''}`}
              onClick={() => setFilter(tab.value)}
            >
              <span>{tab.label}</span>
              <span className="goals-tab__count">{tabCounts[tab.value]}</span>
            </button>
          ))}
        </div>

        {query && (
          <button type="button" className="goals-clear-search" onClick={() => setSearchQuery('')}>
            Clear search &ldquo;{searchQuery}&rdquo;
          </button>
        )}
      </div>

      {/* Goal list */}
      {goals.length === 0 ? (
        <div className="goals-empty">
          <Target size={30} aria-hidden="true" />
          <h3>No goals yet</h3>
          <p>Use the form above to set your first weekly or monthly learning goal.</p>
        </div>
      ) : searchedGoals.length === 0 ? (
        <div className="goals-empty">
          <SearchX size={30} aria-hidden="true" />
          <h3>No goals match &ldquo;{searchQuery}&rdquo;</h3>
          <p>Try another search keyword or clear the search.</p>
        </div>
      ) : visibleGoals.length === 0 ? (
        <div className="goals-empty">
          <Sparkles size={30} aria-hidden="true" />
          <h3>
            {filter === 'completed'
              ? 'No completed goals yet'
              : `No ${filter.toLowerCase()} goals`}
          </h3>
          <p>
            {filter === 'completed'
              ? hasDone
                ? 'No completed goals match this search.'
                : 'Reach a goal\u2019s target or use Mark complete to see it here.'
              : `Add a ${filter.toLowerCase()} goal using the form above.`}
          </p>
        </div>
      ) : (
        <div className="goals-grid">
          {visibleGoals.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              onProgress={updateGoalProgress}
              onComplete={handleComplete}
              onUpdate={updateGoal}
              onDelete={deleteGoal}
            />
          ))}
        </div>
      )}
    </div>
  );
}
