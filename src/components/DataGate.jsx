import { useEffect, useState } from 'react';
import { useDevTrack } from '../hooks/useDevTrack';
import { useAuth } from '../hooks/useAuth';
import { hasAccountData, importedByAnotherUser, readLegacyData, wasSkipped } from '../data/legacyData';
import AuthLoading from './AuthLoading';
import MigrationDialog from './MigrationDialog';
import './DataGate.css';
import '../pages/PhasePlaceholder.css'; // .phase-btn is used by the load-error screen

function Toast({ notice, onDismiss }) {
  useEffect(() => {
    if (notice.type !== 'success') return undefined;
    const timer = setTimeout(() => onDismiss(notice.id), 3000);
    return () => clearTimeout(timer);
  }, [notice, onDismiss]);

  return (
    <div className={`toast toast--${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'}>
      <span>{notice.message}</span>
      <button type="button" onClick={() => onDismiss(notice.id)} aria-label="Dismiss message">×</button>
    </div>
  );
}

// Holds back the app until this user's data has loaded, and hosts messages and migration.
export default function DataGate({ children }) {
  const {
    data, status, loadError, saving, notices, dismissNotice, reload, userId,
    migrationRequested, openMigration, closeMigration,
  } = useDevTrack();
  const { signOut } = useAuth();
  const [legacy] = useState(readLegacyData);
  const [prompted, setPrompted] = useState(false);

  useEffect(() => {
    if (status !== 'ready' || prompted) return;
    setPrompted(true);
    if (
      legacy.exists && !legacy.corrupt && !data.migrationRecord &&
      !wasSkipped(userId) && !importedByAnotherUser(userId)
    ) {
      openMigration();
    }
  }, [status, prompted, legacy, data.migrationRecord, userId, openMigration]);

  if (status === 'loading') return <AuthLoading />;

  if (status === 'error') {
    return (
      <div className="auth-loading" role="alert">
        <p>Your data could not be loaded. {loadError}</p>
        <div className="data-actions">
          <button type="button" className="phase-btn" onClick={() => reload()}>Try again</button>
          <button type="button" className="phase-btn phase-btn--secondary" onClick={signOut}>Log out</button>
        </div>
      </div>
    );
  }

  return (
    <>
      {children}
      {migrationRequested && legacy.exists && !legacy.corrupt && (
        <MigrationDialog
          legacy={legacy.value}
          hasData={hasAccountData(data)}
          imported={Boolean(data.migrationRecord)}
          onClose={closeMigration}
        />
      )}
      <div className="toast-stack" aria-live="polite">
        {saving > 0 && <div className="toast">Saving…</div>}
        {notices.map((notice) => (
          <Toast key={notice.id} notice={notice} onDismiss={dismissNotice} />
        ))}
      </div>
    </>
  );
}
