import { Component } from 'react';
import './Auth.css';
import './DataGate.css';
import '../pages/PhasePlaceholder.css';

// Catches render errors and failed lazy-page downloads (for example after a new deployment
// replaced the old files) so the person sees a recovery screen instead of a blank page.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    // Only the error name is logged: messages can include user-entered text.
    console.error('DevTrack page failed to render:', error?.name || 'Error');
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="auth-loading" role="alert">
        <p>This page could not be loaded. Check your connection and try again.</p>
        <div className="data-actions">
          <button type="button" className="phase-btn" onClick={() => window.location.reload()}>
            Reload page
          </button>
          <a className="phase-btn phase-btn--secondary" href="/">
            Back to dashboard
          </a>
        </div>
      </div>
    );
  }
}
