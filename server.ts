// Local development server: serves the React app (Vite) AND the same /api functions Vercel runs in production.
// Run with `npm run dev`. Production on Vercel does NOT use this file (see vercel.json and /api).
import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import coach from './api/coach.js';
import health from './api/health.js';
import reminders from './api/cron/reminders.js';
import aiTest from './api/ai-test.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);

const app = express();
app.use(express.json({ limit: '256kb' }));
app.post('/api/coach', (req, res) => { coach(req, res); });
app.post('/api/ai-test', (req, res) => { aiTest(req, res); });
app.get('/api/health', (req, res) => { health(req, res); });
app.get('/api/cron/reminders', (req, res) => { reminders(req, res); });
app.use('/api', (_req, res) => res.status(404).json({ error: 'NOT_FOUND' }));

if (process.env.NODE_ENV === 'production') {
  const dist = path.resolve(__dirname, 'dist');
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
} else {
  const { createServer } = await import('vite');
  const vite = await createServer({ server: { middlewareMode: true }, appType: 'spa' });
  app.use(vite.middlewares);
}

app.listen(PORT, '0.0.0.0', () => console.log(`Spendora AI running on http://localhost:${PORT}`));
