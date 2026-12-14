import type { Session } from '@supabase/supabase-js';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as api from './api';
import { backendConfigured, supabase } from './lib/supabase';

type AuthState = {
  /** False until the saved session (and profile, when signed in) has loaded. */
  ready: boolean;
  session: Session | null;
  profile: api.Profile | null;
  /** Signed in but hasn't finished onboarding: route to the onboarding screens. */
  needsOnboarding: boolean;
  sendEmailCode: (email: string) => Promise<void>;
  verifyEmailCode: (email: string, code: string) => Promise<void>;
  /** Apple or Google. Resolves when signed in; on web the page reloads signed in instead. */
  signInWithProvider: (provider: api.OAuthProvider) => Promise<void>;
  completeOnboarding: (input?: Parameters<typeof api.completeOnboarding>[0]) => Promise<void>;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
};

const Ctx = createContext<AuthState | null>(null);

/**
 * Wrap the app in this (outside StoreProvider). Routing rule for the app:
 *   no session        -> sign-in screen (Apple, Google, or email then 6-digit code)
 *   needsOnboarding   -> onboarding screens, ending with completeOnboarding()
 *   otherwise         -> tabs
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<api.Profile | null>(null);
  const [ready, setReady] = useState(!backendConfigured);

  const loadProfile = useCallback(async (s: Session | null) => {
    setProfile(s ? await api.getMyProfile().catch(() => null) : null);
  }, []);

  useEffect(() => {
    if (!backendConfigured) return;
    let alive = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!alive) return;
      setSession(data.session);
      await loadProfile(data.session);
      if (alive) setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      // Token refreshes don't change who you are; skip the extra fetch.
      if (event !== 'TOKEN_REFRESHED') loadProfile(s);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const value = useMemo<AuthState>(
    () => ({
      ready,
      session,
      profile,
      needsOnboarding: !!session && !!profile && !profile.onboarded_at,
      sendEmailCode: api.sendEmailCode,
      verifyEmailCode: async (email, code) => {
        const { session: s } = await api.verifyEmailCode(email, code);
        setSession(s);
        await loadProfile(s);
      },
      signInWithProvider: async (provider) => {
        const res = await api.signInWithProvider(provider);
        if (res?.session) {
          setSession(res.session);
          await loadProfile(res.session);
        }
      },
      completeOnboarding: async (input) => setProfile(await api.completeOnboarding(input)),
      refreshProfile: () => loadProfile(session),
      signOut: api.signOut,
      deleteAccount: api.deleteAccount,
    }),
    [ready, session, profile, loadProfile],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const a = useContext(Ctx);
  if (!a) throw new Error('useAuth must be used inside AuthProvider');
  return a;
}
