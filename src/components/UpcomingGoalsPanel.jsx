import { Link, useNavigate } from 'react-router-dom';
import { Calendar, ArrowUpRight, ChevronRight } from 'lucide-react';
import { formatShortDate } from '../utils/dateHelpers';

export default function UpcomingGoalsPanel({ goals }) {
  const navigate = useNavigate();

  return (
    <section className="side-section" aria-label="Upcoming learning goals">
      <div className="side-section__header">
        <div>
          <h2 className="side-section__title">Upcoming goals</h2>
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

      {goals.length > 0 ? (
        <ul className="goals-list">
          {goals.slice(0, 4).map((goal) => {
            const pct = goal.target
              ? Math.min(100, Math.round((goal.current / goal.target) * 100))
              : 0;
            return (
              <li key={goal.id} className="goals-list__item">
                <Link to="/goals" className="goals-list__link">
                  <div className="goals-list__date">
                    <span className="goals-list__day">
                      {formatShortDate(goal.dueDate)}
                    </span>
                    <span className="goals-list__time">
                      {goal.current}/{goal.target} {goal.unit}
                    </span>
                  </div>

                  <div className="goals-list__content">
                    <span className="goals-list__title">{goal.title}</span>
                    <span className="goals-list__meta">
                      {goal.timeframe} · {pct}% complete
                    </span>
                  </div>

                  <ArrowUpRight size={17} className="goals-list__arrow" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="side-empty">No upcoming goals yet. Set a target to stay on track.</p>
      )}

      <Link to="/goals" className="side-section__more">
        See all goals <ChevronRight size={15} />
      </Link>
    </section>
  );
}
