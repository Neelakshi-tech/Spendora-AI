/**
 * POST /api/coach — Spendora Buddy.
 * Runs as a Vercel serverless function in production and is mounted by server.ts for local development.
 *
 * Security model:
 *  - The caller must send their Supabase access token (Authorization: Bearer ...).
 *  - We read data with that token + the publishable key, so Postgres Row Level Security
 *    guarantees we can only ever see THAT user's rows. No service-role key is used or needed.
 *  - Totals are calculated in code (src/lib/calc.js); the AI only writes suggestions.
 */
import { createClient } from '@supabase/supabase-js';
import { GoogleGenAI } from '@google/genai';
import { buildSummary, toISO } from '../src/lib/calc.js';
import { fetchAll } from '../src/lib/fetchAll.js';
import { buildFacts, detectIntent, localSuggestions, SYSTEM_PROMPT } from '../src/lib/coachLogic.js';

const env = (...names) => names.map((n) => (process.env[n] || '').trim()).find(Boolean) || '';
const geminiKey = () => { const k = env('GEMINI_API_KEY'); return !k || k === 'MY_GEMINI_API_KEY' ? '' : k; };
export const geminiModel = () => env('GEMINI_MODEL') || 'gemini-3.8-flash';
export const supabaseConfig = () => ({ url: env('SUPABASE_URL', 'VITE_SUPABASE_URL'), key: env('SUPABASE_PUBLISHABLE_KEY', 'VITE_SUPABASE_PUBLISHABLE_KEY', 'VITE_SUPABASE_ANON_KEY') });
export const aiConfigured = () => Boolean(geminiKey());

const hits = new Map(); // tiny per-instance rate limit: 20 requests / minute / user
function limited(uid) {
  const now = Date.now(); const arr = (hits.get(uid) || []).filter((t) => now - t < 60000);
  arr.push(now); hits.set(uid, arr); return arr.length > 20;
}

const send = (res, status, body) => res.status(status).json(body);

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'METHOD_NOT_ALLOWED', message: 'Use POST.' });

  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return send(res, 401, { error: 'UNAUTHENTICATED', message: 'Please sign in again.' });
  const { url, key } = supabaseConfig();
  if (!url || !key) return send(res, 503, { error: 'SERVER_NOT_CONFIGURED', message: 'The server is missing SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY.' });

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const message = String(body.message || '').trim().slice(0, 600);
  const action = typeof body.action === 'string' ? body.action : undefined;
  if (!message) return send(res, 400, { error: 'INVALID_INPUT', message: 'Please type a question.' });
  if (/\b(otp|cvv|upi pin|atm pin|password|card number|net ?banking login)\b/i.test(message)) {
    return send(res, 200, { facts: [], suggestions: 'I never need or store passwords, PINs, OTPs or card numbers — please do not share them. Ask me about your recorded spending, budgets, goals or bills instead.', mode: 'local', intent: 'blocked' });
  }

  const sb = createClient(url, key, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false, autoRefreshToken: false } });
  const { data: auth, error: authErr } = await sb.auth.getUser(token);
  if (authErr || !auth?.user) return send(res, 401, { error: 'UNAUTHENTICATED', message: 'Your session has expired. Please sign in again.' });
  const uid = auth.user.id;
  if (limited(uid)) return send(res, 429, { error: 'RATE_LIMITED', message: 'Slow down a little — please try again in a minute.' });

  // `today` comes from the user's device so "this month" matches their calendar, not the server's time zone.
  const serverToday = toISO(new Date());
  let today = /^\d{4}-\d{2}-\d{2}$/.test(body.today || '') ? body.today : serverToday;
  if (Math.abs((Date.parse(today) - Date.parse(serverToday)) / 86400000) > 2) today = serverToday;

  try {
    const { data: profile, error: pe } = await sb.from('profiles').select('*').eq('id', uid).maybeSingle();
    if (pe) throw pe;
    if (profile && profile.ai_data_sharing === false) return send(res, 403, { error: 'AI_SHARING_OFF', message: 'AI data access is turned off. You can turn it on in Settings → Privacy.' });

    const [cats, tx, buds, goals, bills] = await Promise.all([
      sb.from('categories').select('*'),
      fetchAll(() => sb.from('transactions').select('*').order('transaction_date', { ascending: false }).order('id')),
      sb.from('budgets').select('*'), sb.from('savings_goals').select('*'), sb.from('bill_reminders').select('*'),
    ]);
    const failed = [cats, buds, goals, bills].find((r) => r.error);
    if (failed) throw failed.error;

    const summary = buildSummary({ profile, categories: cats.data, tx, budgets: buds.data, goals: goals.data, bills: bills.data, today });
    const intent = detectIntent(message, action);
    const facts = buildFacts(intent, summary, message);
    let suggestions = localSuggestions(intent, summary, message).map((t) => `- ${t}`).join('\n');
    let mode = 'local'; let notice;

    if (geminiKey() && summary.transactionCount > 0) {
      try {
        const history = (Array.isArray(body.history) ? body.history : []).slice(-4).map((m) => `${m.role === 'user' ? 'User' : 'Buddy'}: ${String(m.content || '').slice(0, 300)}`).join('\n');
        const ai = new GoogleGenAI({ apiKey: geminiKey() });
        const r = await ai.models.generateContent({
          model: geminiModel(),
          contents: `USER SUMMARY (JSON, source of truth):\n${JSON.stringify(summary)}\n\nCALCULATED FACTS already shown to the user:\n${facts.map((x) => `- ${x}`).join('\n')}\n\nRECENT CHAT:\n${history || 'none'}\n\nQUESTION: ${message}`,
          config: { systemInstruction: SYSTEM_PROMPT, temperature: 0.4, maxOutputTokens: 700 },
        });
        const text = (r.text || '').trim();
        if (text) { suggestions = text; mode = 'ai'; }
      } catch (e) {
        console.error('[coach] AI model error:', e?.message || e);
        notice = /API key|API_KEY|PERMISSION|403|401/i.test(String(e?.message)) ? 'The AI model rejected the API key, so these are rule-based tips.'
          : /not found|404|model/i.test(String(e?.message)) ? `The AI model "${geminiModel()}" was not found — set GEMINI_MODEL to a valid model. Showing rule-based tips.`
          : 'The AI model is unavailable right now, so these are rule-based tips.';
      }
    } else if (!geminiKey()) notice = 'AI model not configured on the server — showing calculated facts and rule-based tips.';

    return send(res, 200, { intent, facts, suggestions, mode, notice, model: mode === 'ai' ? geminiModel() : null });
  } catch (e) {
    console.error('[coach] error:', e?.message || e);
    if (/JWT|token/i.test(String(e?.message))) return send(res, 401, { error: 'UNAUTHENTICATED', message: 'Your session has expired. Please sign in again.' });
    if (/relation .* does not exist|schema cache/i.test(String(e?.message))) return send(res, 500, { error: 'DB_NOT_SET_UP', message: 'The database tables are missing. Run supabase/migrations/001_init.sql.' });
    return send(res, 500, { error: 'SERVER_ERROR', message: 'Something went wrong while reading your data. Please try again.' });
  }
}
