import { Link } from 'react-router-dom';
import { ArrowLeft, Settings as SettingsIcon, Sun, Moon } from 'lucide-react';
import { useDevTrack } from '../hooks/useDevTrack';
import './PhasePlaceholder.css';

export default function Settings() {
  const { data, toggleTheme } = useDevTrack();
  const isDark = data.preferences?.theme === 'dark';

  return (
    <div className="phase-page">
      <div className="phase-banner">
        <span className="phase-banner__tag">Scheduled for Phase 4</span>
        <h2 className="phase-banner__title">
          <SettingsIcon size={20} style={{ verticalAlign: '-3px', marginRight: '8px' }} />
          Settings & Preferences
        </h2>
        <p className="phase-banner__desc">
          Username editing and reset-data confirmation dialogs will be added in Phase 4. You
          can already toggle the theme below or from the header icon.
        </p>

        <div className="phase-metrics">
          <div className="phase-metric">
            <p className="phase-metric__label">Profile Name</p>
            <p className="phase-metric__value">{data.profile.name}</p>
          </div>
          <div className="phase-metric">
            <p className="phase-metric__label">Current Theme</p>
            <p className="phase-metric__value">{isDark ? 'Dark' : 'Light'}</p>
          </div>
        </div>

        <div className="phase-banner__actions">
          <button type="button" onClick={toggleTheme} className="phase-btn">
            {isDark ? <Sun size={16} /> : <Moon size={16} />}
            Switch to {isDark ? 'Light' : 'Dark'} Theme
          </button>
          <Link to="/" className="phase-btn phase-btn--secondary">
            <ArrowLeft size={16} /> Back to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
