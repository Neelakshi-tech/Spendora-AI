/** GET /api/health — tells the Settings → Diagnostics panel what the server can do. Reveals no secrets. */
import { aiConfigured, geminiModel, supabaseConfig } from './coach.js';
import { emailConfigured } from './cron/reminders.js';

export default async function handler(_req, res) {
  const { url, key } = supabaseConfig();
  res.status(200).json({ ok: true, api: true, supabaseConfigured: Boolean(url && key), aiConfigured: aiConfigured(), emailConfigured: emailConfigured(), aiModel: aiConfigured() ? geminiModel() : null, time: new Date().toISOString() });
}
