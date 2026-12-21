import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Settings as SettingsIcon, Sun, Moon } from 'lucide-react';
import { useDevTrack } from '../hooks/useDevTrack';
import { useAuth } from '../hooks/useAuth';
import { readLegacyData } from '../data/legacyData';
import './PhasePlaceholder.css';

export default function Settings() {
  const { data, toggleTheme, updateProfile, openMigration } = useDevTrack();
  const { user } = useAuth();
  const isDark = data.preferences.theme === 'dark';
  const [name, setName] = useState(data.profile.name);
  const [role, setRole] = useState(data.profile.role);
  const [error, setError] = useState('');
  const [legacy] = useState(readLegacyData);

  const handleSubmit = (event) => {
    event.preventDefault();
    const result = updateProfile({ name, role });
    setError(result.ok ? '' : result.error);
  };

  return (
    <div className="phase-page">
      <form className="phase-banner" onSubmit={handleSubmit} noValidate>
        <h2 className="phase-banner__title">
          <SettingsIcon size={20} style={{ verticalAlign: '-3px', marginRight: '8px' }} />
          Profile & Preferences
        </h2>
        <p className="phase-banner__desc">Signed in as {user?.email}</p>
        <label className="settings-field">
          Name
          <input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="settings-field">
          Role
          <input value={role} maxLength={120} onChange={(e) => setRole(e.target.value)} />
        </label>
        {error && <p className="data-warning" role="alert">{error}</p>}
        <div className="phase-banner__actions">
          <button type="submit" className="phase-btn">Save profile</button>
          <button type="button" onClick={toggleTheme} className="phase-btn phase-btn--secondary">
            {isDark ? <Sun size={16} /> : <Moon size={16} />}
            Switch to {isDark ? 'Light' : 'Dark'} Theme
          </button>
          <Link to="/" className="phase-btn phase-btn--secondary">
            <ArrowLeft size={16} /> Back to Dashboard
          </Link>
        </div>
      </form>

      {legacy.exists && (
        <section className="phase-banner">
          <h2 className="phase-banner__title">Data saved in this browser</h2>
          <p className="phase-banner__desc">
            {legacy.corrupt
              ? 'Old DevTrack data was found but cannot be read. It has been left untouched.'
              : data.migrationRecord
                ? 'This account has already imported browser data. The original copy is kept as a backup.'
                : 'Review the old DevTrack data stored in this browser. Nothing is imported without your confirmation.'}
          </p>
          {!legacy.corrupt && !data.migrationRecord && (
            <div className="phase-banner__actions">
              <button type="button" className="phase-btn" onClick={openMigration}>Review saved data</button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
