import {
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import { AuthContext, type AuthContextValue, type AuthState } from './auth-context';
import {
  isOrganizationRole,
  supabase,
  supabaseConfigured,
} from './supabase';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(
    supabaseConfigured ? { status: 'loading' } : { status: 'sample' },
  );

  useEffect(() => {
    const client = supabase;
    if (!client) return;

    let active = true;
    let requestId = 0;

    async function loadProfile(
      client: NonNullable<typeof supabase>,
      session: Session | null,
    ) {
      const currentRequestId = ++requestId;
      if (!session) {
        if (active) setState({ status: 'signed_out' });
        return;
      }

      setState({ status: 'loading' });
      const { data, error } = await client
        .from('users_profile')
        .select('organization_id, role, display_name')
        .eq('user_id', session.user.id)
        .maybeSingle();

      if (!active || currentRequestId !== requestId) return;
      if (error) {
        setState({ status: 'error', message: `Could not load your organization profile: ${error.message}` });
        return;
      }
      if (!data || !isOrganizationRole(data.role)) {
        setState({
          status: 'error',
          message: 'This account has no active INFRA-SIGHT organization profile. Ask your administrator for access.',
        });
        return;
      }

      setState({
        status: 'signed_in',
        profile: {
          organizationId: data.organization_id,
          role: data.role,
          displayName: data.display_name,
          email: session.user.email ?? '',
        },
      });
    }

    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
      window.setTimeout(() => {
        void loadProfile(client, session);
      }, 0);
    });

    void client.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setState({ status: 'error', message: `Could not restore your session: ${error.message}` });
        return;
      }
      void loadProfile(client, data.session);
    });

    return () => {
      active = false;
      requestId += 1;
      subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    state,
    isConfigured: supabaseConfigured,
    signIn: async (email, password) => {
      if (!supabase) return 'Supabase is not configured for this deployment.';
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      return error?.message ?? null;
    },
    requestPasswordReset: async (email) => {
      if (!supabase) return 'Supabase is not configured for this deployment.';
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin,
      });
      return error?.message ?? null;
    },
    signOut: async () => {
      if (!supabase) return 'Supabase is not configured for this deployment.';
      const { error } = await supabase.auth.signOut();
      return error?.message ?? null;
    },
  }), [state]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
