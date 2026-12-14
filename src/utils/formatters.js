import { CURRENCIES } from '../data/defaultData';

export function getCurrencyMeta(currencyCode = 'INR') {
  return CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];
}

export function formatCurrency(amount, currencyCode = 'INR', options = {}) {
  const num = Number(amount) || 0;
  const meta = getCurrencyMeta(currencyCode);
  const hasFraction = Math.abs(num % 1) > 0.001;

  try {
    return new Intl.NumberFormat(meta.locale, {
      style: 'currency',
      currency: meta.code,
      minimumFractionDigits: options.decimals !== undefined ? options.decimals : hasFraction ? 2 : 0,
      maximumFractionDigits: options.decimals !== undefined ? options.decimals : 2,
    }).format(num);
  } catch {
    return `${meta.symbol}${num.toFixed(hasFraction ? 2 : 0)}`;
  }
}

export function formatCompactCurrency(amount, currencyCode = 'INR') {
  const num = Number(amount) || 0;
  const meta = getCurrencyMeta(currencyCode);
  if (num >= 100000) {
    return `${meta.symbol}${(num / 100000).toFixed(1)}L`;
  }
  if (num >= 1000) {
    return `${meta.symbol}${(num / 1000).toFixed(1)}k`;
  }
  return `${meta.symbol}${Math.round(num)}`;
}

export function getTodayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getMonthKey(dateInput = new Date()) {
  if (typeof dateInput === 'string' && dateInput.length >= 7) {
    return dateInput.slice(0, 7);
  }
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function getPreviousMonthKey(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabel(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function formatDateReadable(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatRelativeDate(dateStr) {
  if (!dateStr) return '';
  const today = getTodayISO();
  if (dateStr === today) return 'Today';

  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayISO = `${yesterdayDate.getFullYear()}-${String(yesterdayDate.getMonth() + 1).padStart(2, '0')}-${String(yesterdayDate.getDate()).padStart(2, '0')}`;
  if (dateStr === yesterdayISO) return 'Yesterday';

  return formatDateReadable(dateStr);
}

export function exportTransactionsToCSV(transactions, currencyCode = 'INR') {
  const headers = ['ID', 'Date', 'Title', 'Category', `Amount (${currencyCode})`, 'Recurring', 'Notes'];

  const escapeCell = (val) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = transactions.map((tx) => [
    tx.id,
    tx.date,
    tx.title,
    tx.category,
    Number(tx.amount).toFixed(2),
    tx.isRecurring ? `Yes (${tx.recurringFrequency || 'monthly'})` : 'No',
    tx.notes || '',
  ]);

  const csvContent = [headers, ...rows].map((row) => row.map(escapeCell).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `spendora-expenses-${getTodayISO()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
