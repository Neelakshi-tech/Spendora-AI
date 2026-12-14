import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  addExpenseToList,
  calculateDashboardMetrics,
  calculatePocketMoneyPlan,
  clearStoredAppData,
  deleteExpenseFromList,
  getAvailableMonths,
  loadAppState,
  resetToDemoData,
  saveAllState,
  saveCategories,
  saveCategoryBudgets,
  saveExpenses,
  saveSettings,
  updateExpenseInList,
  validateAndParseBackupJSON,
} from '../services/expenseService';
import {
  buildGroupExpenseRecord,
  clearGroupsState,
  generateGroupId,
  loadGroupsState,
  resetGroupsToDemo,
  saveGroupsState,
} from '../services/groupService';
import {
  detectSpendingAnomalies,
  generateBudgetCoachGuidance,
  generateSpendingInsights,
} from '../services/insightService';
import { fetchAIServerStatus } from '../services/aiService';
import { getMonthKey, getTodayISO } from '../utils/formatters';

const DISMISSED_ANOMALIES_KEY = 'spendwise_dismissed_anomalies_v1';
const ASSISTANT_CHAT_KEY = 'spendwise_assistant_history_v1';

const SpendWiseContext = createContext(null);

export function SpendWiseProvider({ children }) {
  const initialState = useMemo(() => loadAppState(), []);
  const initialGroups = useMemo(() => loadGroupsState(true), []);

  const [expenses, setExpenses] = useState(initialState.expenses);
  const [categories, setCategories] = useState(initialState.categories);
  const [categoryBudgets, setCategoryBudgets] = useState(initialState.categoryBudgets);
  const [settings, setSettings] = useState(initialState.settings);
  const [groups, setGroups] = useState(initialGroups);
  const [selectedMonth, setSelectedMonth] = useState(getMonthKey(new Date()));

  const [aiServerStatus, setAiServerStatus] = useState({
    checked: false,
    configured: false,
    model: null,
    mode: 'demo-local',
  });

  const [dismissedAnomalyIds, setDismissedAnomalyIds] = useState(() => {
    try {
      const raw = localStorage.getItem(DISMISSED_ANOMALIES_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [chatHistory, setChatHistory] = useState(() => {
    try {
      const raw = localStorage.getItem(ASSISTANT_CHAT_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
    } catch {
      return null;
    }
  });

  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [toasts, setToasts] = useState([]);

  const toastTimersRef = useRef({});

  // Check real Gemini availability from Express backend
  useEffect(() => {
    let active = true;
    fetchAIServerStatus().then((status) => {
      if (active) {
        setAiServerStatus({ checked: true, ...status });
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Sync theme class to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  const dismissToast = useCallback((id) => {
    if (toastTimersRef.current[id]) {
      clearTimeout(toastTimersRef.current[id]);
      delete toastTimersRef.current[id];
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    ({ title, message, type = 'success', duration = 3800 }) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, message, type }]);
      toastTimersRef.current[id] = setTimeout(() => {
        dismissToast(id);
      }, duration);
    },
    [dismissToast]
  );

  const availableMonths = useMemo(() => getAvailableMonths(expenses), [expenses]);

  useEffect(() => {
    if (!availableMonths.includes(selectedMonth)) {
      setSelectedMonth(availableMonths[0] || getMonthKey(new Date()));
    }
  }, [availableMonths, selectedMonth]);

  const dashboardMetrics = useMemo(
    () => calculateDashboardMetrics(expenses, settings.monthlyBudget, selectedMonth),
    [expenses, settings.monthlyBudget, selectedMonth]
  );

  const pocketMoneyPlan = useMemo(
    () => calculatePocketMoneyPlan(expenses, settings.monthlyBudget, selectedMonth),
    [expenses, settings.monthlyBudget, selectedMonth]
  );

  const hasDemoEntries = useMemo(
    () => Boolean(settings.isDemoData) || expenses.some((tx) => tx.isDemo),
    [settings.isDemoData, expenses]
  );

  const aiInsights = useMemo(
    () =>
      generateSpendingInsights(
        expenses,
        categories,
        categoryBudgets,
        settings,
        selectedMonth
      ),
    [expenses, categories, categoryBudgets, settings, selectedMonth]
  );

  const budgetCoach = useMemo(
    () =>
      generateBudgetCoachGuidance(
        expenses,
        categories,
        categoryBudgets,
        settings,
        selectedMonth
      ),
    [expenses, categories, categoryBudgets, settings, selectedMonth]
  );

  const anomalyReport = useMemo(() => {
    const raw = detectSpendingAnomalies(expenses, categories, selectedMonth);
    const activeAnomalies = raw.anomalies.filter(
      (item) => !dismissedAnomalyIds.includes(item.id)
    );
    return {
      ...raw,
      allAnomaliesCount: raw.anomalies.length,
      anomalies: activeAnomalies,
    };
  }, [expenses, categories, selectedMonth, dismissedAnomalyIds]);

  const dismissAnomaly = useCallback((anomalyId) => {
    setDismissedAnomalyIds((prev) => {
      if (prev.includes(anomalyId)) return prev;
      const next = [...prev, anomalyId];
      try {
        localStorage.setItem(DISMISSED_ANOMALIES_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  }, []);

  const resetDismissedAnomalies = useCallback(() => {
    setDismissedAnomalyIds([]);
    try {
      localStorage.removeItem(DISMISSED_ANOMALIES_KEY);
    } catch {
      // Ignore storage error
    }
  }, []);

  const updateChatHistory = useCallback((updater) => {
    setChatHistory((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      try {
        if (!next || next.length === 0) {
          localStorage.removeItem(ASSISTANT_CHAT_KEY);
        } else {
          localStorage.setItem(ASSISTANT_CHAT_KEY, JSON.stringify(next.slice(-30)));
        }
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const checkBudgetThresholdToast = useCallback(
    (prevPct, nextPct, hasBudget) => {
      if (!hasBudget) return;
      if (prevPct <= 100 && nextPct > 100) {
        addToast({
          type: 'error',
          title: 'Monthly allowance exceeded',
          message: `You've reached ${nextPct.toFixed(0)}% of your monthly allowance.`,
          duration: 5000,
        });
      } else if (prevPct < 90 && nextPct >= 90) {
        addToast({
          type: 'warning',
          title: 'Close to monthly limit',
          message: `You've used ${nextPct.toFixed(0)}% of your monthly allowance.`,
          duration: 4600,
        });
      } else if (prevPct < 75 && nextPct >= 75) {
        addToast({
          type: 'warning',
          title: 'Approaching monthly limit',
          message: `You've used ${nextPct.toFixed(0)}% of your monthly allowance.`,
          duration: 4200,
        });
      }
    },
    [addToast]
  );

  const handleAddExpense = useCallback(
    (input) => {
      const prevMetrics = calculateDashboardMetrics(expenses, settings.monthlyBudget, selectedMonth);
      const { record, nextExpenses } = addExpenseToList(expenses, input);
      setExpenses(nextExpenses);
      saveExpenses(nextExpenses);

      const nextMetrics = calculateDashboardMetrics(
        nextExpenses,
        settings.monthlyBudget,
        selectedMonth
      );

      addToast({
        type: 'success',
        title: record.transactionType === 'income' ? 'Allowance added' : 'Expense added',
        message: `${record.title} saved under ${record.category}.`,
      });

      if (record.transactionType !== 'income') {
        checkBudgetThresholdToast(
          prevMetrics.utilizationPct,
          nextMetrics.utilizationPct,
          nextMetrics.effectiveAllowance > 0
        );
      }

      return record;
    },
    [expenses, settings.monthlyBudget, selectedMonth, addToast, checkBudgetThresholdToast]
  );

  const handleAddMultipleExpenses = useCallback(
    (inputs) => {
      const validInputs = (inputs || []).filter(
        (item) => item && String(item.title || '').trim() && Number(item.amount) > 0
      );
      if (validInputs.length === 0) return [];

      let working = expenses;
      const created = [];
      validInputs.forEach((item) => {
        const { record, nextExpenses } = addExpenseToList(working, item);
        working = nextExpenses;
        created.push(record);
      });

      setExpenses(working);
      saveExpenses(working);

      addToast({
        type: 'success',
        title: `${created.length} expense${created.length === 1 ? '' : 's'} added`,
        message: created.map((c) => c.title).join(', '),
      });

      return created;
    },
    [expenses, addToast]
  );

  const handleUpdateExpense = useCallback(
    (id, updates) => {
      const prevMetrics = calculateDashboardMetrics(expenses, settings.monthlyBudget, selectedMonth);
      const { updatedRecord, nextExpenses } = updateExpenseInList(expenses, id, updates);
      if (!updatedRecord) return null;
      setExpenses(nextExpenses);
      saveExpenses(nextExpenses);

      const nextMetrics = calculateDashboardMetrics(
        nextExpenses,
        settings.monthlyBudget,
        selectedMonth
      );

      addToast({
        type: 'success',
        title: 'Transaction updated',
        message: `${updatedRecord.title} has been updated.`,
      });

      checkBudgetThresholdToast(
        prevMetrics.utilizationPct,
        nextMetrics.utilizationPct,
        nextMetrics.effectiveAllowance > 0
      );

      return updatedRecord;
    },
    [expenses, settings.monthlyBudget, selectedMonth, addToast, checkBudgetThresholdToast]
  );

  const handleDeleteExpense = useCallback(
    (id) => {
      const target = expenses.find((item) => item.id === id);
      const nextExpenses = deleteExpenseFromList(expenses, id);
      setExpenses(nextExpenses);
      saveExpenses(nextExpenses);

      addToast({
        type: 'info',
        title: 'Transaction deleted',
        message: target ? `${target.title} removed from history.` : 'Transaction deleted.',
      });
    },
    [expenses, addToast]
  );

  const handleLogRecurringCopy = useCallback(
    (expense) => {
      const { record, nextExpenses } = addExpenseToList(expenses, {
        title: expense.title,
        amount: expense.amount,
        category: expense.category,
        transactionType: expense.transactionType || 'expense',
        date: getTodayISO(),
        notes: expense.notes ? `${expense.notes} (Logged recurring)` : 'Logged from recurring template',
        isRecurring: false,
      });
      setExpenses(nextExpenses);
      saveExpenses(nextExpenses);

      addToast({
        type: 'success',
        title: 'Recurring expense logged',
        message: `${record.title} added for today.`,
      });
    },
    [expenses, addToast]
  );

  const handleUpdateSettings = useCallback(
    (partialSettings, silent = false) => {
      setSettings((prev) => {
        const next = { ...prev, ...partialSettings };
        saveSettings(next);
        return next;
      });
      if (!silent) {
        addToast({
          type: 'success',
          title: 'Settings saved',
          message: 'Your preferences have been updated.',
        });
      }
    },
    [addToast]
  );

  const toggleTheme = useCallback(() => {
    setSettings((prev) => {
      const nextTheme = prev.theme === 'dark' ? 'light' : 'dark';
      const next = { ...prev, theme: nextTheme };
      saveSettings(next);
      return next;
    });
  }, []);

  const handleSetMonthlyBudget = useCallback(
    (amount) => {
      const parsed = Math.max(0, Number(amount) || 0);
      setSettings((prev) => {
        const next = { ...prev, monthlyBudget: parsed };
        saveSettings(next);
        return next;
      });
      addToast({
        type: 'success',
        title: 'Monthly allowance updated',
        message: 'Your monthly allowance target has been saved.',
      });
    },
    [addToast]
  );

  const handleSetCategoryBudget = useCallback(
    (categoryName, amount) => {
      const parsed = Math.max(0, Number(amount) || 0);
      setCategoryBudgets((prev) => {
        const next = { ...prev };
        if (parsed <= 0) {
          delete next[categoryName];
        } else {
          next[categoryName] = parsed;
        }
        saveCategoryBudgets(next);
        return next;
      });
      addToast({
        type: 'success',
        title: 'Category budget updated',
        message: `${categoryName} limit saved.`,
      });
    },
    [addToast]
  );

  const handleAddCategory = useCallback(
    ({ name, color, icon }) => {
      const cleanName = String(name || '').trim();
      if (!cleanName) {
        return { ok: false, error: 'Category name is required.' };
      }
      const exists = categories.some(
        (c) => c.name.toLowerCase() === cleanName.toLowerCase()
      );
      if (exists) {
        return { ok: false, error: 'A category with this name already exists.' };
      }

      const newCat = {
        id: cleanName,
        name: cleanName,
        color: color || '#9567FF',
        icon: icon || 'sparkles',
        isDefault: false,
      };
      const nextCategories = [...categories, newCat];
      setCategories(nextCategories);
      saveCategories(nextCategories);

      addToast({
        type: 'success',
        title: 'Category created',
        message: `${cleanName} is now available for expenses.`,
      });
      return { ok: true, category: newCat };
    },
    [categories, addToast]
  );

  const handleDeleteCategory = useCallback(
    (categoryName) => {
      const target = categories.find((c) => c.name === categoryName);
      if (!target) return { ok: false, error: 'Category not found.' };
      if (target.isDefault) {
        return { ok: false, error: 'Default categories cannot be deleted.' };
      }

      const inUseCount = expenses.filter((tx) => tx.category === categoryName).length;
      if (inUseCount > 0) {
        return {
          ok: false,
          error: `Cannot delete "${categoryName}" while ${inUseCount} transaction${inUseCount > 1 ? 's' : ''} use it.`,
        };
      }

      const nextCategories = categories.filter((c) => c.name !== categoryName);
      setCategories(nextCategories);
      saveCategories(nextCategories);

      setCategoryBudgets((prev) => {
        const next = { ...prev };
        delete next[categoryName];
        saveCategoryBudgets(next);
        return next;
      });

      addToast({
        type: 'info',
        title: 'Category removed',
        message: `${categoryName} was deleted.`,
      });
      return { ok: true };
    },
    [categories, expenses, addToast]
  );

  // Group Expense Splitter actions
  const handleCreateGroup = useCallback(
    ({ name, description, memberNames }) => {
      const cleanName = String(name || '').trim();
      const uniqueMembers = Array.from(
        new Set((memberNames || []).map((m) => String(m).trim()).filter(Boolean))
      );
      if (!cleanName || uniqueMembers.length < 2) {
        return { ok: false, error: 'Enter a group name and at least 2 members.' };
      }
      const newGroup = {
        id: generateGroupId('grp'),
        name: cleanName,
        description: String(description || '').trim(),
        members: uniqueMembers.map((mName, idx) => ({
          id: `${generateGroupId('mem')}-${idx}`,
          name: mName,
        })),
        expenses: [],
        isDemo: false,
        createdAt: new Date().toISOString(),
      };
      setGroups((prev) => {
        const next = [newGroup, ...prev];
        saveGroupsState(next);
        return next;
      });
      addToast({
        type: 'success',
        title: 'Group created',
        message: `${cleanName} is ready with ${uniqueMembers.length} members.`,
      });
      return { ok: true, group: newGroup };
    },
    [addToast]
  );

  const handleAddGroupMember = useCallback(
    (groupId, memberName) => {
      const clean = String(memberName || '').trim();
      if (!clean) return { ok: false, error: 'Member name is required.' };
      let errorMsg = '';
      setGroups((prev) => {
        const next = prev.map((g) => {
          if (g.id !== groupId) return g;
          if (g.members.some((m) => m.name.toLowerCase() === clean.toLowerCase())) {
            errorMsg = 'Member already exists in this group.';
            return g;
          }
          return {
            ...g,
            members: [...g.members, { id: generateGroupId('mem'), name: clean }],
          };
        });
        saveGroupsState(next);
        return next;
      });
      if (errorMsg) return { ok: false, error: errorMsg };
      addToast({ type: 'success', title: 'Member added', message: `${clean} joined the group.` });
      return { ok: true };
    },
    [addToast]
  );

  const handleAddGroupExpense = useCallback(
    (groupId, expenseInput) => {
      const record = buildGroupExpenseRecord(expenseInput);
      setGroups((prev) => {
        const next = prev.map((g) =>
          g.id === groupId
            ? { ...g, isDemo: false, expenses: [record, ...(g.expenses || [])] }
            : g
        );
        saveGroupsState(next);
        return next;
      });
      addToast({
        type: 'success',
        title: 'Shared expense added',
        message: `${record.title} recorded in group.`,
      });
      return record;
    },
    [addToast]
  );

  const handleDeleteGroupExpense = useCallback(
    (groupId, expenseId) => {
      setGroups((prev) => {
        const next = prev.map((g) =>
          g.id === groupId
            ? { ...g, expenses: (g.expenses || []).filter((e) => e.id !== expenseId) }
            : g
        );
        saveGroupsState(next);
        return next;
      });
      addToast({ type: 'info', title: 'Shared expense removed', message: 'Balances recalculated.' });
    },
    [addToast]
  );

  const handleDeleteGroup = useCallback(
    (groupId) => {
      setGroups((prev) => {
        const next = prev.filter((g) => g.id !== groupId);
        saveGroupsState(next);
        return next;
      });
      addToast({ type: 'info', title: 'Group deleted', message: 'Group ledger removed.' });
    },
    [addToast]
  );

  const handleImportBackup = useCallback(
    (rawJsonString) => {
      const parsed = validateAndParseBackupJSON(rawJsonString);
      if (!parsed.ok) {
        addToast({ type: 'error', title: 'Restore failed', message: parsed.error });
        return parsed;
      }
      const { expenses: nextExp, categories: nextCat, categoryBudgets: nextBud, settings: nextSet, groups: nextGrp } =
        parsed.data;
      setExpenses(nextExp);
      setCategories(nextCat);
      setCategoryBudgets(nextBud);
      setSettings(nextSet);
      setGroups(nextGrp);
      saveAllState({
        expenses: nextExp,
        categories: nextCat,
        categoryBudgets: nextBud,
        settings: nextSet,
      });
      saveGroupsState(nextGrp);
      addToast({
        type: 'success',
        title: 'Backup restored',
        message: `Loaded ${nextExp.length} transactions and ${nextGrp.length} groups.`,
      });
      return { ok: true };
    },
    [addToast]
  );

  const handleClearAllData = useCallback(() => {
    const emptyState = clearStoredAppData();
    const emptyGroups = clearGroupsState();
    setExpenses(emptyState.expenses);
    setCategories(emptyState.categories);
    setCategoryBudgets(emptyState.categoryBudgets);
    setSettings(emptyState.settings);
    setGroups(emptyGroups);
    setSelectedMonth(getMonthKey(new Date()));
    resetDismissedAnomalies();
    updateChatHistory(null);
    addToast({
      type: 'info',
      title: 'Application data cleared',
      message: 'All transactions, budgets, and groups have been reset.',
    });
  }, [addToast, resetDismissedAnomalies, updateChatHistory]);

  const handleLoadDemoData = useCallback(() => {
    const demo = resetToDemoData();
    const demoGroups = resetGroupsToDemo();
    setExpenses(demo.expenses);
    setCategories(demo.categories);
    setCategoryBudgets(demo.categoryBudgets);
    setSettings(demo.settings);
    setGroups(demoGroups);
    setSelectedMonth(getMonthKey(new Date()));
    resetDismissedAnomalies();
    updateChatHistory(null);
    addToast({
      type: 'success',
      title: 'Sample data restored',
      message: 'Starter student transactions, budgets, and hostel group loaded.',
    });
  }, [addToast, resetDismissedAnomalies, updateChatHistory]);

  const openAddExpenseModal = useCallback(() => {
    setEditingExpense(null);
    setIsExpenseModalOpen(true);
  }, []);

  const openEditExpenseModal = useCallback((expense) => {
    setEditingExpense(expense);
    setIsExpenseModalOpen(true);
  }, []);

  const closeExpenseModal = useCallback(() => {
    setIsExpenseModalOpen(false);
    setEditingExpense(null);
  }, []);

  const value = {
    expenses,
    categories,
    categoryBudgets,
    settings,
    groups,
    selectedMonth,
    setSelectedMonth,
    availableMonths,
    dashboardMetrics,
    pocketMoneyPlan,
    hasDemoEntries,
    aiInsights,
    budgetCoach,
    anomalyReport,
    aiServerStatus,
    chatHistory,
    updateChatHistory,
    dismissAnomaly,
    resetDismissedAnomalies,
    isExpenseModalOpen,
    editingExpense,
    openAddExpenseModal,
    openEditExpenseModal,
    closeExpenseModal,
    toasts,
    addToast,
    dismissToast,
    handleAddExpense,
    handleAddMultipleExpenses,
    handleUpdateExpense,
    handleDeleteExpense,
    handleLogRecurringCopy,
    handleUpdateSettings,
    toggleTheme,
    handleSetMonthlyBudget,
    handleSetCategoryBudget,
    handleAddCategory,
    handleDeleteCategory,
    handleCreateGroup,
    handleAddGroupMember,
    handleAddGroupExpense,
    handleDeleteGroupExpense,
    handleDeleteGroup,
    handleImportBackup,
    handleClearAllData,
    handleLoadDemoData,
  };

  return <SpendWiseContext.Provider value={value}>{children}</SpendWiseContext.Provider>;
}

export function useSpendWise() {
  const ctx = useContext(SpendWiseContext);
  if (!ctx) {
    throw new Error('useSpendWise must be used within SpendWiseProvider');
  }
  return ctx;
}
