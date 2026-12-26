import { daysBetween, parseISO } from './calc';

export function fmtDate(iso, today, { withYear = false } = {}) {
  if (!iso) return '';
  if (today) { const d = daysBetween(iso, today); if (d === 0) return 'Today'; if (d === 1) return 'Yesterday'; }
  return parseISO(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', ...(withYear || (today && iso.slice(0, 4) !== today.slice(0, 4)) ? { year: 'numeric' } : {}) });
}
export const fmtMonth = (iso) => parseISO(iso).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
export const fmtDayShort = (iso) => parseISO(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

export function relativeDue(iso, today) {
  const d = daysBetween(today, iso);
  if (d < 0) return `${-d} day${d === -1 ? '' : 's'} overdue`;
  if (d === 0) return 'Due today'; if (d === 1) return 'Due tomorrow';
  return `Due in ${d} days`;
}
