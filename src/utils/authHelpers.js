// Pure helpers for the authentication screens: form validation and friendly error messages.

export const PASSWORD_MIN_LENGTH = 8;
export const NAME_MAX_LENGTH = 50;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(value) {
  return EMAIL_PATTERN.test(String(value ?? '').trim());
}

// Each validator returns null when valid, or { field, message } for the first problem found.
export function validateLoginForm({ email, password }) {
  if (!String(email ?? '').trim()) {
    return { field: 'email', message: 'Enter your email address.' };
  }
  if (!isValidEmail(email)) {
    return { field: 'email', message: 'Enter a valid email address.' };
  }
  if (!password) {
    return { field: 'password', message: 'Enter your password.' };
  }
  return null;
}

export function validateSignupForm({ name, email, password, confirmPassword }) {
  const trimmedName = String(name ?? '').trim();
  if (trimmedName.length < 2) {
    return { field: 'name', message: 'Enter your name (at least 2 characters).' };
  }
  if (trimmedName.length > NAME_MAX_LENGTH) {
    return { field: 'name', message: `Name must be ${NAME_MAX_LENGTH} characters or fewer.` };
  }
  if (!String(email ?? '').trim()) {
    return { field: 'email', message: 'Enter your email address.' };
  }
  if (!isValidEmail(email)) {
    return { field: 'email', message: 'Enter a valid email address.' };
  }
  if (!password || password.length < PASSWORD_MIN_LENGTH) {
    return {
      field: 'password',
      message: `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`,
    };
  }
  if (password !== confirmPassword) {
    return { field: 'confirmPassword', message: 'The passwords do not match.' };
  }
  return null;
}

const NETWORK_MESSAGE =
  'Could not reach Supabase. Check your internet connection and the project URL in .env.local.';
const RATE_LIMIT_MESSAGE = 'Too many attempts. Wait a minute, then try again.';

// Supabase error `code` values (supabase-js v2) mapped to plain-language messages.
const MESSAGES_BY_CODE = {
  invalid_credentials: 'Incorrect email or password.',
  email_not_confirmed:
    'Confirm your email address first. Check your inbox for the confirmation link.',
  user_already_exists: 'An account with this email already exists. Log in instead.',
  email_exists: 'An account with this email already exists. Log in instead.',
  signup_disabled: 'New sign-ups are turned off for this Supabase project.',
  over_request_rate_limit: RATE_LIMIT_MESSAGE,
  over_email_send_rate_limit:
    'Too many emails were sent. Wait a while before trying again, or turn off email confirmation in Supabase while developing.',
  validation_failed: 'Check the email address and password, then try again.',
};

export function getAuthErrorMessage(error) {
  const fallback = 'Something went wrong. Please try again.';
  if (!error) return fallback;

  if (error.code === 'weak_password') {
    return error.message || 'Choose a stronger password.';
  }
  if (error.code && MESSAGES_BY_CODE[error.code]) {
    return MESSAGES_BY_CODE[error.code];
  }

  const message = String(error.message ?? '');

  if (
    error.name === 'AuthRetryableFetchError' ||
    /failed to fetch|networkerror|network request failed|load failed/i.test(message)
  ) {
    return NETWORK_MESSAGE;
  }
  if (error.status === 429) return RATE_LIMIT_MESSAGE;

  // Older responses may not include `code`; fall back to the message text.
  if (/invalid login credentials/i.test(message)) return MESSAGES_BY_CODE.invalid_credentials;
  if (/email not confirmed/i.test(message)) return MESSAGES_BY_CODE.email_not_confirmed;
  if (/already registered/i.test(message)) return MESSAGES_BY_CODE.user_already_exists;

  return message || fallback;
}
