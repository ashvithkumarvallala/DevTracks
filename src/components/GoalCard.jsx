import { memo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Calendar,
  Clock,
  Minus,
  Pencil,
  Plus,
  Trash2,
  X,
  AlertTriangle,
} from 'lucide-react';
import { GOAL_TIMEFRAMES, MAX_TITLE_LENGTH, MAX_UNIT_LENGTH } from '../utils/constants';
import { formatReadableDate } from '../utils/dateHelpers';
import ProgressBar from './ProgressBar';

// ISO string -> 'YYYY-MM-DD' in the viewer's local calendar (what <input type="date"> expects)
export function toDateInputValue(isoDate) {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Stored format follows the seed data convention, e.g. '08:00 pm'
export function formatTimeForStorage(value) {
  const match = /^(\d{2}):(\d{2})$/.exec(value || '');
  if (!match) return '';
  const hours = Number(match[1]);
  const suffix = hours >= 12 ? 'pm' : 'am';
  const hours12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${String(hours12).padStart(2, '0')}:${match[2]} ${suffix}`;
}

// Stored '08:00 pm' (or already 24h 'HH:MM') -> 'HH:MM' for <input type="time">
export function toTimeInputValue(stored) {
  if (!stored) return '';
  const trimmed = String(stored).trim().toLowerCase();
  const twelve = /^(\d{1,2}):(\d{2})\s*(am|pm)$/.exec(trimmed);
  if (twelve) {
    let hours = Number(twelve[1]) % 12;
    if (twelve[3] === 'pm') hours += 12;
    return `${String(hours).padStart(2, '0')}:${twelve[2]}`;
  }
  const twentyFour = /^(\d{1,2}):(\d{2})$/.exec(trimmed);
  if (twentyFour) return `${twentyFour[1].padStart(2, '0')}:${twentyFour[2]}`;
  return '';
}

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function GoalCard({ goal, onProgress, onComplete, onUpdate, onDelete }) {
  const [isEditing, setIsEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState({
    title: '',
    timeframe: 'Weekly',
    target: '',
    unit: '',
    dueDate: '',
    scheduledDate: '',
    dueTime: '',
  });

  const target = Number(goal.target) || 0;
  const current = Math.max(0, Math.min(target, Number(goal.current) || 0));
  const percentage = target > 0 ? Math.round((current / target) * 100) : 0;
  const isCompleted = target > 0 && current >= target;

  const dueDate = goal.dueDate ? new Date(goal.dueDate) : null;
  const hasValidDue = dueDate && !Number.isNaN(dueDate.getTime());
  const isOverdue = !isCompleted && hasValidDue && startOfDay(dueDate) < startOfDay(new Date());

  const barColor = isCompleted
    ? 'var(--accent-emerald)'
    : isOverdue
      ? 'var(--accent-coral)'
      : 'var(--accent-blue)';

  const handleStartEdit = () => {
    setDraft({
      title: goal.title,
      timeframe: goal.timeframe,
      target: String(goal.target),
      unit: goal.unit || '',
      dueDate: toDateInputValue(goal.dueDate),
      scheduledDate: toDateInputValue(goal.scheduledDate),
      dueTime: toTimeInputValue(goal.dueTime),
    });
    setError('');
    setConfirmingDelete(false);
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setError('');
    setIsEditing(false);
  };

  const updateDraft = (field, value) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
    if (error) setError('');
  };

  const handleSave = (e) => {
    e.preventDefault();

    // Only send fields that actually changed so untouched values (e.g. the stored due
    // timestamp or a legacy time string) are never rewritten.
    const updates = {};
    if (draft.title.trim() !== goal.title) updates.title = draft.title;
    if (draft.timeframe !== goal.timeframe) updates.timeframe = draft.timeframe;
    if (draft.target.trim() !== String(goal.target)) updates.target = draft.target;
    if (draft.unit.trim() !== (goal.unit || '')) updates.unit = draft.unit;
    if (draft.dueDate !== toDateInputValue(goal.dueDate)) updates.dueDate = draft.dueDate;
    if (draft.scheduledDate !== toDateInputValue(goal.scheduledDate)) {
      updates.scheduledDate = draft.scheduledDate;
    }
    if (draft.dueTime !== toTimeInputValue(goal.dueTime)) {
      updates.dueTime = formatTimeForStorage(draft.dueTime);
    }

    // Always validate the title/target/date even if nothing changed
    if (!draft.title.trim()) {
      setError('Goal title cannot be empty.');
      return;
    }
    if (!draft.dueDate) {
      setError('Please choose a valid due date.');
      return;
    }

    if (Object.keys(updates).length === 0) {
      setIsEditing(false);
      return;
    }

    const result = onUpdate(goal.id, updates);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError('');
    setIsEditing(false);
  };

  const handleConfirmDelete = () => {
    onDelete(goal.id);
  };

  const cardClass = [
    'goal-card',
    isCompleted ? 'goal-card--completed' : '',
    isOverdue ? 'goal-card--overdue' : '',
    isEditing ? 'goal-card--editing' : '',
  ]
    .filter(Boolean)
    .join(' ');

  if (isEditing) {
    return (
      <article className={cardClass} aria-label={`Editing goal ${goal.title}`}>
        <form className="goal-edit-form" onSubmit={handleSave} noValidate>
          <div className="goal-edit-form__grid">
            <div className="goal-edit-form__field goal-edit-form__field--wide">
              <label htmlFor={`goal-title-${goal.id}`} className="goals-label">
                Title
              </label>
              <input
                id={`goal-title-${goal.id}`}
                maxLength={MAX_TITLE_LENGTH}
                type="text"
                className={`goals-input ${error ? 'goals-input--error' : ''}`}
                value={draft.title}
                onChange={(e) => updateDraft('title', e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') handleCancelEdit();
                }}
                autoFocus
              />
            </div>

            <div className="goal-edit-form__field">
              <label htmlFor={`goal-timeframe-${goal.id}`} className="goals-label">
                Timeframe
              </label>
              <select
                id={`goal-timeframe-${goal.id}`}
                className="goals-select"
                value={draft.timeframe}
                onChange={(e) => updateDraft('timeframe', e.target.value)}
              >
                {GOAL_TIMEFRAMES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="goal-edit-form__field">
              <label htmlFor={`goal-target-${goal.id}`} className="goals-label">
                Target
              </label>
              <input
                id={`goal-target-${goal.id}`}
                type="number"
                min="1"
                step="1"
                className="goals-input"
                value={draft.target}
                onChange={(e) => updateDraft('target', e.target.value)}
              />
            </div>

            <div className="goal-edit-form__field">
              <label htmlFor={`goal-unit-${goal.id}`} className="goals-label">
                Unit
              </label>
              <input
                id={`goal-unit-${goal.id}`}
                maxLength={MAX_UNIT_LENGTH}
                type="text"
                className="goals-input"
                placeholder="e.g., problems"
                value={draft.unit}
                onChange={(e) => updateDraft('unit', e.target.value)}
              />
            </div>

            <div className="goal-edit-form__field">
              <label htmlFor={`goal-due-${goal.id}`} className="goals-label">
                Due date
              </label>
              <input
                id={`goal-due-${goal.id}`}
                type="date"
                className="goals-input"
                value={draft.dueDate}
                onChange={(e) => updateDraft('dueDate', e.target.value)}
              />
            </div>

            <div className="goal-edit-form__field">
              <label htmlFor={`goal-scheduled-${goal.id}`} className="goals-label">
                Schedule <span className="goals-label__optional">(optional)</span>
              </label>
              <input
                id={`goal-scheduled-${goal.id}`}
                type="date"
                className="goals-input"
                value={draft.scheduledDate}
                onChange={(e) => updateDraft('scheduledDate', e.target.value)}
              />
            </div>

            <div className="goal-edit-form__field">
              <label htmlFor={`goal-time-${goal.id}`} className="goals-label">
                Due time <span className="goals-label__optional">(optional)</span>
              </label>
              <input
                id={`goal-time-${goal.id}`}
                type="time"
                className="goals-input"
                value={draft.dueTime}
                onChange={(e) => updateDraft('dueTime', e.target.value)}
              />
            </div>
          </div>

          {error && (
            <p className="goals-error" role="alert">
              {error}
            </p>
          )}

          <div className="goal-edit-form__actions">
            <button type="button" className="goals-btn goals-btn--ghost" onClick={handleCancelEdit}>
              <X size={15} /> Cancel
            </button>
            <button type="submit" className="goals-btn goals-btn--primary">
              <Check size={15} strokeWidth={2.5} /> Save changes
            </button>
          </div>
        </form>
      </article>
    );
  }

  return (
    <article className={cardClass} aria-label={goal.title}>
      <div className="goal-card__header">
        <div className="goal-card__title-group">
          <div className="goal-card__badges">
            <span
              className={`goal-badge goal-badge--${String(goal.timeframe).toLowerCase()}`}
            >
              {goal.timeframe}
            </span>
            {isCompleted && (
              <span className="goal-badge goal-badge--done">
                <CheckCircle2 size={11} aria-hidden="true" /> Completed
              </span>
            )}
            {isOverdue && (
              <span className="goal-badge goal-badge--overdue">
                <AlertTriangle size={11} aria-hidden="true" /> Overdue
              </span>
            )}
          </div>
          <h3 className="goal-card__title">{goal.title}</h3>
        </div>

        <div className="goal-card__actions">
          <button
            type="button"
            className="goal-icon-btn"
            onClick={handleStartEdit}
            aria-label={`Edit goal "${goal.title}"`}
            title="Edit goal"
          >
            <Pencil size={14} />
          </button>
          <button
            type="button"
            className="goal-icon-btn goal-icon-btn--danger"
            onClick={() => setConfirmingDelete(true)}
            aria-label={`Delete goal "${goal.title}"`}
            title="Delete goal"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <div className="goal-card__progress">
        <div className="goal-card__progress-top">
          <span className="goal-card__count">
            <strong>{current}</strong> / {target} {goal.unit}
          </span>
          <span className="goal-card__pct">{percentage}%</span>
        </div>
        <ProgressBar
          value={percentage}
          color={barColor}
          height={9}
          label={`${goal.title} progress`}
        />
      </div>

      <div className="goal-card__footer">
        <div className="goal-card__meta">
          {hasValidDue && (
            <span className="goal-card__meta-item">
              <Calendar size={12} aria-hidden="true" />
              Due {formatReadableDate(goal.dueDate)}
            </span>
          )}
          {goal.dueTime && (
            <span className="goal-card__meta-item">
              <Clock size={12} aria-hidden="true" />
              {goal.dueTime}
            </span>
          )}
        </div>

        <div className="goal-card__controls">
          <div className="goal-stepper" role="group" aria-label={`Adjust progress for ${goal.title}`}>
            <button
              type="button"
              className="goal-stepper__btn"
              onClick={() => onProgress(goal.id, -1)}
              disabled={current <= 0}
              aria-label={`Decrease progress for "${goal.title}"`}
              title="Decrease progress"
            >
              <Minus size={14} strokeWidth={2.6} />
            </button>
            <button
              type="button"
              className="goal-stepper__btn"
              onClick={() => onProgress(goal.id, 1)}
              disabled={current >= target}
              aria-label={`Increase progress for "${goal.title}"`}
              title="Increase progress"
            >
              <Plus size={14} strokeWidth={2.6} />
            </button>
          </div>

          {!isCompleted && (
            <button
              type="button"
              className="goals-btn goals-btn--success"
              onClick={() => onComplete(goal)}
              aria-label={`Mark "${goal.title}" as complete`}
            >
              <Check size={14} strokeWidth={2.8} /> Mark complete
            </button>
          )}
        </div>
      </div>

      {confirmingDelete && (
        <div className="goal-confirm" role="alertdialog" aria-label="Confirm goal deletion">
          <p className="goal-confirm__text">
            Delete &ldquo;{goal.title}&rdquo;? This can&rsquo;t be undone.
          </p>
          <div className="goal-confirm__actions">
            <button
              type="button"
              className="goals-btn goals-btn--ghost goals-btn--sm"
              onClick={() => setConfirmingDelete(false)}
              autoFocus
            >
              Cancel
            </button>
            <button
              type="button"
              className="goals-btn goals-btn--danger goals-btn--sm"
              onClick={handleConfirmDelete}
            >
              <Trash2 size={13} /> Delete
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

export default memo(GoalCard);
