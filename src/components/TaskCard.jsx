import { Check } from 'lucide-react';
import { getRelativeTime } from '../utils/dateHelpers';

export default function TaskCard({ task, onToggle }) {
  const priorityLabel = {
    high: 'High',
    medium: 'Med',
    low: 'Low',
  }[task.priority] || 'Med';

  return (
    <div className={`task-row ${task.completed ? 'task-row--completed' : ''}`}>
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
          <span>{getRelativeTime(task.createdAt)}</span>
        </div>
      </div>

      <span className={`task-row__priority task-row__priority--${task.priority}`}>
        {priorityLabel}
      </span>
    </div>
  );
}
