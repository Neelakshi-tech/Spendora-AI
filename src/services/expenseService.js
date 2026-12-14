import {
  DEFAULT_CATEGORIES,
  DEFAULT_CATEGORY_BUDGETS,
  DEFAULT_SETTINGS,
  generateStarterExpenses,
} from '../data/defaultData';
import { getMonthKey, getPreviousMonthKey, getTodayISO } from '../utils/formatters';

const STORAGE_KEYS = {
  EXPENSES: 'spendwise_expenses_v1',
  CATEGORIES: 'spendwise_categories_v1',
  CATEGORY_BUDGETS: 'spendwise_category_budgets_v1',
  SETTINGS: 'spendwise_settings_v1',
  INITIALIZED: 'spendwise_initialized_v1',
};

export function generateExpenseId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `exp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeExpense(tx) {
  return {
    ...tx,
    transactionType: tx?.transactionType === 'income' ? 'income' : 'expense',
    amount: Math.round(Number(tx?.amount || 0) * 100) / 100,
  };
}

export function isExpenseTransaction(tx) {
  return (tx?.transactionType || 'expense') !== 'income';
}

/**
 * Loads persisted state from localStorage.
 * Structured as a clean data-access layer so migrating to Supabase PostgreSQL + RLS later
 * only requires swapping the persistence functions in this module.
 */
export function loadAppState() {
  try {
    const initialized = localStorage.getItem(STORAGE_KEYS.INITIALIZED);

    if (!initialized) {
      const initial = {
        expenses: generateStarterExpenses().map(normalizeExpense),
        categories: DEFAULT_CATEGORIES,
        categoryBudgets: DEFAULT_CATEGORY_BUDGETS,
        settings: DEFAULT_SETTINGS,
      };
      saveAllState(initial);
      localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
      return initial;
    }

    const expensesRaw = localStorage.getItem(STORAGE_KEYS.EXPENSES);
    const categoriesRaw = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
    const categoryBudgetsRaw = localStorage.getItem(STORAGE_KEYS.CATEGORY_BUDGETS);
    const settingsRaw = localStorage.getItem(STORAGE_KEYS.SETTINGS);

    const parsedExpenses = expensesRaw ? JSON.parse(expensesRaw) : [];
    return {
      expenses: Array.isArray(parsedExpenses) ? parsedExpenses.map(normalizeExpense) : [],
      categories: categoriesRaw ? JSON.parse(categoriesRaw) : DEFAULT_CATEGORIES,
      categoryBudgets: categoryBudgetsRaw ? JSON.parse(categoryBudgetsRaw) : {},
      settings: settingsRaw ? { ...DEFAULT_SETTINGS, ...JSON.parse(settingsRaw) } : DEFAULT_SETTINGS,
    };
  } catch {
    return {
      expenses: generateStarterExpenses().map(normalizeExpense),
      categories: DEFAULT_CATEGORIES,
      categoryBudgets: DEFAULT_CATEGORY_BUDGETS,
      settings: DEFAULT_SETTINGS,
    };
  }
}

export function saveAllState({ expenses, categories, categoryBudgets, settings }) {
  try {
    if (expenses !== undefined) {
      localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses));
    }
    if (categories !== undefined) {
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
    }
    if (categoryBudgets !== undefined) {
      localStorage.setItem(STORAGE_KEYS.CATEGORY_BUDGETS, JSON.stringify(categoryBudgets));
    }
    if (settings !== undefined) {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    }
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function saveExpenses(expenses) {
  localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses));
}

export function saveCategories(categories) {
  localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
}

export function saveCategoryBudgets(categoryBudgets) {
  localStorage.setItem(STORAGE_KEYS.CATEGORY_BUDGETS, JSON.stringify(categoryBudgets));
}

export function saveSettings(settings) {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
}

export function clearStoredAppData() {
  const cleanSettings = { ...DEFAULT_SETTINGS, monthlyBudget: 0, isDemoData: false };
  localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify([]));
  localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(DEFAULT_CATEGORIES));
  localStorage.setItem(STORAGE_KEYS.CATEGORY_BUDGETS, JSON.stringify({}));
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(cleanSettings));
  localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
  return {
    expenses: [],
    categories: DEFAULT_CATEGORIES,
    categoryBudgets: {},
    settings: cleanSettings,
  };
}

export function resetToDemoData() {
  const demo = {
    expenses: generateStarterExpenses().map(normalizeExpense),
    categories: DEFAULT_CATEGORIES,
    categoryBudgets: DEFAULT_CATEGORY_BUDGETS,
    settings: { ...DEFAULT_SETTINGS, isDemoData: true },
  };
  saveAllState(demo);
  localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
  return demo;
}

export function createExpenseRecord(input) {
  const now = new Date().toISOString();
  const transactionType = input.transactionType === 'income' ? 'income' : 'expense';
  return {
    id: generateExpenseId(),
    title: String(input.title || '').trim(),
    amount: Math.round(Number(input.amount) * 100) / 100,
    category: input.category || 'Others',
    transactionType,
    date: input.date || getTodayISO(),
    notes: String(input.notes || '').trim(),
    isRecurring: Boolean(input.isRecurring),
    recurringFrequency: input.isRecurring ? input.recurringFrequency || 'monthly' : 'monthly',
    isDemo: false,
    createdAt: now,
    updatedAt: now,
  };
}

export function addExpenseToList(expenses, input) {
  const record = createExpenseRecord(input);
  return {
    record,
    nextExpenses: [record, ...expenses],
  };
}

export function updateExpenseInList(expenses, id, updates) {
  const now = new Date().toISOString();
  let updatedRecord = null;
  const nextExpenses = expenses.map((item) => {
    if (item.id !== id) return item;
    updatedRecord = {
      ...item,
      title: updates.title !== undefined ? String(updates.title).trim() : item.title,
      amount:
        updates.amount !== undefined
          ? Math.round(Number(updates.amount) * 100) / 100
          : item.amount,
      category: updates.category !== undefined ? updates.category : item.category,
      transactionType:
        updates.transactionType !== undefined
          ? updates.transactionType === 'income'
            ? 'income'
            : 'expense'
          : item.transactionType || 'expense',
      date: updates.date !== undefined ? updates.date : item.date,
      notes: updates.notes !== undefined ? String(updates.notes).trim() : item.notes,
      isRecurring:
        updates.isRecurring !== undefined ? Boolean(updates.isRecurring) : item.isRecurring,
      recurringFrequency:
        updates.recurringFrequency !== undefined
          ? updates.recurringFrequency
          : item.recurringFrequency,
      isDemo: false,
      updatedAt: now,
    };
    return updatedRecord;
  });
  return { updatedRecord, nextExpenses };
}

export function deleteExpenseFromList(expenses, id) {
  return expenses.filter((item) => item.id !== id);
}

export function getAvailableMonths(expenses) {
  const set = new Set([getMonthKey(new Date())]);
  expenses.forEach((tx) => {
    if (tx.date) set.add(getMonthKey(tx.date));
  });
  return Array.from(set).sort((a, b) => b.localeCompare(a));
}

export function getBudgetWarningStatus(utilizationPct, hasBudget) {
  if (!hasBudget) {
    return {
      level: 'none',
      label: 'No allowance set',
      message: 'Set your monthly pocket money allowance to unlock daily limits and live alerts.',
    };
  }
  if (utilizationPct > 100) {
    return {
      level: 'exceeded',
      label: 'Allowance exceeded',
      message: `You are ${(utilizationPct - 100).toFixed(0)}% above your monthly allowance target.`,
    };
  }
  if (utilizationPct >= 90) {
    return {
      level: 'close',
      label: 'Close to limit',
      message: `${utilizationPct.toFixed(0)}% of your monthly allowance has been used.`,
    };
  }
  if (utilizationPct >= 75) {
    return {
      level: 'approaching',
      label: 'Approaching limit',
      message: `${utilizationPct.toFixed(0)}% of your monthly allowance is used — keep an eye on extras.`,
    };
  }
  return {
    level: 'healthy',
    label: 'On track',
    message: `${utilizationPct.toFixed(0)}% of your monthly allowance used so far.`,
  };
}

/**
 * Deterministic Pocket Money Planner calculator.
 * Handles zero remaining days and negative balances safely.
 */
export function calculatePocketMoneyPlan(expenses, monthlyBudget, selectedMonthKey) {
  const activeMonth = selectedMonthKey || getMonthKey(new Date());
  const [yStr, mStr] = activeMonth.split('-');
  const year = Number(yStr) || new Date().getFullYear();
  const monthIdx = (Number(mStr) || new Date().getMonth() + 1) - 1;
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();

  const now = new Date();
  const currentMonthKey = getMonthKey(now);

  let daysRemaining = 0;
  let daysElapsed = daysInMonth;

  if (activeMonth === currentMonthKey) {
    const todayDate = now.getDate();
    daysElapsed = todayDate;
    daysRemaining = Math.max(0, daysInMonth - todayDate + 1); // includes today
  } else if (activeMonth > currentMonthKey) {
    daysElapsed = 0;
    daysRemaining = daysInMonth;
  } else {
    daysElapsed = daysInMonth;
    daysRemaining = 0;
  }

  const monthRecords = expenses.filter((tx) => getMonthKey(tx.date) === activeMonth);
  const monthExpenses = monthRecords.filter(isExpenseTransaction);
  const monthIncome = monthRecords.filter((tx) => !isExpenseTransaction(tx));

  const baseAllowance = Math.max(0, Number(monthlyBudget) || 0);
  const extraIncome = monthIncome.reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
  const effectiveAllowance = baseAllowance + extraIncome;
  const totalSpent = monthExpenses.reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
  const remainingAmount = effectiveAllowance > 0 ? effectiveAllowance - totalSpent : -totalSpent;

  let dailyLimit = null;
  let dailyStatusNote = '';
  if (effectiveAllowance <= 0) {
    dailyLimit = null;
    dailyStatusNote = 'Set a monthly allowance to calculate your daily safe spending limit.';
  } else if (daysRemaining === 0) {
    dailyLimit = 0;
    dailyStatusNote = '0 days remaining in this selected month.';
  } else if (remainingAmount <= 0) {
    dailyLimit = 0;
    dailyStatusNote = 'Remaining allowance is depleted or negative — pause non-essential spending.';
  } else {
    dailyLimit = remainingAmount / daysRemaining;
    dailyStatusNote = `Calculated as remaining allowance ÷ ${daysRemaining} remaining day${daysRemaining === 1 ? '' : 's'}.`;
  }

  const remainingWeeks = daysRemaining > 0 ? Math.max(1, Math.ceil(daysRemaining / 7)) : 0;
  const weeklyRemainingLimit =
    effectiveAllowance > 0 && remainingAmount > 0 && remainingWeeks > 0
      ? remainingAmount / remainingWeeks
      : 0;
  const baselineWeeklyLimit = effectiveAllowance > 0 ? effectiveAllowance / (daysInMonth / 7) : 0;

  const utilizationPct = effectiveAllowance > 0 ? (totalSpent / effectiveAllowance) * 100 : 0;

  return {
    activeMonth,
    daysInMonth,
    daysElapsed,
    daysRemaining,
    remainingWeeks,
    baseAllowance,
    extraIncome,
    effectiveAllowance,
    totalSpent,
    remainingAmount,
    dailyLimit,
    dailyStatusNote,
    weeklyRemainingLimit,
    baselineWeeklyLimit,
    utilizationPct,
  };
}

export function calculateDashboardMetrics(expenses, monthlyBudget, selectedMonthKey) {
  const activeMonth = selectedMonthKey || getMonthKey(new Date());
  const prevMonth = getPreviousMonthKey(activeMonth);
  const todayISO = getTodayISO();

  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayISO = `${yesterdayDate.getFullYear()}-${String(yesterdayDate.getMonth() + 1).padStart(2, '0')}-${String(yesterdayDate.getDate()).padStart(2, '0')}`;

  const monthExpenses = expenses.filter(
    (tx) => getMonthKey(tx.date) === activeMonth && isExpenseTransaction(tx)
  );
  const monthIncome = expenses.filter(
    (tx) => getMonthKey(tx.date) === activeMonth && !isExpenseTransaction(tx)
  );
  const prevMonthExpenses = expenses.filter(
    (tx) => getMonthKey(tx.date) === prevMonth && isExpenseTransaction(tx)
  );

  const totalSpentThisMonth = monthExpenses.reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
  const extraIncomeThisMonth = monthIncome.reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
  const previousMonthSpent = prevMonthExpenses.reduce((sum, tx) => sum + Number(tx.amount || 0), 0);

  const todaysExpenses = expenses
    .filter((tx) => tx.date === todayISO && isExpenseTransaction(tx))
    .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);

  const yesterdayExpenses = expenses
    .filter((tx) => tx.date === yesterdayISO && isExpenseTransaction(tx))
    .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);

  const monthChangePct =
    previousMonthSpent > 0
      ? ((totalSpentThisMonth - previousMonthSpent) / previousMonthSpent) * 100
      : null;

  const todayChangePct =
    yesterdayExpenses > 0 ? ((todaysExpenses - yesterdayExpenses) / yesterdayExpenses) * 100 : null;

  const budgetValue = Number(monthlyBudget) || 0;
  const effectiveAllowance = budgetValue + extraIncomeThisMonth;
  const remainingBudget = effectiveAllowance > 0 ? effectiveAllowance - totalSpentThisMonth : 0;
  const utilizationPct =
    effectiveAllowance > 0 ? (totalSpentThisMonth / effectiveAllowance) * 100 : 0;
  const warning = getBudgetWarningStatus(utilizationPct, effectiveAllowance > 0);

  return {
    activeMonth,
    monthExpenses,
    totalSpentThisMonth,
    extraIncomeThisMonth,
    effectiveAllowance,
    previousMonthSpent,
    monthChangePct,
    todaysExpenses,
    yesterdayExpenses,
    todayChangePct,
    monthlyBudget: budgetValue,
    remainingBudget,
    utilizationPct,
    warning,
    transactionCountThisMonth: monthExpenses.length,
  };
}

export function filterExpensesByRange(expenses, rangeKey = '30d', selectedMonthKey = null) {
  const onlyExpenses = expenses.filter(isExpenseTransaction);
  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

  if (rangeKey === 'month' && selectedMonthKey) {
    return onlyExpenses.filter((tx) => getMonthKey(tx.date) === selectedMonthKey);
  }

  const days = rangeKey === '7d' ? 7 : rangeKey === '3m' ? 90 : 30;
  const start = new Date(end);
  start.setDate(start.getDate() - (days - 1));
  start.setHours(0, 0, 0, 0);

  return onlyExpenses.filter((tx) => {
    const [y, m, d] = tx.date.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return dt >= start && dt <= end;
  });
}

export function getCategoryBreakdown(expenses, categories, rangeKey = 'month', selectedMonthKey = null) {
  const scoped = filterExpensesByRange(expenses, rangeKey, selectedMonthKey);
  const total = scoped.reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
  const categoryMap = new Map(categories.map((c) => [c.name, c]));

  const totalsByCategory = {};
  scoped.forEach((tx) => {
    totalsByCategory[tx.category] = (totalsByCategory[tx.category] || 0) + Number(tx.amount || 0);
  });

  const breakdown = Object.entries(totalsByCategory)
    .map(([name, value]) => {
      const meta = categoryMap.get(name) || {
        name,
        color: '#94A3B8',
        icon: 'layers',
      };
      return {
        name,
        value,
        percentage: total > 0 ? Math.round((value / total) * 100) : 0,
        color: meta.color,
        icon: meta.icon,
      };
    })
    .sort((a, b) => b.value - a.value);

  return {
    total,
    breakdown,
  };
}

export function getSpendingTrendSeries(expenses, rangeKey = '7d') {
  const onlyExpenses = expenses.filter(isExpenseTransaction);
  const now = new Date();

  if (rangeKey === '7d') {
    const series = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', { weekday: 'short' });
      const fullDate = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const amount = onlyExpenses
        .filter((tx) => tx.date === iso)
        .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
      series.push({ label, fullDate, iso, amount });
    }
    return series;
  }

  if (rangeKey === '30d') {
    const series = [];
    for (let i = 29; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const amount = onlyExpenses
        .filter((tx) => tx.date === iso)
        .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
      series.push({ label, fullDate: label, iso, amount });
    }
    return series;
  }

  // 3m: group into weekly buckets across last 12 weeks
  const buckets = [];
  for (let w = 11; w >= 0; w -= 1) {
    const endD = new Date(now.getFullYear(), now.getMonth(), now.getDate() - w * 7);
    const startD = new Date(endD);
    startD.setDate(startD.getDate() - 6);
    startD.setHours(0, 0, 0, 0);
    endD.setHours(23, 59, 59, 999);

    const amount = onlyExpenses
      .filter((tx) => {
        const [y, m, d] = tx.date.split('-').map(Number);
        const dt = new Date(y, m - 1, d);
        return dt >= startD && dt <= endD;
      })
      .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);

    const label = endD.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    buckets.push({
      label,
      fullDate: `${startD.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${label}`,
      amount,
    });
  }
  return buckets;
}

export function calculateInsights(expenses, monthlyBudget, categoryBudgets, categories, selectedMonthKey) {
  const onlyExpenses = expenses.filter(isExpenseTransaction);
  const activeMonth = selectedMonthKey || getMonthKey(new Date());
  const prevMonth = getPreviousMonthKey(activeMonth);
  const monthExpenses = onlyExpenses.filter((tx) => getMonthKey(tx.date) === activeMonth);
  const prevMonthExpenses = onlyExpenses.filter((tx) => getMonthKey(tx.date) === prevMonth);

  if (onlyExpenses.length === 0) {
    return {
      hasData: false,
      activeMonth,
      monthExpensesCount: 0,
    };
  }

  const totalAllTime = onlyExpenses.reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
  const currentMonthTotal = monthExpenses.reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
  const previousMonthTotal = prevMonthExpenses.reduce((sum, tx) => sum + Number(tx.amount || 0), 0);

  const scopeExpenses = monthExpenses.length > 0 ? monthExpenses : onlyExpenses;
  const scopeTotal = scopeExpenses.reduce((sum, tx) => sum + Number(tx.amount || 0), 0);

  const categoryTotals = {};
  const categoryCounts = {};
  scopeExpenses.forEach((tx) => {
    categoryTotals[tx.category] = (categoryTotals[tx.category] || 0) + Number(tx.amount || 0);
    categoryCounts[tx.category] = (categoryCounts[tx.category] || 0) + 1;
  });

  const categoryMap = new Map(categories.map((c) => [c.name, c]));
  const categoryAnalysis = Object.entries(categoryTotals)
    .map(([name, spent]) => {
      const meta = categoryMap.get(name) || { name, color: '#94A3B8', icon: 'layers' };
      const budget = Number(categoryBudgets?.[name] || 0);
      return {
        name,
        spent,
        count: categoryCounts[name] || 0,
        sharePct: scopeTotal > 0 ? (spent / scopeTotal) * 100 : 0,
        budget,
        budgetPct: budget > 0 ? (spent / budget) * 100 : null,
        color: meta.color,
        icon: meta.icon,
      };
    })
    .sort((a, b) => b.spent - a.spent);

  const highestCategory = categoryAnalysis[0] || null;
  const highestExpense =
    [...scopeExpenses].sort((a, b) => Number(b.amount) - Number(a.amount))[0] || null;

  const dayTotals = {};
  scopeExpenses.forEach((tx) => {
    dayTotals[tx.date] = (dayTotals[tx.date] || 0) + Number(tx.amount || 0);
  });

  const dayEntries = Object.entries(dayTotals).sort((a, b) => b[1] - a[1]);
  const mostExpensiveDay = dayEntries[0] ? { date: dayEntries[0][0], total: dayEntries[0][1] } : null;

  const activeDaysCount = Math.max(1, Object.keys(dayTotals).length);
  const averageDailySpending = scopeTotal / activeDaysCount;

  const monthDelta = currentMonthTotal - previousMonthTotal;
  const monthPctChange =
    previousMonthTotal > 0 ? (monthDelta / previousMonthTotal) * 100 : null;

  const recurringItems = onlyExpenses.filter((tx) => tx.isRecurring);
  const recurringMonthlyTotal = recurringItems.reduce((sum, tx) => sum + Number(tx.amount || 0), 0);

  return {
    hasData: true,
    activeMonth,
    usingAllTimeFallback: monthExpenses.length === 0,
    monthExpensesCount: monthExpenses.length,
    totalAllTime,
    scopeTotal,
    currentMonthTotal,
    previousMonthTotal,
    monthDelta,
    monthPctChange,
    highestCategory,
    highestExpense,
    averageDailySpending,
    activeDaysCount,
    mostExpensiveDay,
    categoryAnalysis,
    recurringItems,
    recurringMonthlyTotal,
    monthlyBudget: Number(monthlyBudget || 0),
  };
}

/**
 * Exports full Spendora AI backup JSON (transactions, categories, categoryBudgets, settings, groups)
 */
export function buildBackupPayload({ expenses, categories, categoryBudgets, settings, groups }) {
  return {
    app: 'Spendora AI',
    version: 1,
    exportedAt: new Date().toISOString(),
    data: {
      expenses,
      categories,
      categoryBudgets,
      settings,
      groups,
    },
  };
}

export function validateAndParseBackupJSON(rawJsonString) {
  let parsed;
  try {
    parsed = JSON.parse(rawJsonString);
  } catch {
    return { ok: false, error: 'Invalid JSON file format.' };
  }

  const payload = parsed?.data && typeof parsed.data === 'object' ? parsed.data : parsed;
  if (!payload || !Array.isArray(payload.expenses)) {
    return { ok: false, error: 'Backup file does not contain valid Spendora expenses.' };
  }

  const cleanExpenses = payload.expenses
    .filter((tx) => tx && typeof tx.title === 'string' && Number(tx.amount) > 0 && typeof tx.date === 'string')
    .map((tx) => ({
      id: typeof tx.id === 'string' && tx.id ? tx.id : generateExpenseId(),
      title: String(tx.title).trim().slice(0, 100),
      amount: Math.round(Number(tx.amount) * 100) / 100,
      category: typeof tx.category === 'string' ? tx.category.trim().slice(0, 40) : 'Others',
      transactionType: tx.transactionType === 'income' ? 'income' : 'expense',
      date: tx.date.slice(0, 10),
      notes: typeof tx.notes === 'string' ? tx.notes.trim().slice(0, 400) : '',
      isRecurring: Boolean(tx.isRecurring),
      recurringFrequency: tx.recurringFrequency === 'weekly' ? 'weekly' : 'monthly',
      isDemo: Boolean(tx.isDemo),
      createdAt: tx.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));

  const cleanCategories = Array.isArray(payload.categories) && payload.categories.length > 0
    ? payload.categories
    : DEFAULT_CATEGORIES;

  const cleanCategoryBudgets =
    payload.categoryBudgets && typeof payload.categoryBudgets === 'object'
      ? payload.categoryBudgets
      : {};

  const cleanSettings =
    payload.settings && typeof payload.settings === 'object'
      ? { ...DEFAULT_SETTINGS, ...payload.settings, isDemoData: false }
      : { ...DEFAULT_SETTINGS, isDemoData: false };

  const cleanGroups = Array.isArray(payload.groups) ? payload.groups : [];

  return {
    ok: true,
    data: {
      expenses: cleanExpenses,
      categories: cleanCategories,
      categoryBudgets: cleanCategoryBudgets,
      settings: cleanSettings,
      groups: cleanGroups,
    },
  };
}
