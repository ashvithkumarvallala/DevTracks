import { Link, useNavigate } from 'react-router-dom';
import { Calendar, ArrowUpRight, ChevronRight, CheckCircle2 } from 'lucide-react';
import { formatShortDate } from '../utils/dateHelpers';

const MAX_VISIBLE_GOALS = 4;

// `goals` is the context's `stats.upcomingGoals` (active only, due-date sorted, with
// `percentage` and `isOverdue` already calculated). `summary` carries the goal counts from `stats`.
export default function UpcomingGoalsPanel({
  goals = [],
  summary = { total: 0, active: 0, completed: 0, overdue: 0 },
  showSummary = true,
}) {
  const navigate = useNavigate();
  const visibleGoals = goals.slice(0, MAX_VISIBLE_GOALS);
  const hasMoreActive = summary.active > MAX_VISIBLE_GOALS;

  const getDueLabel = (goal) => {
    if (!goal.dueDate || Number.isNaN(new Date(goal.dueDate).getTime())) {
      return 'No due date';
    }
    return formatShortDate(goal.dueDate);
  };

  return (
    <section className="side-section" aria-label="Upcoming learning goals">
      <div className="side-section__header">
        <div>
          <h2 className="side-section__title">Upcoming goals</h2>
          {showSummary && summary.total > 0 && (
            <p className="side-section__subtitle side-section__stats">
              <span>{summary.active} active</span>
              <span aria-hidden="true">·</span>
              <span className={summary.overdue > 0 ? 'side-section__stat--overdue' : undefined}>
                {summary.overdue} overdue
              </span>
              <span aria-hidden="true">·</span>
              <span>{summary.completed} completed</span>
            </p>
          )}
        </div>
        <button
          type="button"
          className="side-section__icon-btn"
          onClick={() => navigate('/goals')}
          aria-label="Open goals page"
          title="View and manage goals"
        >
          <Calendar size={17} strokeWidth={2.2} />
        </button>
      </div>

      {visibleGoals.length > 0 ? (
        <ul className="goals-list">
          {visibleGoals.map((goal) => (
            <li
              key={goal.id}
              className={`goals-list__item ${goal.isOverdue ? 'goals-list__item--overdue' : ''}`}
            >
              <Link to="/goals" className="goals-list__link">
                <div className="goals-list__date">
                  <span className="goals-list__day">{getDueLabel(goal)}</span>
                  <span className="goals-list__time">
                    {goal.current}/{goal.target} {goal.unit}
                  </span>
                </div>

                <div className="goals-list__content">
                  <span className="goals-list__title">{goal.title}</span>
                  <span className="goals-list__meta">
                    {goal.isOverdue && <span className="goals-list__badge">Overdue</span>}
                    {goal.timeframe} · {goal.percentage}% complete
                  </span>
                </div>

                <ArrowUpRight size={17} className="goals-list__arrow" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      ) : summary.total > 0 ? (
        <div className="side-empty side-empty--done">
          <CheckCircle2 size={20} aria-hidden="true" />
          <p>All goals completed. Add a new goal to keep the momentum going.</p>
          <Link to="/goals" className="side-empty__link">
            Add a new goal
          </Link>
        </div>
      ) : (
        <p className="side-empty">No upcoming goals yet. Set a target to stay on track.</p>
      )}

      <Link to="/goals" className="side-section__more">
        See all goals{hasMoreActive ? ` (${summary.active} active)` : ''}{' '}
        <ChevronRight size={15} />
      </Link>
    </section>
  );
}
