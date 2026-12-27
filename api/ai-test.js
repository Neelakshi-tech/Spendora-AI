/** POST /api/ai-test — signed-in users only. Makes one tiny live call to Gemini so Settings → Diagnostics can prove the key and model work. */
import { createClient } from '@supabase/supabase-js';
import { aiClient, aiConfigured, geminiModel, supabaseConfig } from './coach.js';
import { pingModel } from '../src/lib/server/coachAgent.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Use POST' });
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
  const { url, key } = supabaseConfig();
  if (!token || !url || !key) return res.status(401).json({ ok: false, error: 'Not signed in' });
  const { data, error } = await createClient(url, key, { auth: { persistSession: false } }).auth.getUser(token);
  if (error || !data?.user) return res.status(401).json({ ok: false, error: 'Not signed in' });
  if (!aiConfigured()) return res.status(200).json({ ok: false, error: 'GEMINI_API_KEY is not set on the server.' });
  try {
    const r = await pingModel(aiClient(), geminiModel());
    return res.status(200).json({ ok: true, model: r.model, configuredModel: geminiModel(), usedFallbackModel: r.model !== geminiModel() });
  } catch (e) {
    const m = String(e?.message || e);
    const why = /API key|API_KEY|403|401|PERMISSION/i.test(m) ? 'Google rejected the API key. Create a new key at aistudio.google.com/apikey.' : /429|quota|RESOURCE/i.test(m) ? 'The key has hit its quota or rate limit.' : /not found|404/i.test(m) ? `Model "${geminiModel()}" was not found and no replacement could be discovered.` : 'The call failed. Check the Vercel function logs.';
    return res.status(200).json({ ok: false, error: why });
  }
}
