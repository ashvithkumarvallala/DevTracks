import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen } from 'lucide-react';
import { useDevTrack } from '../hooks/useDevTrack';
import ProgressBar from '../components/ProgressBar';
import './PhasePlaceholder.css';

export default function Learning() {
  const { stats } = useDevTrack();

  return (
    <div className="phase-page">
      <div className="phase-banner">
        <span className="phase-banner__tag">Scheduled for Phase 2</span>
        <h2 className="phase-banner__title">
          <BookOpen size={20} style={{ verticalAlign: '-3px', marginRight: '8px' }} />
          My Learning Workspace
        </h2>
        <p className="phase-banner__desc">
          Phase 1 delivers the shell, navigation, LocalStorage state layer, and Dashboard.
          In Phase 2, this page will include full topic CRUD (add, complete, delete) across
          Python, Java, DSA, Machine Learning, and Web Development.
        </p>

        <div className="phase-metrics">
          {stats.categoryProgress.map((cat) => (
            <div key={cat.id} className="phase-metric">
              <p className="phase-metric__label">{cat.id === 'dsa' ? 'DSA' : cat.name}</p>
              <p className="phase-metric__value">
                {cat.completed}/{cat.total}
              </p>
              <div style={{ marginTop: '8px' }}>
                <ProgressBar value={cat.percentage} color={cat.color} height={6} />
              </div>
            </div>
          ))}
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
