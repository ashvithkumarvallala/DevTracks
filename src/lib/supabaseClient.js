import { createClient } from '@supabase/supabase-js';

// Vite exposes only variables prefixed with VITE_ to browser code, and everything it
// exposes is public. Only the project URL and the *publishable* (anon) key belong here.
const supabaseUrl = String(import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const supabaseKey = String(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '').trim();

// Values copied straight from .env.example (or wrapped in <angle brackets>) are not real credentials.
function looksLikePlaceholder(url, key) {
  return /your[-_ ]?project|<.+>/i.test(url) || /^your[-_ ]|^<.+>$/i.test(key);
}

function isHttpUrl(value) {
  try {
    const { protocol } = new URL(value);
    return protocol === 'https:' || protocol === 'http:';
  } catch {
    return false;
  }
}

// Legacy Supabase keys are JWTs whose payload carries the role ("anon" / "service_role").
function readJwtRole(token) {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    return JSON.parse(atob(padded)).role ?? null;
  } catch {
    return null;
  }
}

function isSecretKey(key) {
  return key.startsWith('sb_secret_') || readJwtRole(key) === 'service_role';
}

// Returns a human-readable problem description, or null when the configuration is usable.
function getConfigError(url, key) {
  const missing = [];
  if (!url) missing.push('VITE_SUPABASE_URL');
  if (!key) missing.push('VITE_SUPABASE_PUBLISHABLE_KEY');
  if (missing.length > 0) {
    return `Missing environment ${missing.length > 1 ? 'variables' : 'variable'}: ${missing.join(', ')}.`;
  }

  if (looksLikePlaceholder(url, key)) {
    return 'The Supabase values still look like the placeholders from .env.example. Replace them with the values from your own project.';
  }

  if (!isHttpUrl(url)) {
    return 'VITE_SUPABASE_URL is not a valid URL. It should look like https://your-project-ref.supabase.co.';
  }

  if (isSecretKey(key)) {
    return 'VITE_SUPABASE_PUBLISHABLE_KEY contains a secret or service_role key. Never use those in frontend code. Use the publishable (anon) key instead and rotate the key you pasted.';
  }

  return null;
}

export const supabaseConfigError = getConfigError(supabaseUrl, supabaseKey);
export const isSupabaseConfigured = supabaseConfigError === null;

// `null` when the environment is not configured; the app shows a setup screen instead of crashing.
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
