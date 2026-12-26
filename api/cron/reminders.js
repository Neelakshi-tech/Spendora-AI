/**
 * GET /api/cron/reminders — runs once a day (see vercel.json "crons").
 * Emails each user who turned on "Email reminders" about THEIR OWN bills that are due in 2 days, today, or 1 day late.
 *
 * Needs these SERVER-ONLY environment variables (never use a VITE_ prefix):
 *   CRON_SECRET, SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY, REMINDER_FROM_EMAIL
 * The service-role key can read every user's rows, so it is only used here and only to find
 * bills for users who opted in; each email contains only that user's own bills.
 */
import { createClient } from '@supabase/supabase-js';
import { addDays, daysBetween, toISO } from '../../src/lib/calc.js';
import { formatMoney } from '../../src/lib/money.js';

const env = (n) => (process.env[n] || '').trim();
export const emailConfig = () => ({ url: env('SUPABASE_URL') || env('VITE_SUPABASE_URL'), serviceKey: env('SUPABASE_SERVICE_ROLE_KEY'), resendKey: env('RESEND_API_KEY'), from: env('REMINDER_FROM_EMAIL'), secret: env('CRON_SECRET') });
export const emailConfigured = () => Object.values(emailConfig()).every(Boolean);

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export default async function handler(req, res) {
  const c = emailConfig();
  if (!c.secret || req.headers.authorization !== `Bearer ${c.secret}`) return res.status(401).json({ error: 'UNAUTHORIZED' });
  const missing = Object.entries({ SUPABASE_URL: c.url, SUPABASE_SERVICE_ROLE_KEY: c.serviceKey, RESEND_API_KEY: c.resendKey, REMINDER_FROM_EMAIL: c.from }).filter(([, v]) => !v).map(([k]) => k);
  if (missing.length) return res.status(503).json({ error: 'NOT_CONFIGURED', missing });

  const admin = createClient(c.url, c.serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const offset = Number(env('REMINDER_TZ_OFFSET_MIN') || 330); // default India (UTC+5:30)
  const today = toISO(new Date(Date.now() + offset * 60000 + new Date().getTimezoneOffset() * 60000));
  const resendUrl = env('RESEND_API_URL') || 'https://api.resend.com/emails';
  let sent = 0; let skipped = 0; const failures = [];

  try {
    const { data: profiles, error } = await admin.from('profiles').select('id, display_name, currency').eq('email_reminders', true).limit(5000);
    if (error) throw error;
    for (const p of profiles) {
      const { data: bills, error: be } = await admin.from('bill_reminders').select('title, amount, due_date').eq('user_id', p.id).eq('status', 'pending').lte('due_date', addDays(today, 2)).gte('due_date', addDays(today, -1));
      if (be) { failures.push(p.id); continue; }
      const list = bills.filter((b) => [2, 0, -1].includes(daysBetween(today, b.due_date)));
      if (!list.length) { skipped += 1; continue; }
      const { data: u } = await admin.auth.admin.getUserById(p.id);
      const to = u?.user?.email; if (!to) { skipped += 1; continue; }
      const money = (n) => formatMoney(n, p.currency || 'INR');
      const when = (d) => { const n = daysBetween(today, d); return n === 0 ? 'due today' : n === -1 ? 'due yesterday (overdue)' : 'due in 2 days'; };
      const lines = list.map((b) => `${b.title} — ${money(b.amount)} — ${when(b.due_date)}`);
      const name = (p.display_name || '').split(' ')[0] || 'there';
      const r = await fetch(resendUrl, { method: 'POST', headers: { Authorization: `Bearer ${c.resendKey}`, 'Content-Type': 'application/json' }, body: JSON.stringify({
        from: c.from, to: [to], subject: list.length === 1 ? `Reminder: ${list[0].title} is ${when(list[0].due_date)}` : `${list.length} bills need your attention`,
        text: `Hi ${name},\n\n${lines.join('\n')}\n\nOpen Spendora to mark them paid. You can turn these emails off in Settings → Email reminders.`,
        html: `<p>Hi ${esc(name)},</p><ul>${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul><p>Open Spendora to mark them paid.<br><small>You can turn these emails off in Settings → Email reminders.</small></p>`,
      }) });
      if (r.ok) sent += 1; else failures.push(p.id);
    }
    return res.status(200).json({ ok: true, today, sent, skipped, failed: failures.length });
  } catch (e) {
    console.error('[reminders]', e?.message || e);
    return res.status(500).json({ error: 'SERVER_ERROR' });
  }
}
