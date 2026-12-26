/**
 * Read transactions out of bank / UPI SMS text that the USER pastes.
 * Nothing is read from the phone. Messages that look like OTPs are skipped on purpose.
 */
import { toISO } from './calc.js';
import { suggestCategoryName } from './categoryHint.js';

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const OUT = /\b(debited|spent|paid|payment of|purchase|withdrawn|sent|txn of|dr\b)/i;
const IN = /\b(credited|received|deposited|refund(?:ed)?|cr\b)/i;

function findDate(t, today) {
  let m = t.match(/\b(\d{1,2})[-/ ]?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[-/ ,]*(\d{2,4})\b/i);
  let d; let mo; let y;
  if (m) { d = +m[1]; mo = MONTHS[m[2].toLowerCase().slice(0, 3)]; y = +m[3]; }
  else if ((m = t.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})\b/))) { d = +m[1]; mo = +m[2]; y = +m[3]; }
  else return today;
  if (y < 100) y += 2000;
  const dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return today;
  const iso = toISO(dt);
  return iso > today ? today : iso;
}

function clean(name) {
  let n = name.replace(/\b(?:ref|upi|txn|utr|via|using|on|a\/c|ac|avl|bal)\b.*$/i, '').replace(/[^A-Za-z0-9@._&' -]/g, ' ').trim();
  if (n.includes('@')) n = n.split('@')[0];
  n = n.replace(/[._]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (n.length < 2 || /^\d+$/.test(n)) return '';
  return n.split(' ').map((w) => (w.length > 2 ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w)).join(' ').slice(0, 60);
}

export function parseSms(text, today) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  if (t.length < 8) return { ok: false, reason: 'Too short to read.' };
  if (/\b(otp|one[- ]time password|verification code|do not share)\b/i.test(t) && !/\b(debited|credited)\b/i.test(t)) return { ok: false, reason: 'This looks like an OTP message, so I skipped it.' };
  const am = t.match(/(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)/i) || t.match(/([\d,]+(?:\.\d{1,2})?)\s*(?:rs\.?|inr)\b/i);
  if (!am) return { ok: false, reason: 'No amount found.' };
  const amount = Math.round(Number(am[1].replace(/,/g, '')) * 100) / 100;
  if (!(amount > 0) || amount > 1e9) return { ok: false, reason: 'Amount not valid.' };

  const o = t.search(OUT); const i = t.search(IN);
  let type = null;
  if (/credited to (?:vpa|\S+@)/i.test(t)) type = 'expense';
  else if (o >= 0 && (i < 0 || o < i)) type = 'expense';
  else if (i >= 0) type = 'income';
  if (!type) return { ok: false, reason: 'Could not tell if money went out or came in.' };

  const pat = type === 'expense'
    ? /(?:paid to|sent to|trf to|transfer to|credited to|to vpa|to|at|towards)\s+(?:vpa\s+)?([A-Za-z0-9@._&' -]{2,45})/i
    : /from\s+(?:vpa\s+)?([A-Za-z0-9@._&' -]{2,45})/i;
  const mm = t.match(pat) || (type === 'income' ? t.match(/\bby\s+(?!upi\b)([A-Za-z0-9@._&' -]{2,45})/i) : null);
  const merchant = mm ? clean(mm[1]) : '';
  const description = merchant || (type === 'income' ? 'Money received' : 'Bank payment');
  return { ok: true, type, amount, description, date: findDate(t, today), categoryName: type === 'expense' ? suggestCategoryName(description) : null };
}

export function splitMessages(text) {
  const blocks = String(text || '').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  if (blocks.length > 1) return blocks;
  const lines = String(text || '').split('\n').map((l) => l.trim()).filter(Boolean);
  const withAmount = lines.filter((l) => /(?:rs\.?|inr|₹)\s*[\d,]+/i.test(l));
  return withAmount.length > 1 && withAmount.length === lines.length ? lines : blocks;
}
