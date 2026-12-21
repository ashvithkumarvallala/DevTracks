import { TriangleAlert } from 'lucide-react';
import AuthShell from '../components/AuthShell';
import { supabaseConfigError } from '../lib/supabaseClient';

// Shown instead of the app when the Supabase environment variables are missing or invalid,
// so the problem is explained rather than appearing as a blank page or console crash.
export default function ConfigError() {
  return (
    <AuthShell
      title="Supabase isn't set up yet"
      subtitle="DevTrack needs your Supabase project details before it can start."
    >
      <div className="auth-alert auth-alert--error" role="alert">
        <TriangleAlert size={20} aria-hidden="true" />
        <p>{supabaseConfigError}</p>
      </div>

      <ol className="auth-steps">
        <li>
          Copy <code>.env.example</code> to <code>.env.local</code> in the project root.
        </li>
        <li>
          In Supabase, open <strong>Project Settings → API</strong> and copy the Project URL and
          the publishable key.
        </li>
        <li>
          Paste them into <code>.env.local</code> as <code>VITE_SUPABASE_URL</code> and{' '}
          <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>.
        </li>
        <li>
          Stop <code>npm run dev</code> and start it again. Vite reads this file only at startup.
        </li>
      </ol>

      <p className="auth-hint auth-hint--block">
        Only use the publishable key. Never put the secret or service_role key in this file.
      </p>
    </AuthShell>
  );
}
