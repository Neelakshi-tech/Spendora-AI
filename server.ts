import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const GEMINI_MODEL = 'gemini-4-hydrogen';

function getConfiguredApiKey() {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  if (!key || key === 'MY_GEMINI_API_KEY') return '';
  return key;
}

function getGeminiClient() {
  const apiKey = getConfiguredApiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function clampString(val: unknown, maxLen = 2000): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function mapGeminiError(err: unknown) {
  const rawMessage = err instanceof Error ? err.message : String(err || 'Unknown AI error');
  const status =
    typeof err === 'object' && err !== null && 'status' in err && typeof (err as { status?: unknown }).status === 'number'
      ? (err as { status: number }).status
      : 502;
  if (rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED') || status === 400 || status === 403) {
    return {
      httpStatus: 502,
      code: 'GEMINI_AUTH_ERROR',
      message: 'Gemini API authentication failed. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || status === 429) {
    return {
      httpStatus: 429,
      code: 'GEMINI_QUOTA_EXCEEDED',
      message: 'Gemini API rate limit reached. Please try again in a moment.',
    };
  }
  return {
    httpStatus: 502,
    code: 'GEMINI_UPSTREAM_ERROR',
    message: 'Unable to reach Gemini AI service right now. Please try again shortly.',
  };
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/download-zip', (_req, res) => {
    const zipPath = path.resolve(__dirname, 'Spendora-AI.zip');
    if (!fs.existsSync(zipPath)) {
      return res.status(404).json({ error: 'ZIP_NOT_FOUND', message: 'Project ZIP archive not found.' });
    }
    return res.download(zipPath, 'Spendora-AI.zip');
  });

  app.get('/api/ai/status', (_req, res) => {
    const configured = Boolean(getConfiguredApiKey());
    res.json({
      configured,
      model: configured ? GEMINI_MODEL : null,
      mode: configured ? 'gemini-live' : 'demo-local',
    });
  });

  app.post('/api/ai/parse-expenses', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_NOT_CONFIGURED',
        message: 'Gemini API is not configured on the server. Running in Demo Mode.',
      });
    }

    const rawText = clampString(req.body?.text, 800);
    const todayISO = clampString(req.body?.todayISO, 20) || new Date().toISOString().slice(0, 10);
    const categories = Array.isArray(req.body?.categories)
      ? (req.body.categories as unknown[]).map((c: unknown) => clampString(String(c), 40)).filter(Boolean).slice(0, 30)
      : ['Food', 'Travel', 'Shopping', 'Education', 'Entertainment', 'Bills', 'Health', 'Others'];

    if (!rawText) {
      return res.status(400).json({ error: 'INVALID_INPUT', message: 'Expense description text is required.' });
    }

    try {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Today is ${todayISO}. Available categories: ${categories.join(', ')}.\n\nExtract all expenses mentioned in this user message:\n"${rawText}"`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'You extract one or more personal expense entries from natural student language. Never invent amounts that are not present; if amount or title is missing or ambiguous, set amount to 0 or empty title and set needsClarification=true with a short clarificationReason. Resolve relative dates like today or yesterday against the provided Today date in YYYY-MM-DD format. Choose only from the provided Available categories (defaulting to Others if uncertain).',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    amount: { type: Type.NUMBER },
                    category: { type: Type.STRING },
                    date: { type: Type.STRING },
                    isRecurring: { type: Type.BOOLEAN },
                    recurringFrequency: { type: Type.STRING },
                    needsClarification: { type: Type.BOOLEAN },
                    clarificationReason: { type: Type.STRING },
                  },
                  required: ['title', 'amount', 'category', 'date', 'needsClarification'],
                },
              },
            },
            required: ['items'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{"items":[]}').trim());
      return res.json({ items: Array.isArray(parsed.items) ? parsed.items : [], model: GEMINI_MODEL });
    } catch (err) {
      const mapped = mapGeminiError(err);
      return res.status(mapped.httpStatus).json({ error: mapped.code, message: mapped.message });
    }
  });

  app.post('/api/ai/chat', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_NOT_CONFIGURED',
        message: 'Gemini API is not configured on the server.',
      });
    }

    const question = clampString(req.body?.question, 800);
    const financialContext = req.body?.financialContext;
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-6) : [];

    if (!question || !financialContext || typeof financialContext !== 'object') {
      return res.status(400).json({ error: 'INVALID_INPUT', message: 'Question and financialContext are required.' });
    }

    const lowerQ = question.toLowerCase();
    if (/\b(pin|upi pin|password|otp|cvv|card number|bank login|netbanking)\b/i.test(lowerQ)) {
      return res.json({
        answer:
          'Spendora AI never asks for, reads, or stores UPI PINs, OTPs, card numbers, or bank passwords. Ask me about your recorded expenses, categories, or monthly allowance instead.',
        model: GEMINI_MODEL,
      });
    }

    try {
      const historyLines = (history as Array<{ role?: unknown; text?: unknown }>)
        .map((m) => `${m.role === 'user' ? 'Student' : 'Coach'}: ${clampString(m.text, 400)}`)
        .join('\n');

      const prompt = `Calculated Financial Snapshot (SOURCE OF TRUTH - DO NOT INVENT NUMBERS):
${JSON.stringify(financialContext, null, 2)}

Recent Conversation:
${historyLines || 'None'}

Student Question:
"${question}"`;

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'You are Spendora AI Money Coach, a friendly, concise, non-judgmental financial companion for college and hostel students. CRITICAL RULES: 1) Only cite numbers, amounts, percentages, categories, and transactions that appear verbatim in the Calculated Financial Snapshot JSON. Never fabricate or extrapolate unrecorded transactions. 2) If data is missing or zero for a period/category, state that clearly. 3) Keep answers helpful, concise (3-5 sentences or short bullet points), and supportive—never lecture or shame. 4) Never ask for bank passwords or PINs.',
        },
      });

      return res.json({
        answer: (response.text ?? '').trim() || 'I could not generate a response from your snapshot.',
        model: GEMINI_MODEL,
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      return res.status(mapped.httpStatus).json({ error: mapped.code, message: mapped.message });
    }
  });

  app.post('/api/ai/insights', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_NOT_CONFIGURED',
        message: 'Gemini API is not configured on the server.',
      });
    }

    const computedInsights = req.body?.computedInsights;
    if (!computedInsights || typeof computedInsights !== 'object') {
      return res.status(400).json({ error: 'INVALID_INPUT', message: 'computedInsights payload is required.' });
    }

    try {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Pre-calculated student spending statistics:\n${JSON.stringify(computedInsights, null, 2)}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'Interpret the pre-calculated spending statistics for a college student. Produce a concise 2-sentence summaryHeadline and up to 3 supportive action takeaways referencing ONLY exact numbers from the input JSON. Never invent numbers.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summaryHeadline: { type: Type.STRING },
              takeaways: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['summaryHeadline', 'takeaways'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json({
        summaryHeadline: parsed.summaryHeadline || '',
        takeaways: Array.isArray(parsed.takeaways) ? parsed.takeaways : [],
        model: GEMINI_MODEL,
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      return res.status(mapped.httpStatus).json({ error: mapped.code, message: mapped.message });
    }
  });

  app.post('/api/ai/affordability', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_NOT_CONFIGURED',
        message: 'Gemini API is not configured on the server.',
      });
    }

    const item = clampString(req.body?.item, 120);
    const amount = Number(req.body?.amount);
    const snapshot = req.body?.snapshot;

    if (!item || !Number.isFinite(amount) || amount <= 0 || !snapshot || typeof snapshot !== 'object') {
      return res.status(400).json({ error: 'INVALID_INPUT', message: 'Valid item, positive amount, and snapshot are required.' });
    }

    try {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Proposed purchase: "${item}" costing ${amount}.\nExact Calculated Affordability Analysis:\n${JSON.stringify(snapshot, null, 2)}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'Explain the financial impact of this purchase objectively for a student using ONLY the exact numbers provided. Highlight remaining balance after purchase, daily allowance impact over remaining days, and category budget impact. Never tell the user "yes, buy it" or "no, do not buy it" — present the trade-offs clearly so the student decides.',
        },
      });

      return res.json({
        explanation: (response.text ?? '').trim(),
        model: GEMINI_MODEL,
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      return res.status(mapped.httpStatus).json({ error: mapped.code, message: mapped.message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Spendora AI server running on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start Spendora AI server:', err);
  process.exit(1);
});
