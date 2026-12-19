import { Link } from 'react-router-dom';
import { ArrowLeft, BarChart3 } from 'lucide-react';
import { useDevTrack } from '../hooks/useDevTrack';
import './PhasePlaceholder.css';

export default function Analytics() {
  const { stats } = useDevTrack();

  return (
    <div className="phase-page">
      <div className="phase-banner">
        <span className="phase-banner__tag">Scheduled for Phase 3</span>
        <h2 className="phase-banner__title">
          <BarChart3 size={20} style={{ verticalAlign: '-3px', marginRight: '8px' }} />
          Analytics Deep Dive
        </h2>
        <p className="phase-banner__desc">
          Expanded Recharts visualizations — completed vs. pending topic ratios, weekly activity
          bar charts, and category comparisons — will be added in Phase 3.
        </p>

        <div className="phase-metrics">
          <div className="phase-metric">
            <p className="phase-metric__label">Overall Progress</p>
            <p className="phase-metric__value">{stats.overallProgress}%</p>
          </div>
          <div className="phase-metric">
            <p className="phase-metric__label">Learning Hours</p>
            <p className="phase-metric__value">{stats.totalHours}h</p>
          </div>
          <div className="phase-metric">
            <p className="phase-metric__label">Current Streak</p>
            <p className="phase-metric__value">{stats.streak}d</p>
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
