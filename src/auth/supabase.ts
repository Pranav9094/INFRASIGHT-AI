import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);
export const supabase = supabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export type OrganizationRole = 'admin' | 'engineer' | 'field_staff';

export function isOrganizationRole(value: string): value is OrganizationRole {
  return value === 'admin' || value === 'engineer' || value === 'field_staff';
}

export function roleLabel(role: OrganizationRole): string {
  if (role === 'field_staff') return 'Field staff';
  return role === 'admin' ? 'Admin' : 'Engineer';
}
