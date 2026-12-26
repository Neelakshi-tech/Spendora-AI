/** Turn Supabase / network errors into messages a beginner can act on. */
export class AppError extends Error {
  constructor(message, code) { super(message); this.code = code; }
}

export function friendlyError(err) {
  if (!err) return 'Something went wrong.';
  if (err instanceof AppError) return err.message;
  const msg = String(err.message || err);
  const code = err.code || '';
  if (/failed to fetch|networkerror|load failed|network request failed/i.test(msg)) return 'Cannot reach the server. Check your internet connection and try again.';
  if (/jwt|token.*expired|not authenticated|invalid refresh/i.test(msg) || code === 'PGRST301') return 'Your session has expired. Please sign in again.';
  if (code === '42P01' || code === 'PGRST205' || /schema cache|does not exist/i.test(msg)) return 'The database tables are missing. Run the SQL setup script (supabase/migrations/001_init.sql).';
  if (['PGRST204', '42703'].includes(code) || /column .* (does not exist|of relation)|could not find the .* column/i.test(msg)) return 'Your database needs the latest update. Run supabase/migrations/002_auto_log_and_email.sql in the Supabase SQL Editor.';
  if (code === '23514') return 'One of the values is outside the allowed range. Please check the form.';
  if (code === '23505') return 'That already exists.';
  if (code === '42501' || /row-level security/i.test(msg)) return 'You do not have permission to do that.';
  if (/user already registered/i.test(msg)) return 'An account with this email already exists. Try signing in.';
  if (/invalid login credentials/i.test(msg)) return 'Email or password is incorrect.';
  if (/email not confirmed/i.test(msg)) return 'Please confirm your email first — check your inbox for the link.';
  if (/rate limit|too many/i.test(msg)) return 'Too many attempts. Please wait a minute and try again.';
  if (/password/i.test(msg) && /characters|weak|short/i.test(msg)) return 'Choose a stronger password (at least 8 characters).';
  return msg.length < 160 ? msg : 'Something went wrong. Please try again.';
}

export const isAuthError = (err) => /jwt|token.*expired|invalid refresh|not authenticated/i.test(String(err?.message || '')) || err?.code === 'PGRST301';
export const isSetupError = (err) => ['42P01', 'PGRST205', 'PGRST202'].includes(err?.code) || /schema cache|does not exist/i.test(String(err?.message || ''));
