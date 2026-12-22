import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

// Labelled text input used by the login and signup forms. A password field gets a
// show/hide toggle automatically.
export default function AuthField({
  id,
  name,
  label,
  type = 'text',
  value,
  onChange,
  error,
  hint,
  autoComplete,
  autoFocus = false,
  placeholder,
  disabled = false,
}) {
  const [isRevealed, setIsRevealed] = useState(false);
  const isPassword = type === 'password';
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = error ? errorId : hint ? hintId : undefined;

  const inputClass = [
    'auth-input',
    isPassword ? 'auth-input--with-toggle' : '',
    error ? 'auth-input--error' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="auth-field">
      <label className="auth-label" htmlFor={id}>
        {label}
      </label>

      <div className="auth-input-wrap">
        <input
          id={id}
          name={name || id}
          type={isPassword && isRevealed ? 'text' : type}
          className={inputClass}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          placeholder={placeholder}
          disabled={disabled}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
        />

        {isPassword && (
          <button
            type="button"
            className="auth-reveal-btn"
            onClick={() => setIsRevealed((prev) => !prev)}
            aria-label={isRevealed ? 'Hide password' : 'Show password'}
            aria-pressed={isRevealed}
          >
            {isRevealed ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        )}
      </div>

      {error ? (
        <p id={errorId} className="auth-field-error">
          {error}
        </p>
      ) : (
        hint && (
          <p id={hintId} className="auth-hint">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
