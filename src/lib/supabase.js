import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseConfigured = Boolean(url && key);
export const supabase = isSupabaseConfigured
  ? createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    })
  : null;

export async function signInWithGoogle() {
  if (!supabase) throw new Error('Supabase environment variables are not configured.');
  return supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin }
  });
}

export async function sendEmailOtp(email) {
  if (!supabase) throw new Error('Supabase environment variables are not configured.');
  return supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
}

export async function verifyEmailOtp(email, token) {
  if (!supabase) throw new Error('Supabase environment variables are not configured.');
  return supabase.auth.verifyOtp({ email, token, type: 'email' });
}