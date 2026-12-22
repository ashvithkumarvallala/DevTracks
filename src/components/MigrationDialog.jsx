import { useMemo, useState } from 'react';
import { useDevTrack } from '../hooks/useDevTrack';
import { useAuth } from '../hooks/useAuth';
import { buildImportPlan, importedByAnotherUser, rememberImport, rememberSkip } from '../data/legacyData';
import '../pages/PhasePlaceholder.css';

export default function MigrationDialog({ legacy, hasData, imported, onClose }) {
  const { importData, userId } = useDevTrack();
  const { user } = useAuth();
  const [excludeSample, setExcludeSample] = useState(true);
  const [includeProfile, setIncludeProfile] = useState(false);
  const [step, setStep] = useState('preview'); // preview | confirm | importing | done
  const [error, setError] = useState('');

  const plan = useMemo(
    () => buildImportPlan(legacy, { excludeSample, includeProfile }),
    [legacy, excludeSample, includeProfile]
  );
  // Once imported, the account has data; keep showing the success screen.
  const blocked = (step === 'preview' || step === 'confirm') && (imported || hasData);

  const startFresh = () => {
    rememberSkip(userId);
    onClose();
  };

  const runImport = async () => {
    setStep('importing');
    setError('');
    try {
      const result = await importData(plan.payload);
      if (result?.ok || result?.status === 'already_imported') {
        rememberImport(userId);
        setStep('done');
        return;
      }
      setError(result?.message || 'The import did not run.');
    } catch (failure) {
      setError(`Import failed, nothing was saved. ${failure.message}`);
    }
    setStep('preview');
  };

  return (
    <div className="data-overlay">
      <div className="data-dialog" role="dialog" aria-modal="true" aria-labelledby="migration-title">
        {step === 'done' ? (
          <>
            <h2 id="migration-title">Import complete</h2>
            <p>Your data is now in your account. The copy in this browser was kept as a backup.</p>
            <div className="data-actions">
              <button type="button" className="phase-btn" onClick={onClose}>Continue</button>
            </div>
          </>
        ) : (
          <>
            <h2 id="migration-title">DevTrack data found in this browser</h2>
            <p>Signed in as <strong>{user?.email}</strong>.</p>

            {blocked ? (
              <p>
                {imported
                  ? 'Data was already imported into this account.'
                  : 'This account already has data, so importing is turned off to avoid mixing or overwriting records.'}{' '}
                The browser copy is kept.
              </p>
            ) : (
              <>
                {importedByAnotherUser(userId) && (
                  <p className="data-warning">
                    This data was already imported into a different account on this browser. Import it
                    here only if it is yours.
                  </p>
                )}
                <dl className="data-counts">
                  {Object.entries(plan.counts).map(([key, count]) => (
                    <div key={key}>
                      <dt>{key}</dt>
                      <dd>{count}</dd>
                    </div>
                  ))}
                </dl>
                <p>Categories that your account already has are reused, not duplicated.</p>
                {plan.sampleCount > 0 && (
                  <label>
                    <input
                      type="checkbox"
                      checked={excludeSample}
                      disabled={step !== 'preview'}
                      onChange={(e) => setExcludeSample(e.target.checked)}
                    />{' '}
                    Leave out {plan.sampleCount} unchanged demo items (their dates were generated, not real)
                  </label>
                )}
                {plan.profile && (
                  <label>
                    <input
                      type="checkbox"
                      checked={includeProfile}
                      disabled={step !== 'preview'}
                      onChange={(e) => setIncludeProfile(e.target.checked)}
                    />{' '}
                    Replace my account name and theme with “{plan.profile.name}”, {plan.profile.theme}
                  </label>
                )}
                {plan.issues.length > 0 && (
                  <details>
                    <summary>{plan.issues.length} changes needed to import</summary>
                    <ul>{plan.issues.map((issue, i) => <li key={i}>{issue}</li>)}</ul>
                  </details>
                )}
                <p>If you start fresh and add data, you can no longer import into this account.</p>
              </>
            )}

            {error && <p className="data-warning" role="alert">{error}</p>}

            {step === 'importing' ? (
              <div role="status">
                <progress aria-label="Import progress" /> <span>Importing and reloading your data…</span>
              </div>
            ) : (
              <div className="data-actions">
                {blocked ? (
                  <button type="button" className="phase-btn" onClick={startFresh}>Keep account data</button>
                ) : step === 'confirm' ? (
                  <>
                    <button type="button" className="phase-btn" onClick={runImport}>Yes, import now</button>
                    <button type="button" className="phase-btn phase-btn--secondary" onClick={() => setStep('preview')}>
                      Back
                    </button>
                  </>
                ) : (
                  <>
                    <button type="button" className="phase-btn" disabled={!plan.importable} onClick={() => setStep('confirm')}>
                      Import existing DevTrack data
                    </button>
                    <button type="button" className="phase-btn phase-btn--secondary" onClick={startFresh}>
                      Start with a fresh account
                    </button>
                  </>
                )}
              </div>
            )}
            {step === 'confirm' && <p>Import the items above into {user?.email}? This can be done only once.</p>}
          </>
        )}
      </div>
    </div>
  );
}
