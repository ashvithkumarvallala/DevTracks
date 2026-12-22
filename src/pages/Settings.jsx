import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Settings as SettingsIcon,
  Sun,
  Moon,
  Bell,
  SlidersHorizontal,
  RotateCcw,
} from 'lucide-react';
import { useDevTrack } from '../hooks/useDevTrack';
import { useAuth } from '../hooks/useAuth';
import { readLegacyData } from '../data/legacyData';
import { DASHBOARD_WIDGETS, NOTIFICATION_LEAD_OPTIONS } from '../utils/constants';
import DashboardCustomizer from '../components/DashboardCustomizer';
import './PhasePlaceholder.css';

export default function Settings() {
  const {
    data,
    dashboardConfig,
    notificationPrefs,
    toggleTheme,
    updateProfile,
    updateNotificationPrefs,
    updateDashboardConfig,
    resetDashboardConfig,
    openMigration,
  } = useDevTrack();
  const { user } = useAuth();
  const isDark = data.preferences.theme === 'dark';

  const [name, setName] = useState(data.profile.name);
  const [role, setRole] = useState(data.profile.role);
  const [error, setError] = useState('');
  const [legacy] = useState(readLegacyData);

  const [notifDraft, setNotifDraft] = useState(notificationPrefs);
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);

  useEffect(() => {
    setName(data.profile.name);
    setRole(data.profile.role);
  }, [data.profile.name, data.profile.role]);

  useEffect(() => {
    setNotifDraft(notificationPrefs);
  }, [notificationPrefs]);

  const handleSubmit = (event) => {
    event.preventDefault();
    const result = updateProfile({ name, role });
    setError(result.ok ? '' : result.error);
  };

  const handleSaveNotifPrefs = (event) => {
    event.preventDefault();
    updateNotificationPrefs(notifDraft);
  };

  const hiddenCount = dashboardConfig.hiddenWidgets?.length || 0;
  const visibleCount = DASHBOARD_WIDGETS.length - hiddenCount;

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

      {/* Phase 5: Notification Preferences */}
      <form className="phase-banner" onSubmit={handleSaveNotifPrefs}>
        <h2 className="phase-banner__title">
          <Bell size={20} style={{ verticalAlign: '-3px', marginRight: '8px' }} />
          Notification Preferences
        </h2>
        <p className="phase-banner__desc">
          Control in-app deadline reminders generated from your saved tasks and goals.
          Reminders are deduplicated per item and due date so refreshing never creates duplicates.
        </p>

        <div className="settings-toggles">
          <label className="settings-toggle">
            <input
              type="checkbox"
              checked={notifDraft.enabled}
              onChange={(e) => setNotifDraft((p) => ({ ...p, enabled: e.target.checked }))}
            />
            <span>
              <strong>Enable in-app reminders</strong>
              <small>Master switch for deadline notifications in the header bell</small>
            </span>
          </label>

          <label className={`settings-toggle ${!notifDraft.enabled ? 'settings-toggle--disabled' : ''}`}>
            <input
              type="checkbox"
              disabled={!notifDraft.enabled}
              checked={notifDraft.taskUpcoming}
              onChange={(e) => setNotifDraft((p) => ({ ...p, taskUpcoming: e.target.checked }))}
            />
            <span>
              <strong>Upcoming task deadlines</strong>
              <small>Alert before a task due date arrives</small>
            </span>
          </label>

          <label className={`settings-toggle ${!notifDraft.enabled ? 'settings-toggle--disabled' : ''}`}>
            <input
              type="checkbox"
              disabled={!notifDraft.enabled}
              checked={notifDraft.taskOverdue}
              onChange={(e) => setNotifDraft((p) => ({ ...p, taskOverdue: e.target.checked }))}
            />
            <span>
              <strong>Overdue tasks</strong>
              <small>Remind when an incomplete task passes its due date</small>
            </span>
          </label>

          <label className={`settings-toggle ${!notifDraft.enabled ? 'settings-toggle--disabled' : ''}`}>
            <input
              type="checkbox"
              disabled={!notifDraft.enabled}
              checked={notifDraft.goalUpcoming}
              onChange={(e) => setNotifDraft((p) => ({ ...p, goalUpcoming: e.target.checked }))}
            />
            <span>
              <strong>Approaching goal deadlines</strong>
              <small>Alert when an incomplete goal is due soon</small>
            </span>
          </label>

          <label className={`settings-toggle ${!notifDraft.enabled ? 'settings-toggle--disabled' : ''}`}>
            <input
              type="checkbox"
              disabled={!notifDraft.enabled}
              checked={notifDraft.goalOverdue}
              onChange={(e) => setNotifDraft((p) => ({ ...p, goalOverdue: e.target.checked }))}
            />
            <span>
              <strong>Overdue goals</strong>
              <small>Remind when an incomplete goal passes its due date</small>
            </span>
          </label>
        </div>

        <label className="settings-field">
          Remind me ahead of time
          <select
            value={notifDraft.leadDays}
            disabled={!notifDraft.enabled}
            onChange={(e) => setNotifDraft((p) => ({ ...p, leadDays: Number(e.target.value) }))}
          >
            {NOTIFICATION_LEAD_OPTIONS.map((days) => (
              <option key={days} value={days}>
                {days === 1 ? '1 day before due date' : `${days} days before due date`}
              </option>
            ))}
          </select>
        </label>

        <div className="phase-banner__actions">
          <button type="submit" className="phase-btn">Save notification settings</button>
        </div>
      </form>

      {/* Phase 5: Dashboard Personalization */}
      <section className="phase-banner">
        <h2 className="phase-banner__title">
          <SlidersHorizontal size={20} style={{ verticalAlign: '-3px', marginRight: '8px' }} />
          Dashboard Personalization
        </h2>
        <p className="phase-banner__desc">
          {visibleCount} of {DASHBOARD_WIDGETS.length} dashboard widgets are currently visible.
          Your layout and visible productivity statistics are saved to your account.
        </p>
        <div className="phase-banner__actions">
          <button
            type="button"
            className="phase-btn"
            onClick={() => setIsCustomizerOpen(true)}
          >
            <SlidersHorizontal size={16} /> Customize layout
          </button>
          <button
            type="button"
            className="phase-btn phase-btn--secondary"
            onClick={resetDashboardConfig}
          >
            <RotateCcw size={16} /> Reset to default
          </button>
        </div>
      </section>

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

      {isCustomizerOpen && (
        <DashboardCustomizer
          config={dashboardConfig}
          onSave={updateDashboardConfig}
          onReset={resetDashboardConfig}
          onClose={() => setIsCustomizerOpen(false)}
        />
      )}
    </div>
  );
}
