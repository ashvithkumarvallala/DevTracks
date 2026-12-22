import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import AuthShell from '../components/AuthShell';
import AuthField from '../components/AuthField';
import { useAuth } from '../hooks/useAuth';
import { PASSWORD_MIN_LENGTH, validateSignupForm } from '../utils/authHelpers';

export default function Signup() {
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldError, setFieldError] = useState(null);
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmationEmail, setConfirmationEmail] = useState('');

  const clearErrors = () => {
    if (fieldError) setFieldError(null);
    if (formError) setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    const problem = validateSignupForm({ name, email, password, confirmPassword });
    if (problem) {
      setFieldError(problem);
      setFormError('');
      return;
    }

    setFieldError(null);
    setFormError('');
    setIsSubmitting(true);
    const result = await signUp({ name, email, password });
    setIsSubmitting(false);

    if (!result.ok) {
      setFormError(result.error);
      return;
    }

    // Without email confirmation the session starts immediately and PublicOnlyRoute
    // redirects into the app. With confirmation on, ask the user to check their inbox.
    if (result.needsEmailConfirmation) {
      setConfirmationEmail(email.trim());
    }
  };

  if (confirmationEmail) {
    return (
      <AuthShell
        title="Check your email"
        footer={
          <>
            Already confirmed? <Link to="/login">Log in</Link>
          </>
        }
      >
        <div className="auth-alert auth-alert--success" role="status">
          <MailCheck size={20} aria-hidden="true" />
          <p>
            We sent a confirmation link to <strong>{confirmationEmail}</strong>. Open it to
            activate your account, then log in.
          </p>
        </div>
        <p className="auth-hint auth-hint--block">
          Nothing in your inbox? Check the spam folder and allow a minute or two.
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start tracking your learning, tasks and goals."
      footer={
        <>
          Already have an account? <Link to="/login">Log in</Link>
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
          id="signup-name"
          name="name"
          label="Name"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            clearErrors();
          }}
          error={fieldError?.field === 'name' ? fieldError.message : ''}
          autoComplete="name"
          autoFocus
          placeholder="Alex Morgan"
          disabled={isSubmitting}
        />

        <AuthField
          id="signup-email"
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
          placeholder="you@example.com"
          disabled={isSubmitting}
        />

        <AuthField
          id="signup-password"
          name="password"
          label="Password"
          type="password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            clearErrors();
          }}
          error={fieldError?.field === 'password' ? fieldError.message : ''}
          hint={`At least ${PASSWORD_MIN_LENGTH} characters.`}
          autoComplete="new-password"
          disabled={isSubmitting}
        />

        <AuthField
          id="signup-confirm-password"
          name="confirmPassword"
          label="Confirm password"
          type="password"
          value={confirmPassword}
          onChange={(event) => {
            setConfirmPassword(event.target.value);
            clearErrors();
          }}
          error={fieldError?.field === 'confirmPassword' ? fieldError.message : ''}
          autoComplete="new-password"
          disabled={isSubmitting}
        />

        <button type="submit" className="auth-submit" disabled={isSubmitting}>
          {isSubmitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </AuthShell>
  );
}
