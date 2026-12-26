export const PAYMENT_METHODS = ['UPI', 'Cash', 'Card', 'Net Banking', 'Wallet', 'Other'];

/** Parse a typed amount like "1,250.50". Returns a number or NaN. */
export function parseAmount(v) {
  const s = String(v ?? '').replace(/[,\s]/g, '').replace(/^[^\d.\-]+/, '');
  if (!/^\d*\.?\d+$|^\d+\.?$/.test(s)) return NaN;
  return Math.round(Number(s) * 100) / 100;
}

export function validateAmount(v, { label = 'Amount' } = {}) {
  const n = parseAmount(v);
  if (String(v ?? '').trim() === '') return `${label} is required.`;
  if (!Number.isFinite(n)) return `${label} must be a number.`;
  if (n <= 0) return `${label} must be greater than zero.`;
  if (n > 1e9) return `${label} is too large.`;
  return null;
}

export function validateDate(v, { allowFarFuture = false } = {}) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v || '')) return 'Pick a valid date.';
  const d = new Date(`${v}T00:00:00`); if (Number.isNaN(d.getTime())) return 'Pick a valid date.';
  if (!allowFarFuture && d.getTime() > Date.now() + 366 * 86400000) return 'That date is too far in the future.';
  if (d.getFullYear() < 2000) return 'That date is too far in the past.';
  return null;
}

export function validateTransaction(v) {
  const e = {};
  const a = validateAmount(v.amount); if (a) e.amount = a;
  const desc = (v.description || '').trim();
  if (!desc) e.description = 'Add a short description.'; else if (desc.length > 120) e.description = 'Keep it under 120 characters.';
  const d = validateDate(v.transaction_date); if (d) e.transaction_date = d;
  if ((v.notes || '').length > 500) e.notes = 'Notes can be up to 500 characters.';
  return e;
}
