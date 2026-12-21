import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { supabase, supabaseConfigError } from '../lib/supabaseClient';
import { getAuthErrorMessage } from '../utils/authHelpers';

export const AuthContext = createContext(null);

const NOT_CONFIGURED_MESSAGE =
  supabaseConfigError || 'Supabase is not configured. Check your .env.local file.';

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  // True until the stored session (if any) has been restored, so protected routes
  // never flash the login page for a user who is already signed in.
  const [isLoading, setIsLoading] = useState(Boolean(supabase));

  useEffect(() => {
    if (!supabase) return undefined;

    let isActive = true;
    let receivedAuthEvent = false;

    // Keep this callback synchronous and state-only: calling other Supabase methods
    // from inside it can deadlock the auth client.
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!isActive) return;
      receivedAuthEvent = true;
      setSession(nextSession ?? null);
      setIsLoading(false);
    });

    supabase.auth
      .getSession()
      .then(({ data: sessionData, error }) => {
        if (!isActive || receivedAuthEvent) return;
        if (error) console.error('Failed to restore the Supabase session:', error.message);
        setSession(sessionData?.session ?? null);
        setIsLoading(false);
      })
      .catch((error) => {
        if (!isActive || receivedAuthEvent) return;
        console.error('Failed to restore the Supabase session:', error);
        setSession(null);
        setIsLoading(false);
      });

    return () => {
      isActive = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async ({ email, password }) => {
    if (!supabase) return { ok: false, error: NOT_CONFIGURED_MESSAGE };
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: String(email ?? '').trim(),
        password,
      });
      if (error) return { ok: false, error: getAuthErrorMessage(error) };
      return { ok: true };
    } catch (error) {
      return { ok: false, error: getAuthErrorMessage(error) };
    }
  }, []);

  const signUp = useCallback(async ({ name, email, password }) => {
    if (!supabase) return { ok: false, error: NOT_CONFIGURED_MESSAGE };
    try {
      const { data, error } = await supabase.auth.signUp({
        email: String(email ?? '').trim(),
        password,
        options: {
          // Read by the database trigger to name the new profile.
          data: { name: String(name ?? '').trim() },
          // Where the confirmation link sends the user back to (must be an allowed redirect URL).
          emailRedirectTo: window.location.origin,
        },
      });
      if (error) return { ok: false, error: getAuthErrorMessage(error) };

      // With email confirmation enabled, Supabase answers "success" for an address that is
      // already registered, but returns a user with no identities. Surface that clearly.
      if (Array.isArray(data?.user?.identities) && data.user.identities.length === 0) {
        return {
          ok: false,
          error: 'An account with this email already exists. Log in instead.',
        };
      }

      return { ok: true, needsEmailConfirmation: !data?.session };
    } catch (error) {
      return { ok: false, error: getAuthErrorMessage(error) };
    }
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return { ok: true };
    try {
      // "local" ends this browser's session only (other devices stay signed in).
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (error) return { ok: false, error: getAuthErrorMessage(error) };
      setSession(null);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: getAuthErrorMessage(error) };
    }
  }, []);

  const user = session?.user ?? null;

  const value = useMemo(
    () => ({
      session,
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      signIn,
      signUp,
      signOut,
    }),
    [session, user, isLoading, signIn, signUp, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
