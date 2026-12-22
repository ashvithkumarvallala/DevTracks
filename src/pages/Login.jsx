import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import AuthField from '../components/AuthField';
import { useAuth } from '../hooks/useAuth';
import { validateLoginForm } from '../utils/authHelpers';

export default function Login() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldError, setFieldError] = useState(null);
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const clearErrors = () => {
    if (fieldError) setFieldError(null);
    if (formError) setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    const problem = validateLoginForm({ email, password });
    if (problem) {
      setFieldError(problem);
      setFormError('');
      return;
    }

    setFieldError(null);
    setFormError('');
    setIsSubmitting(true);
    const result = await signIn({ email, password });
    setIsSubmitting(false);

    // On success the auth listener updates the session and PublicOnlyRoute redirects.
    if (!result.ok) setFormError(result.error);
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to continue to your dashboard."
      footer={
        <>
          New to DevTrack? <Link to="/signup">Create an account</Link>
        </>
      }
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {formError && (
          <p className="auth-alert auth-alert--error" role="alert">
            {formError}
          </p>
        )}

        <AuthField
          id="login-email"
          name="email"
          label="Email"
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            clearErrors();
          }}
          error={fieldError?.field === 'email' ? fieldError.message : ''}
          autoComplete="email"
          autoFocus
          placeholder="you@example.com"
          disabled={isSubmitting}
        />

        <AuthField
          id="login-password"
          name="password"
          label="Password"
          type="password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            clearErrors();
          }}
          error={fieldError?.field === 'password' ? fieldError.message : ''}
          autoComplete="current-password"
          disabled={isSubmitting}
        />

        <button type="submit" className="auth-submit" disabled={isSubmitting}>
          {isSubmitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>
    </AuthShell>
  );
}
