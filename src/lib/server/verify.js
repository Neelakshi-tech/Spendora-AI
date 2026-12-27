/**
 * Answer checker. Finds every number the AI wrote and confirms it exists in (or can be
 * simply derived from) the data the tools returned. Anything else is "unsupported".
 */
const MONTHS = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*';

function stripNoise(text) {
  return String(text)
    .replace(/\b\d{4}-\d{2}-\d{2}\b/g, ' ')                       // ISO dates
    .replace(new RegExp(`\\b\\d{1,2}(?:st|nd|rd|th)?\\s+${MONTHS}(?:\\s+\\d{2,4})?`, 'gi'), ' ') // 26 Dec (2026)
    .replace(new RegExp(`\\b${MONTHS}\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+\\d{4})?`, 'gi'), ' ')  // Dec 26
    .replace(/^\s*\d+[.)]\s+/gm, ' ')                              // "1. " list numbers
    .replace(/\b\d{1,2}:\d{2}\b/g, ' ');                           // times
}

export function extractClaims(text) {
  const t = stripNoise(text); const out = [];
  const re = /(₹|rs\.?|inr|usd|\$|€|£|aed|a\$|c\$|s\$|¥)?\s?(\d{1,3}(?:,\d{2,3})+(?:\.\d+)?|\d+(?:\.\d+)?)\s?(%|k\b|thousand|lakhs?|lacs?|l\b|crores?|rupees)?/gi;
  let m;
  while ((m = re.exec(t))) {
    let v = Number(m[2].replace(/,/g, '')); if (!Number.isFinite(v)) continue;
    const unit = (m[3] || '').toLowerCase();
    if (unit === 'k' || unit === 'thousand') v *= 1000; else if (/^(lakh|lac|l)/.test(unit)) v *= 100000; else if (unit.startsWith('crore')) v *= 10000000;
    const kind = unit === '%' ? 'percent' : m[1] || unit === 'rupees' || unit === 'k' || /^(lakh|lac|l$|crore|thousand)/.test(unit) ? 'money' : 'plain';
    out.push({ raw: m[0].trim(), value: v, kind, integer: !m[2].includes('.') });
  }
  return out;
}

const near = (a, b, pctTol = 0.001, abs = 1) => Math.abs(a - b) <= Math.max(abs, Math.abs(b) * pctTol);

/** @param known numbers returned by tools */
export function verifyAnswer(text, known) {
  const uniq = [...new Set(known.map((n) => Math.round(n * 100) / 100))].slice(0, 300);
  const claims = extractClaims(text); const unsupported = [];
  for (const c of claims) {
    const v = c.value;
    if (c.kind === 'plain' && c.integer && ((v <= 31) || (v >= 2000 && v <= 2100))) continue; // days, counts, years
    if (c.kind === 'percent' && v === 100) continue;
    const tol = c.kind === 'percent' ? [0.0, 1] : [0.001, 1];
    let ok = uniq.some((k) => near(v, k, tol[0], tol[1]) || (c.kind === 'percent' && near(v, k * 100, 0, 1)));
    if (!ok) {
      outer: for (let i = 0; i < uniq.length && !ok; i++) {
        for (let j = 0; j < uniq.length; j++) {
          const a = uniq[i]; const b = uniq[j];
          if (c.kind === 'percent') { if (b && a <= b && near(v, (a / b) * 100, 0, 0.6)) { ok = true; break outer; } }
          else if ((Math.abs(a) > 31 && Math.abs(b) > 31 && (near(v, a + b, 0, 1) || near(v, Math.abs(a - b), 0, 1))) || (b && a >= b && near(v, a / b, 0.002, 0.5))) { ok = true; break outer; }
        }
      }
    }
    if (!ok) unsupported.push(c.raw);
  }
  return { ok: unsupported.length === 0, unsupported: [...new Set(unsupported)], checked: claims.length };
}
