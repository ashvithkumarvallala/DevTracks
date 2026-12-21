import './Auth.css';

// Full-screen placeholder shown while the saved session is being restored.
export default function AuthLoading() {
  return (
    <div className="auth-loading" role="status" aria-live="polite">
      <span className="auth-spinner" aria-hidden="true" />
      <span>Loading your workspace…</span>
    </div>
  );
}
