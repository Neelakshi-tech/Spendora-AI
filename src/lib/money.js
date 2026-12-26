export const CURRENCIES = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', locale: 'en-IN' },
  { code: 'USD', symbol: '$', name: 'US Dollar', locale: 'en-US' },
  { code: 'EUR', symbol: '€', name: 'Euro', locale: 'de-DE' },
  { code: 'GBP', symbol: '£', name: 'British Pound', locale: 'en-GB' },
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham', locale: 'en-AE' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', locale: 'en-AU' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar', locale: 'en-CA' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', locale: 'en-SG' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', locale: 'ja-JP' },
];

export const currencyMeta = (code = 'INR') => CURRENCIES.find((c) => c.code === code) || CURRENCIES[0];

/** Format an amount in the given currency, e.g. ₹1,23,456 or ₹250.50 */
export function formatMoney(amount, code = 'INR', { compact = false } = {}) {
  const n = Number(amount) || 0;
  const meta = currencyMeta(code);
  const zeroDecimals = meta.code === 'JPY';
  try {
    return new Intl.NumberFormat(meta.locale, {
      style: 'currency',
      currency: meta.code,
      notation: compact ? 'compact' : 'standard',
      minimumFractionDigits: compact || zeroDecimals || Number.isInteger(n) ? 0 : 2,
      maximumFractionDigits: compact ? 1 : zeroDecimals ? 0 : 2,
    }).format(n);
  } catch {
    return `${meta.symbol}${n.toFixed(2)}`;
  }
}

/** Plain-ASCII money for PDFs (the built-in PDF fonts cannot draw ₹ or other symbols). */
export function pdfMoney(amount, code = 'INR') {
  const n = Number(amount) || 0;
  const body = n.toLocaleString(currencyMeta(code).locale, {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return code === 'INR' ? `Rs. ${body}` : `${code} ${body}`;
}
