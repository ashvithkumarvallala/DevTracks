import { Link } from 'react-router-dom';
import { ArrowLeft, CheckSquare } from 'lucide-react';
import { useDevTrack } from '../hooks/useDevTrack';
import './PhasePlaceholder.css';

export default function Tasks() {
  const { stats } = useDevTrack();

  return (
    <div className="phase-page">
      <div className="phase-banner">
        <span className="phase-banner__tag">Scheduled for Phase 2</span>
        <h2 className="phase-banner__title">
          <CheckSquare size={20} style={{ verticalAlign: '-3px', marginRight: '8px' }} />
          Daily Tasks Manager
        </h2>
        <p className="phase-banner__desc">
          Task creation, priority filters, deletion, and creation dates will be built here in
          Phase 2. Meanwhile, you can toggle today&rsquo;s tasks directly from the Dashboard.
        </p>

        <div className="phase-metrics">
          <div className="phase-metric">
            <p className="phase-metric__label">Total Tasks</p>
            <p className="phase-metric__value">{stats.totalTasks}</p>
          </div>
          <div className="phase-metric">
            <p className="phase-metric__label">Pending</p>
            <p className="phase-metric__value">{stats.pendingTasks}</p>
          </div>
          <div className="phase-metric">
            <p className="phase-metric__label">Completed</p>
            <p className="phase-metric__value">{stats.completedTasks}</p>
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
