import { Link } from 'react-router-dom';
import { ArrowLeft, Target } from 'lucide-react';
import { useDevTrack } from '../hooks/useDevTrack';
import './PhasePlaceholder.css';

export default function Goals() {
  const { data } = useDevTrack();
  const weekly = data.goals.filter((g) => g.timeframe === 'Weekly').length;
  const monthly = data.goals.filter((g) => g.timeframe === 'Monthly').length;

  return (
    <div className="phase-page">
      <div className="phase-banner">
        <span className="phase-banner__tag">Scheduled for Phase 3</span>
        <h2 className="phase-banner__title">
          <Target size={20} style={{ verticalAlign: '-3px', marginRight: '8px' }} />
          Learning Goals
        </h2>
        <p className="phase-banner__desc">
          Full weekly and monthly goal creation, target updates, and completion tracking will
          land in Phase 3, synced live with the Upcoming Goals panel on your Dashboard.
        </p>

        <div className="phase-metrics">
          <div className="phase-metric">
            <p className="phase-metric__label">Active Goals</p>
            <p className="phase-metric__value">{data.goals.length}</p>
          </div>
          <div className="phase-metric">
            <p className="phase-metric__label">Weekly</p>
            <p className="phase-metric__value">{weekly}</p>
          </div>
          <div className="phase-metric">
            <p className="phase-metric__label">Monthly</p>
            <p className="phase-metric__value">{monthly}</p>
          </div>
        </div>

        <div className="phase-banner__actions">
          <Link to="/" className="phase-btn">
            <ArrowLeft size={16} /> Back to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
