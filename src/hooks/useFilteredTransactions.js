import { useMemo } from 'react';
import { getTodayISO, getMonthKey } from '../utils/formatters';

export function useFilteredTransactions(expenses, filters) {
  return useMemo(() => {
    const {
      search = '',
      category = 'all',
      transactionType = 'all',
      dateRange = 'all',
      customStart = '',
      customEnd = '',
      sortBy = 'newest',
      selectedMonth = '',
    } = filters || {};

    const todayISO = getTodayISO();
    const now = new Date();
    const normalizedSearch = search.trim().toLowerCase();

    const filtered = expenses.filter((tx) => {
      if (normalizedSearch) {
        const matchTitle = tx.title.toLowerCase().includes(normalizedSearch);
        const matchNotes = (tx.notes || '').toLowerCase().includes(normalizedSearch);
        const matchCategory = tx.category.toLowerCase().includes(normalizedSearch);
        if (!matchTitle && !matchNotes && !matchCategory) return false;
      }

      if (category !== 'all' && tx.category !== category) {
        return false;
      }

      if (transactionType !== 'all') {
        const txType = tx.transactionType || 'expense';
        if (txType !== transactionType) return false;
      }

      if (dateRange === 'today' && tx.date !== todayISO) {
        return false;
      }

      if (dateRange === '7d' || dateRange === '30d') {
        const days = dateRange === '7d' ? 7 : 30;
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1));
        start.setHours(0, 0, 0, 0);
        const [y, m, d] = tx.date.split('-').map(Number);
        const txDate = new Date(y, m - 1, d);
        if (txDate < start) return false;
      }

      if (dateRange === 'month' && selectedMonth) {
        if (getMonthKey(tx.date) !== selectedMonth) return false;
      }

      if (dateRange === 'custom') {
        if (customStart && tx.date < customStart) return false;
        if (customEnd && tx.date > customEnd) return false;
      }

      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      if (sortBy === 'oldest') {
        return a.date.localeCompare(b.date) || (a.createdAt || '').localeCompare(b.createdAt || '');
      }
      if (sortBy === 'highest') {
        return Number(b.amount) - Number(a.amount);
      }
      if (sortBy === 'lowest') {
        return Number(a.amount) - Number(b.amount);
      }
      // newest default
      return b.date.localeCompare(a.date) || (b.createdAt || '').localeCompare(a.createdAt || '');
    });

    return sorted;
  }, [expenses, filters]);
}
