import { currencyMeta } from './money.js';
import { toISO } from './calc.js';

/** Stop spreadsheet apps from running text such as "=SUM(...)" as a formula. */
const safe = (v) => { const s = String(v ?? ''); return /^[=+\-@\t\r]/.test(s) && Number.isNaN(Number(s)) ? `'${s}` : s; };
const cell = (v) => { const s = safe(v); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

export function toCSV(rows, columns) {
  const head = columns.map((c) => cell(c.label)).join(',');
  const body = rows.map((r) => columns.map((c) => cell(typeof c.get === 'function' ? c.get(r) : r[c.key])).join(','));
  return `\uFEFF${[head, ...body].join('\r\n')}`; // BOM so Excel reads UTF-8 (₹, accents) correctly
}

export function downloadFile(name, content, mime = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function transactionsCSV(tx, categories) {
  return toCSV(tx, [
    { label: 'Date', get: (t) => t.transaction_date }, { label: 'Type', get: (t) => t.type },
    { label: 'Amount', get: (t) => Number(t.amount).toFixed(2) }, { label: 'Description', key: 'description' },
    { label: 'Category', get: (t) => categories.find((c) => c.id === t.category_id)?.name || '' },
    { label: 'Payment method', key: 'payment_method' }, { label: 'Notes', get: (t) => t.notes || '' },
  ]);
}

export const CSV_TEMPLATE = 'Date,Type,Amount,Description,Category,Payment method,Notes\r\n2026-01-05,expense,120,Lunch at canteen,Food,UPI,\r\n2026-01-01,income,5000,Monthly allowance,Other,UPI,\r\n';

/** Minimal RFC-4180 parser (handles quotes, commas and newlines inside quotes). */
export function parseCSV(text) {
  const rows = []; let row = []; let cur = ''; let q = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (q) { if (ch === '"') { if (src[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && src[i + 1] === '\n') i++; row.push(cur); if (row.some((c) => c.trim() !== '')) rows.push(row); row = []; cur = ''; }
    else cur += ch;
  }
  row.push(cur); if (row.some((c) => c.trim() !== '')) rows.push(row);
  return rows;
}

function parseDate(v) {
  const s = String(v || '').trim(); let m;
  if ((m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/))) return build(+m[1], +m[2], +m[3]);
  if ((m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})$/))) return build(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2], +m[1]); // day first (India)
  return null;
}
function build(y, mo, d) { const dt = new Date(y, mo - 1, d); return dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d ? toISO(dt) : null; }

const PAYMENTS = ['Cash', 'UPI', 'Card', 'Net Banking', 'Wallet', 'Other'];
const findCol = (head, names) => head.findIndex((h) => names.some((n) => h === n || h.includes(n)));

/**
 * Turn CSV text into validated transaction drafts.
 * Returns { rows: [{line, ok, error?, data?}], missing: [..] }.
 */
export function parseTransactionsCSV(text, { categories, defaultType = 'expense' }) {
  const table = parseCSV(text);
  if (table.length < 2) return { rows: [], missing: ['No data rows found'] };
  const head = table[0].map((h) => h.trim().toLowerCase());
  const ci = { date: findCol(head, ['date']), desc: findCol(head, ['description', 'narration', 'details', 'particulars', 'remarks', 'title']), amount: head.findIndex((h) => h === 'amount' || h.startsWith('amount')), type: findCol(head, ['type', 'dr/cr', 'cr/dr']), cat: findCol(head, ['category']), pay: findCol(head, ['payment', 'mode', 'method']), notes: findCol(head, ['notes', 'note']), debit: findCol(head, ['debit', 'withdrawal']), credit: findCol(head, ['credit', 'deposit']) };
  const missing = [];
  if (ci.date < 0) missing.push('Date'); if (ci.desc < 0) missing.push('Description'); if (ci.amount < 0 && ci.debit < 0 && ci.credit < 0) missing.push('Amount');
  if (missing.length) return { rows: [], missing };

  const rows = table.slice(1).map((r, idx) => {
    const line = idx + 2; const get = (i) => (i >= 0 ? (r[i] ?? '').trim() : '');
    const date = parseDate(get(ci.date)); if (!date) return { line, ok: false, error: `Unreadable date "${get(ci.date)}"` };
    const description = get(ci.desc).slice(0, 120); if (!description) return { line, ok: false, error: 'Missing description' };
    let amount; let type = null;
    const num = (v) => Number(String(v).replace(/[^\d.\-]/g, ''));
    if (ci.debit >= 0 || ci.credit >= 0) {
      const d = num(get(ci.debit)); const c = num(get(ci.credit));
      if (d > 0) { amount = d; type = 'expense'; } else if (c > 0) { amount = c; type = 'income'; }
    }
    if (amount === undefined) { const raw = num(get(ci.amount)); amount = Math.abs(raw); if (raw < 0) type = 'expense'; }
    if (!Number.isFinite(amount) || amount <= 0) return { line, ok: false, error: `Invalid amount "${get(ci.amount)}"` };
    if (amount > 1e9) return { line, ok: false, error: 'Amount too large' };
    const t = get(ci.type).toLowerCase();
    if (/^(income|credit|cr|received|in)$/.test(t)) type = 'income'; else if (/^(expense|debit|dr|spent|out)$/.test(t)) type = 'expense';
    if (!type) type = defaultType;
    const catName = get(ci.cat).toLowerCase();
    const cat = categories.find((c) => c.name.toLowerCase() === catName);
    const payRaw = get(ci.pay).toLowerCase();
    const payment_method = PAYMENTS.find((p) => p.toLowerCase() === payRaw) || (payRaw.includes('upi') ? 'UPI' : payRaw.includes('card') ? 'Card' : payRaw.includes('cash') ? 'Cash' : payRaw.includes('bank') ? 'Net Banking' : 'Other');
    return { line, ok: true, data: { type, amount: Math.round(amount * 100) / 100, description, transaction_date: date, category_id: cat?.id || null, categoryName: get(ci.cat), payment_method, notes: get(ci.notes).slice(0, 500) || null } };
  });
  return { rows, missing: [] };
}
