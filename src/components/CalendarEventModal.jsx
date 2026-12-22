import { useEffect, useState } from 'react';
import {
  X,
  Check,
  Trash2,
  Plus,
  Calendar as CalendarIcon,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Target,
  CheckSquare,
} from 'lucide-react';
import { GOAL_TIMEFRAMES, MAX_TITLE_LENGTH, MAX_UNIT_LENGTH, TASK_PRIORITIES } from '../utils/constants';
import {
  formatReadableDate,
  formatTimeForStorage,
  toDateInputValue,
  toTimeInputValue,
} from '../utils/dateHelpers';

export default function CalendarEventModal({
  mode, // 'create' | 'view'
  event = null,
  initialDateKey = '',
  categoryOptions = ['General'],
  onClose,
  onCreateTask,
  onUpdateTask,
  onDeleteTask,
  onToggleTask,
  onCreateGoal,
  onUpdateGoal,
  onDeleteGoal,
  onGoalProgress,
}) {
  const [entityType, setEntityType] = useState(
    event?.entityType || 'task'
  );
  const [isEditing, setIsEditing] = useState(mode === 'create');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState(() => {
    if (event?.entityType === 'task') {
      return {
        title: event.raw.title || '',
        category: event.raw.category || categoryOptions[0] || 'General',
        priority: event.raw.priority || 'medium',
        dueDate: toDateInputValue(event.raw.dueDate),
        scheduledDate: toDateInputValue(event.raw.scheduledDate),
        dueTime: toTimeInputValue(event.raw.dueTime),
        timeframe: 'Weekly',
        target: '5',
        unit: 'items',
      };
    }
    if (event?.entityType === 'goal') {
      return {
        title: event.raw.title || '',
        category: categoryOptions[0] || 'General',
        priority: 'medium',
        dueDate: toDateInputValue(event.raw.dueDate),
        scheduledDate: toDateInputValue(event.raw.scheduledDate),
        dueTime: toTimeInputValue(event.raw.dueTime),
        timeframe: event.raw.timeframe || 'Weekly',
        target: String(event.raw.target || 5),
        unit: event.raw.unit || 'items',
      };
    }
    return {
      title: '',
      category: categoryOptions[0] || 'General',
      priority: 'medium',
      dueDate: initialDateKey,
      scheduledDate: initialDateKey,
      dueTime: '',
      timeframe: 'Weekly',
      target: '5',
      unit: 'items',
    };
  });

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (error) setError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = form.title.trim();
    if (!trimmed || trimmed.length < 3) {
      setError('Title should be at least 3 characters.');
      return;
    }

    if (entityType === 'task') {
      if (!form.dueDate && !form.scheduledDate) {
        setError('Please select a scheduled date or a due date.');
        return;
      }
      const payload = {
        title: trimmed,
        category: form.category,
        priority: form.priority,
        dueDate: form.dueDate || '',
        scheduledDate: form.scheduledDate || '',
        dueTime: formatTimeForStorage(form.dueTime),
      };
      const result = mode === 'create'
        ? onCreateTask(payload)
        : onUpdateTask(event.entityId, payload);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onClose();
      return;
    }

    // Goal
    if (!form.dueDate) {
      setError('Goals require a due date.');
      return;
    }
    const payload = {
      title: trimmed,
      timeframe: form.timeframe,
      target: form.target,
      unit: form.unit,
      dueDate: form.dueDate,
      scheduledDate: form.scheduledDate || '',
      dueTime: formatTimeForStorage(form.dueTime),
    };
    const result = mode === 'create'
      ? onCreateGoal(payload)
      : onUpdateGoal(event.entityId, payload);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onClose();
  };

  const handleDelete = () => {
    if (!event) return;
    if (event.entityType === 'task') onDeleteTask(event.entityId);
    else onDeleteGoal(event.entityId);
    onClose();
  };

  const statusMeta = event
    ? {
        completed: { label: 'Completed', Icon: CheckCircle2, cls: 'cal-pill--completed' },
        overdue: { label: 'Overdue', Icon: AlertTriangle, cls: 'cal-pill--overdue' },
        pending: { label: 'Pending', Icon: Clock, cls: 'cal-pill--pending' },
      }[event.status]
    : null;

  return (
    <div
      className="cal-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'create' ? 'Schedule new item' : event?.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cal-modal">
        <div className="cal-modal__header">
          <div className="cal-modal__title-group">
            <span className={`cal-modal__type-icon cal-modal__type-icon--${entityType}`}>
              {entityType === 'goal' ? <Target size={17} /> : <CheckSquare size={17} />}
            </span>
            <div>
              <h2>
                {mode === 'create'
                  ? 'Schedule item'
                  : isEditing
                    ? `Edit ${entityType}`
                    : event?.entityType === 'goal'
                      ? 'Goal details'
                      : 'Task details'}
              </h2>
              {mode === 'view' && statusMeta && (
                <span className={`cal-pill ${statusMeta.cls}`}>
                  <statusMeta.Icon size={11} aria-hidden="true" />
                  {statusMeta.label}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            className="cal-icon-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {!isEditing && event ? (
          <div className="cal-modal__body">
            <p className="cal-detail-title">{event.title}</p>

            <dl className="cal-detail-grid">
              <div>
                <dt>Type</dt>
                <dd>{event.entityType === 'goal' ? `${event.timeframe} Goal` : `${event.category} Task`}</dd>
              </div>
              <div>
                <dt>{event.entityType === 'goal' ? 'Progress' : 'Priority'}</dt>
                <dd>
                  {event.entityType === 'goal'
                    ? `${event.current} / ${event.target} ${event.unit} (${event.percentage}%)`
                    : String(event.priority).charAt(0).toUpperCase() + String(event.priority).slice(1)}
                </dd>
              </div>
              {event.scheduledDate && (
                <div>
                  <dt>Scheduled</dt>
                  <dd>
                    <CalendarIcon size={13} aria-hidden="true" />{' '}
                    {formatReadableDate(event.scheduledDate)}
                  </dd>
                </div>
              )}
              {event.dueDate && (
                <div>
                  <dt>Due date</dt>
                  <dd>
                    <Clock size={13} aria-hidden="true" />{' '}
                    {formatReadableDate(event.dueDate)}
                    {event.dueTime ? ` · ${event.dueTime}` : ''}
                  </dd>
                </div>
              )}
            </dl>

            <div className="cal-modal__actions cal-modal__actions--spread">
              <div className="cal-modal__actions-group">
                {event.entityType === 'task' ? (
                  <button
                    type="button"
                    className="cal-btn cal-btn--success"
                    onClick={() => {
                      onToggleTask(event.entityId);
                      onClose();
                    }}
                  >
                    <Check size={15} />
                    <span>{event.completed ? 'Mark pending' : 'Mark complete'}</span>
                  </button>
                ) : (
                  !event.completed && (
                    <button
                      type="button"
                      className="cal-btn cal-btn--success"
                      onClick={() => {
                        onGoalProgress(event.entityId, 1);
                        onClose();
                      }}
                    >
                      <Plus size={15} />
                      <span>+1 {event.unit}</span>
                    </button>
                  )
                )}

                <button
                  type="button"
                  className="cal-btn cal-btn--ghost"
                  onClick={() => setIsEditing(true)}
                >
                  Edit
                </button>
              </div>

              {!confirmDelete ? (
                <button
                  type="button"
                  className="cal-btn cal-btn--danger-ghost"
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash2 size={14} /> Delete
                </button>
              ) : (
                <div className="cal-confirm-inline">
                  <span>Delete?</span>
                  <button
                    type="button"
                    className="cal-btn cal-btn--ghost cal-btn--sm"
                    onClick={() => setConfirmDelete(false)}
                  >
                    No
                  </button>
                  <button
                    type="button"
                    className="cal-btn cal-btn--danger cal-btn--sm"
                    onClick={handleDelete}
                  >
                    Yes
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <form className="cal-modal__body cal-form" onSubmit={handleSubmit} noValidate>
            {mode === 'create' && (
              <div className="cal-type-switch" role="tablist" aria-label="Item type">
                <button
                  type="button"
                  role="tab"
                  aria-selected={entityType === 'task'}
                  className={`cal-type-tab ${entityType === 'task' ? 'cal-type-tab--active' : ''}`}
                  onClick={() => {
                    setEntityType('task');
                    setError('');
                  }}
                >
                  <CheckSquare size={15} /> Task
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={entityType === 'goal'}
                  className={`cal-type-tab ${entityType === 'goal' ? 'cal-type-tab--active' : ''}`}
                  onClick={() => {
                    setEntityType('goal');
                    setError('');
                  }}
                >
                  <Target size={15} /> Goal
                </button>
              </div>
            )}

            <label className="cal-field">
              <span>Title</span>
              <input
                type="text"
                value={form.title}
                onChange={(e) => updateField('title', e.target.value)}
                maxLength={MAX_TITLE_LENGTH}
                placeholder={entityType === 'goal' ? 'e.g., Complete Graph algorithms' : 'e.g., Review SQL RLS policies'}
                autoFocus
              />
            </label>

            {entityType === 'task' ? (
              <div className="cal-form__row">
                <label className="cal-field">
                  <span>Category</span>
                  <select
                    value={form.category}
                    onChange={(e) => updateField('category', e.target.value)}
                  >
                    {(categoryOptions.includes(form.category) ? categoryOptions : [form.category, ...categoryOptions]).map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="cal-field">
                  <span>Priority</span>
                  <select
                    value={form.priority}
                    onChange={(e) => updateField('priority', e.target.value)}
                  >
                    {TASK_PRIORITIES.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            ) : (
              <div className="cal-form__row cal-form__row--3">
                <label className="cal-field">
                  <span>Timeframe</span>
                  <select
                    value={form.timeframe}
                    onChange={(e) => updateField('timeframe', e.target.value)}
                  >
                    {GOAL_TIMEFRAMES.map((tf) => (
                      <option key={tf.value} value={tf.value}>
                        {tf.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="cal-field">
                  <span>Target</span>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={form.target}
                    onChange={(e) => updateField('target', e.target.value)}
                  />
                </label>
                <label className="cal-field">
                  <span>Unit</span>
                  <input
                    type="text"
                    value={form.unit}
                    onChange={(e) => updateField('unit', e.target.value)}
                    maxLength={MAX_UNIT_LENGTH}
                    placeholder="problems"
                  />
                </label>
              </div>
            )}

            <div className="cal-form__row">
              <label className="cal-field">
                <span>Scheduled date</span>
                <input
                  type="date"
                  value={form.scheduledDate}
                  onChange={(e) => updateField('scheduledDate', e.target.value)}
                />
              </label>
              <label className="cal-field">
                <span>
                  Due date {entityType === 'task' && <small>(optional)</small>}
                </span>
                <input
                  type="date"
                  value={form.dueDate}
                  onChange={(e) => updateField('dueDate', e.target.value)}
                />
              </label>
            </div>

            <label className="cal-field">
              <span>Due time <small>(optional)</small></span>
              <input
                type="time"
                value={form.dueTime}
                onChange={(e) => updateField('dueTime', e.target.value)}
              />
            </label>

            {error && (
              <p className="cal-error" role="alert">
                {error}
              </p>
            )}

            <div className="cal-modal__actions">
              <button
                type="button"
                className="cal-btn cal-btn--ghost"
                onClick={() => (mode === 'create' ? onClose() : setIsEditing(false))}
              >
                Cancel
              </button>
              <button type="submit" className="cal-btn cal-btn--primary">
                <Check size={15} />
                <span>{mode === 'create' ? `Create ${entityType}` : 'Save changes'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
