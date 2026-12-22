import { useState, useMemo } from 'react';
import {
  Plus,
  CheckCircle2,
  ClipboardList,
  Sparkles,
} from 'lucide-react';
import { useDevTrack } from '../hooks/useDevTrack';
import { useSearch } from '../hooks/useSearch';
import { MAX_TITLE_LENGTH, TASK_PRIORITIES } from '../utils/constants';
import { formatTimeForStorage } from '../utils/dateHelpers';
import TaskCard from '../components/TaskCard';
import ProgressBar from '../components/ProgressBar';
import './Tasks.css';

const FILTER_TABS = [
  { value: 'all', label: 'All Tasks' },
  { value: 'pending', label: 'Pending' },
  { value: 'completed', label: 'Completed' },
];

export default function Tasks() {
  const {
    data,
    categories,
    stats,
    addTask,
    toggleTask,
    deleteTask,
  } = useDevTrack();
  const { searchQuery, setSearchQuery } = useSearch();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState('');
  const [scheduledDate, setScheduledDate] = useState('');
  const [dueTime, setDueTime] = useState('');
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');

  const categoryOptions = useMemo(() => {
    const names = categories.map((cat) =>
      cat.id === 'dsa' ? 'DSA' : cat.id === 'web-dev' ? 'Web Dev' : cat.id === 'ml' ? 'ML' : cat.name
    );
    return [...new Set([...names, 'General'])];
  }, [categories]);
  // Falls back to the first option when nothing is chosen yet or the chosen category no longer exists.
  const selectedCategory = categoryOptions.includes(category) ? category : categoryOptions[0];

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Please enter a task description.');
      return;
    }
    if (trimmed.length < 3) {
      setError('Task title should be at least 3 characters.');
      return;
    }

    const result = addTask({
      title: trimmed,
      category: selectedCategory,
      priority,
      dueDate,
      scheduledDate,
      dueTime: formatTimeForStorage(dueTime),
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }

    setTitle('');
    setDueDate('');
    setScheduledDate('');
    setDueTime('');
    setError('');
  };

  const query = searchQuery.trim().toLowerCase();
  const filteredTasks = useMemo(() => {
    return data.tasks.filter((task) => {
      if (!query) return true;
      return (
        task.title.toLowerCase().includes(query) ||
        task.category.toLowerCase().includes(query)
      );
    });
  }, [data.tasks, query]);

  const pendingTasks = useMemo(
    () => filteredTasks.filter((t) => !t.completed),
    [filteredTasks]
  );
  const completedTasks = useMemo(
    () => filteredTasks.filter((t) => t.completed),
    [filteredTasks]
  );

  const getTabCount = (value) => {
    if (value === 'pending') return pendingTasks.length;
    if (value === 'completed') return completedTasks.length;
    return filteredTasks.length;
  };

  return (
    <div className="tasks-page">
      {/* Pastel Summary Banner */}
      <section className="tasks-summary" aria-label="Task completion summary">
        <div className="tasks-summary__progress">
          <div className="tasks-summary__top">
            <div>
              <h2 className="tasks-summary__title">Daily Execution Progress</h2>
              <p className="tasks-summary__subtitle">
                {stats.completedTasks} completed · {stats.pendingTasks} pending
              </p>
            </div>
            <span className="tasks-summary__pct">{stats.taskCompletionRate}%</span>
          </div>
          <ProgressBar
            value={stats.taskCompletionRate}
            color="var(--text-on-pastel)"
            height={10}
            label="Task completion rate"
          />
        </div>

        <div className="tasks-summary__metrics">
          <div className="tasks-metric">
            <span className="tasks-metric__label">Total</span>
            <span className="tasks-metric__value">{stats.totalTasks}</span>
          </div>
          <div className="tasks-metric">
            <span className="tasks-metric__label">Pending</span>
            <span className="tasks-metric__value">{stats.pendingTasks}</span>
          </div>
          <div className="tasks-metric">
            <span className="tasks-metric__label">Done</span>
            <span className="tasks-metric__value">{stats.completedTasks}</span>
          </div>
        </div>
      </section>

      {/* Add Task Form */}
      <section className="add-task-card" aria-label="Add a new task">
        <div className="add-task-card__header">
          <h3 className="add-task-card__title">Add a new task</h3>
          <p className="add-task-card__subtitle">
            Break your study plan into small, actionable coding steps.
          </p>
        </div>

        <form className="add-task-form" onSubmit={handleSubmit} noValidate>
          <div className="add-task-form__grid">
            <div className="add-task-form__field add-task-form__field--wide">
              <label htmlFor="task-title" className="tasks-label">
                Task title
              </label>
              <input
                id="task-title"
                type="text"
                maxLength={MAX_TITLE_LENGTH}
                className={`tasks-input ${error ? 'tasks-input--error' : ''}`}
                placeholder="e.g., Practice 2 Binary Search problems"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError('');
                }}
                aria-invalid={Boolean(error)}
              />
            </div>

            <div className="add-task-form__field">
              <label htmlFor="task-category" className="tasks-label">
                Category
              </label>
              <select
                id="task-category"
                className="tasks-select"
                value={selectedCategory}
                onChange={(e) => setCategory(e.target.value)}
              >
                {categoryOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <div className="add-task-form__field">
              <label htmlFor="task-priority" className="tasks-label">
                Priority
              </label>
              <select
                id="task-priority"
                className="tasks-select"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                {TASK_PRIORITIES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <button type="submit" className="tasks-submit-btn">
              <Plus size={17} strokeWidth={2.4} />
              <span>Add Task</span>
            </button>
          </div>

          <div className="add-task-form__schedule">
            <div className="add-task-form__field">
              <label htmlFor="task-scheduled-date" className="tasks-label">
                Scheduled date <span className="tasks-optional">(optional)</span>
              </label>
              <input
                id="task-scheduled-date"
                type="date"
                className="tasks-input"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
              />
            </div>

            <div className="add-task-form__field">
              <label htmlFor="task-due-date" className="tasks-label">
                Due date <span className="tasks-optional">(optional)</span>
              </label>
              <input
                id="task-due-date"
                type="date"
                className="tasks-input"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>

            <div className="add-task-form__field">
              <label htmlFor="task-due-time" className="tasks-label">
                Due time <span className="tasks-optional">(optional)</span>
              </label>
              <input
                id="task-due-time"
                type="time"
                className="tasks-input"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
              />
            </div>
          </div>

          {error && (
            <p className="tasks-error" role="alert">
              {error}
            </p>
          )}
        </form>
      </section>

      {/* Filter Tabs */}
      <div className="tasks-toolbar">
        <div className="tasks-tabs" role="tablist" aria-label="Filter tasks by status">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={filter === tab.value}
              className={`tasks-tab ${filter === tab.value ? 'tasks-tab--active' : ''}`}
              onClick={() => setFilter(tab.value)}
            >
              <span>{tab.label}</span>
              <span className="tasks-tab__count">{getTabCount(tab.value)}</span>
            </button>
          ))}
        </div>

        {query && (
          <button
            type="button"
            className="tasks-clear-search"
            onClick={() => setSearchQuery('')}
          >
            Clear search &ldquo;{searchQuery}&rdquo;
          </button>
        )}
      </div>

      {/* Task Sections */}
      {data.tasks.length === 0 ? (
        <div className="tasks-empty">
          <ClipboardList size={30} aria-hidden="true" />
          <h3>Your task list is empty</h3>
          <p>Use the form above to add your first coding task for today.</p>
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="tasks-empty">
          <ClipboardList size={30} aria-hidden="true" />
          <h3>No tasks match &ldquo;{searchQuery}&rdquo;</h3>
          <p>Try another search keyword or clear the filter.</p>
        </div>
      ) : (
        <div className={`tasks-sections ${filter !== 'all' ? 'tasks-sections--single' : ''}`}>
          {(filter === 'all' || filter === 'pending') && (
            <section className="tasks-section-card" aria-label="Pending tasks">
              <div className="tasks-section-card__header">
                <h3>Pending Tasks</h3>
                <span className="tasks-section-pill tasks-section-pill--pending">
                  {pendingTasks.length}
                </span>
              </div>

              {pendingTasks.length > 0 ? (
                <div className="tasks-stack">
                  {pendingTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      onToggle={toggleTask}
                      onDelete={deleteTask}
                      showFullDate
                    />
                  ))}
                </div>
              ) : (
                <div className="tasks-empty tasks-empty--compact">
                  <Sparkles size={22} aria-hidden="true" />
                  <p>All caught up! No pending tasks right now.</p>
                </div>
              )}
            </section>
          )}

          {(filter === 'all' || filter === 'completed') && (
            <section className="tasks-section-card" aria-label="Completed tasks">
              <div className="tasks-section-card__header">
                <h3>Completed Tasks</h3>
                <span className="tasks-section-pill tasks-section-pill--done">
                  {completedTasks.length}
                </span>
              </div>

              {completedTasks.length > 0 ? (
                <div className="tasks-stack">
                  {completedTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      onToggle={toggleTask}
                      onDelete={deleteTask}
                      showFullDate
                    />
                  ))}
                </div>
              ) : (
                <div className="tasks-empty tasks-empty--compact">
                  <CheckCircle2 size={22} aria-hidden="true" />
                  <p>No completed tasks yet. Check off a task to see it here.</p>
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
