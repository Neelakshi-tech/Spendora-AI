import { createClient } from '@supabase/supabase-js';

const url = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

/** True only when both public values are present. (It does NOT prove the database is reachable — see Settings → Diagnostics.) */
export const isConfigured = /^https?:\/\//.test(url) && key.length > 20 && !url.includes('YOUR-PROJECT-REF');

// Only the publishable key is ever used in the browser. Never put a service-role key in a VITE_ variable.
export const supabase = isConfigured
  ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null;
