import { Check, Trash2, Calendar, Clock } from 'lucide-react';
import { memo } from 'react';
import './TaskCard.css';
import { formatReadableDate, getRelativeTime, isDateOverdue } from '../utils/dateHelpers';

function TaskCard({
  task,
  onToggle,
  onDelete,
  showFullDate = false,
}) {
  const priorityLabel = {
    high: 'High',
    medium: 'Med',
    low: 'Low',
  }[task.priority] || 'Med';

  const dateText = showFullDate
    ? formatReadableDate(task.createdAt)
    : getRelativeTime(task.createdAt);

  const overdue = !task.completed && task.dueDate && isDateOverdue(task.dueDate);
  const dueLabel = task.dueDate ? formatReadableDate(task.dueDate) : '';
  const scheduledLabel =
    task.scheduledDate && (!task.dueDate || task.scheduledDate.slice(0, 10) !== task.dueDate.slice(0, 10))
      ? formatReadableDate(task.scheduledDate)
      : '';

  return (
    <div className={`task-row ${task.completed ? 'task-row--completed' : ''} ${overdue ? 'task-row--overdue' : ''}`}>
      <button
        type="button"
        className={`task-row__check ${task.completed ? 'task-row__check--done' : ''}`}
        onClick={() => onToggle(task.id)}
        aria-label={
          task.completed
            ? `Mark "${task.title}" as pending`
            : `Mark "${task.title}" as completed`
        }
        aria-pressed={task.completed}
      >
        {task.completed && <Check size={13} strokeWidth={3} />}
      </button>

      <div className="task-row__body">
        <p className="task-row__title">{task.title}</p>
        <div className="task-row__meta">
          <span className="task-row__category">{task.category}</span>
          <span className="task-row__dot" aria-hidden="true">·</span>
          <span className="task-row__date">
            {showFullDate && <Calendar size={11} aria-hidden="true" />}
            {dateText}
          </span>
          {dueLabel && (
            <>
              <span className="task-row__dot" aria-hidden="true">·</span>
              <span className={`task-row__due ${overdue ? 'task-row__due--overdue' : ''}`}>
                <Clock size={11} aria-hidden="true" />
                {overdue ? 'Overdue ' : 'Due '}
                {dueLabel}
                {task.dueTime ? ` ${task.dueTime}` : ''}
              </span>
            </>
          )}
          {scheduledLabel && (
            <>
              <span className="task-row__dot" aria-hidden="true">·</span>
              <span className="task-row__scheduled">
                Sched {scheduledLabel}
              </span>
            </>
          )}
        </div>
      </div>

      <span className={`task-row__priority task-row__priority--${task.priority}`}>
        {priorityLabel}
      </span>

      {onDelete && (
        <button
          type="button"
          className="task-row__delete"
          onClick={() => onDelete(task.id)}
          aria-label={`Delete task "${task.title}"`}
          title="Delete task"
        >
          <Trash2 size={15} />
        </button>
      )}
    </div>
  );
}

// Task lists can be long; skip re-rendering rows whose task did not change.
export default memo(TaskCard);
