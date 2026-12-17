import { createContext, useContext } from 'react';
import type { OrganizationRole } from './supabase';

export interface AuthProfile {
  organizationId: string;
  role: OrganizationRole;
  displayName: string;
  email: string;
}

export type AuthState =
  | { status: 'loading' }
  | { status: 'sample' }
  | { status: 'signed_out' }
  | { status: 'signed_in'; profile: AuthProfile }
  | { status: 'error'; message: string };

export interface AuthContextValue {
  state: AuthState;
  isConfigured: boolean;
  signIn: (email: string, password: string) => Promise<string | null>;
  requestPasswordReset: (email: string) => Promise<string | null>;
  signOut: () => Promise<string | null>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider.');
  return context;
}
