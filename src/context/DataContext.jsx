import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { useTheme } from './ThemeContext';
import { AppError, friendlyError, isAuthError, isSetupError } from '../lib/errors';
import { fetchAll } from '../lib/fetchAll';
import { nextDueDate, todayISO } from '../lib/calc';
import { categoryNameForKind } from '../lib/billKinds';
import { formatMoney } from '../lib/money';

const DataContext = createContext(null);
const byDateDesc = (a, b) => b.transaction_date.localeCompare(a.transaction_date) || String(b.created_at).localeCompare(String(a.created_at));
const unwrap = ({ data, error }) => { if (error) throw error; return data; };

export function DataProvider({ children }) {
  const { user, signOut } = useAuth();
  const toast = useToast();
  const { theme, setTheme } = useTheme();
  const uid = user?.id;

  const [status, setStatus] = useState('loading'); // loading | ready | error | setup
  const [loadError, setLoadError] = useState('');
  const [profile, setProfile] = useState(null);
  const [categories, setCategories] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [goals, setGoals] = useState([]);
  const [contributions, setContributions] = useState([]);
  const [bills, setBills] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [chat, setChat] = useState([]);
  const [today, setToday] = useState(todayISO);

  // Keep "today" correct if the tab stays open past midnight.
  useEffect(() => {
    const check = () => setToday((d) => { const n = todayISO(); return n === d ? d : n; });
    document.addEventListener('visibilitychange', check);
    const t = setInterval(check, 60000);
    return () => { document.removeEventListener('visibilitychange', check); clearInterval(t); };
  }, []);

  const load = useCallback(async () => {
    if (!uid) return;
    setStatus('loading'); setLoadError('');
    try {
      const { error: setupErr } = await supabase.rpc('ensure_user_setup');
      if (setupErr) throw setupErr;
      const [p, c, t, b, g, gc, bl, n, ch] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', uid).single(),
        supabase.from('categories').select('*').order('name'),
        fetchAll(() => supabase.from('transactions').select('*').order('transaction_date', { ascending: false }).order('created_at', { ascending: false }).order('id')),
        supabase.from('budgets').select('*').order('created_at'),
        supabase.from('savings_goals').select('*').order('created_at'),
        supabase.from('savings_contributions').select('*').order('contributed_on', { ascending: false }).order('created_at', { ascending: false }),
        supabase.from('bill_reminders').select('*').order('due_date'),
        supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(50),
        supabase.from('chat_history').select('*').order('created_at', { ascending: false }).limit(60),
      ]);
      setProfile(unwrap(p)); setCategories(unwrap(c)); setTransactions(t); setBudgets(unwrap(b)); setGoals(unwrap(g));
      setContributions(unwrap(gc)); setBills(unwrap(bl)); setNotifications(unwrap(n)); setChat(unwrap(ch).reverse());
      setStatus('ready');
    } catch (e) {
      if (isAuthError(e)) { toast.error(friendlyError(e)); signOut(); return; }
      setLoadError(friendlyError(e)); setStatus(isSetupError(e) ? 'setup' : 'error');
    }
  }, [uid, toast, signOut]);

  useEffect(() => {
    if (!uid) { setStatus('loading'); setProfile(null); setCategories([]); setTransactions([]); setBudgets([]); setGoals([]); setContributions([]); setBills([]); setNotifications([]); setChat([]); return; }
    load();
  }, [uid, load]);

  // Apply the saved theme from the profile once it loads (so it follows the user across devices).
  const themeApplied = useRef(false);
  useEffect(() => { if (profile && !themeApplied.current) { themeApplied.current = true; if (profile.theme && profile.theme !== theme) setTheme(profile.theme); } }, [profile, theme, setTheme]);
  useEffect(() => { if (!uid) themeApplied.current = false; }, [uid]);

  const guard = useCallback(async (fn) => {
    try { return await fn(); } catch (e) {
      if (isAuthError(e)) { toast.error(friendlyError(e)); signOut(); }
      throw new AppError(friendlyError(e), e?.code);
    }
  }, [toast, signOut]);

  const actions = useMemo(() => {
    const own = (row) => ({ ...row, user_id: uid });
    const one = (q) => guard(async () => unwrap(await q.select().single()));
    return {
      // ----- transactions
      addTransaction: async (t) => { const row = await one(supabase.from('transactions').insert(own(t))); setTransactions((l) => [row, ...l].sort(byDateDesc)); return row; },
      updateTransaction: async (id, patch) => { const row = await one(supabase.from('transactions').update(patch).eq('id', id)); setTransactions((l) => l.map((x) => (x.id === id ? row : x)).sort(byDateDesc)); return row; },
      deleteTransaction: async (id) => { await guard(async () => unwrap(await supabase.from('transactions').delete().eq('id', id))); setTransactions((l) => l.filter((x) => x.id !== id)); },
      importTransactions: async (rows) => {
        const added = [];
        for (let i = 0; i < rows.length; i += 200) {
          const chunk = rows.slice(i, i + 200).map(own);
          const data = await guard(async () => unwrap(await supabase.from('transactions').insert(chunk).select()));
          added.push(...data);
        }
        setTransactions((l) => [...added, ...l].sort(byDateDesc)); return added.length;
      },
      // ----- categories
      addCategory: async (name, color) => { const row = await one(supabase.from('categories').insert(own({ name: name.trim(), color: color || '#9567FF', icon: 'tag' }))); setCategories((l) => [...l, row].sort((a, b) => a.name.localeCompare(b.name))); return row; },
      deleteCategory: async (id) => {
        await guard(async () => unwrap(await supabase.from('categories').delete().eq('id', id)));
        setCategories((l) => l.filter((c) => c.id !== id)); setTransactions((l) => l.map((t) => (t.category_id === id ? { ...t, category_id: null } : t))); setBudgets((l) => l.filter((b) => b.category_id !== id));
      },
      // ----- budgets
      addBudget: async (b) => { const row = await one(supabase.from('budgets').insert(own(b))); setBudgets((l) => [...l, row]); return row; },
      updateBudget: async (id, patch) => { const row = await one(supabase.from('budgets').update(patch).eq('id', id)); setBudgets((l) => l.map((x) => (x.id === id ? row : x))); return row; },
      deleteBudget: async (id) => { await guard(async () => unwrap(await supabase.from('budgets').delete().eq('id', id))); setBudgets((l) => l.filter((x) => x.id !== id)); },
      // ----- goals
      addGoal: async ({ initial, ...g }) => {
        const row = await one(supabase.from('savings_goals').insert(own(g)));
        let goal = row;
        if (initial > 0) {
          const c = await one(supabase.from('savings_contributions').insert(own({ goal_id: row.id, amount: initial, note: 'Starting amount', contributed_on: today })));
          setContributions((l) => [c, ...l]);
          goal = await guard(async () => unwrap(await supabase.from('savings_goals').select('*').eq('id', row.id).single()));
        }
        setGoals((l) => [...l, goal]); return goal;
      },
      updateGoal: async (id, patch) => { const row = await one(supabase.from('savings_goals').update(patch).eq('id', id)); setGoals((l) => l.map((x) => (x.id === id ? row : x))); return row; },
      deleteGoal: async (id) => { await guard(async () => unwrap(await supabase.from('savings_goals').delete().eq('id', id))); setGoals((l) => l.filter((x) => x.id !== id)); setContributions((l) => l.filter((c) => c.goal_id !== id)); },
      addContribution: async (goalId, amount, note, date) => {
        const c = await one(supabase.from('savings_contributions').insert(own({ goal_id: goalId, amount, note: note || null, contributed_on: date || today })));
        const goal = await guard(async () => unwrap(await supabase.from('savings_goals').select('*').eq('id', goalId).single()));
        setContributions((l) => [c, ...l]); setGoals((l) => l.map((x) => (x.id === goalId ? goal : x))); return goal;
      },
      deleteContribution: async (c) => {
        await guard(async () => unwrap(await supabase.from('savings_contributions').delete().eq('id', c.id)));
        const goal = await guard(async () => unwrap(await supabase.from('savings_goals').select('*').eq('id', c.goal_id).single()));
        setContributions((l) => l.filter((x) => x.id !== c.id)); setGoals((l) => l.map((x) => (x.id === goal.id ? goal : x)));
      },
      // ----- bills
      addBill: async (b) => { const row = await one(supabase.from('bill_reminders').insert(own(b))); setBills((l) => [...l, row].sort((a, c) => a.due_date.localeCompare(c.due_date))); return row; },
      updateBill: async (id, patch) => { const row = await one(supabase.from('bill_reminders').update(patch).eq('id', id)); setBills((l) => l.map((x) => (x.id === id ? row : x)).sort((a, c) => a.due_date.localeCompare(c.due_date))); return row; },
      deleteBill: async (id) => { await guard(async () => unwrap(await supabase.from('bill_reminders').delete().eq('id', id))); setBills((l) => l.filter((x) => x.id !== id)); },
      markBillPaid: async (bill, { recordExpense, categoryId, paymentMethod }) => {
        const recurring = bill.frequency !== 'once';
        const patch = recurring ? { due_date: nextDueDate(bill.due_date, bill.frequency, today), last_paid_on: today, status: 'pending' } : { status: 'paid', last_paid_on: today };
        const row = await one(supabase.from('bill_reminders').update(patch).eq('id', bill.id));
        setBills((l) => l.map((x) => (x.id === bill.id ? row : x)).sort((a, c) => a.due_date.localeCompare(c.due_date)));
        if (recordExpense) {
          const tx = await one(supabase.from('transactions').insert(own({ type: 'expense', amount: bill.amount, description: bill.title, transaction_date: today, category_id: categoryId || null, payment_method: paymentMethod || 'UPI', notes: 'Recorded from Bills & Reminders' })));
          setTransactions((l) => [tx, ...l].sort(byDateDesc));
        }
        return row;
      },
      autoLogDueBills: async (list, cats, todayStr) => {
        let made = 0;
        for (const b of list) {
          let due = b.due_date; let guard = 0; let paidOn = null;
          const catId = cats.find((c) => c.name === categoryNameForKind(b.kind))?.id || null;
          while (due <= todayStr && guard++ < 24) {
            const { data, error } = await supabase.from('transactions').insert(own({ type: 'expense', amount: b.amount, description: b.title, category_id: catId, transaction_date: due, payment_method: 'UPI', notes: 'Added automatically from Bills', source_key: `bill:${b.id}:${due}` })).select().single();
            if (error && error.code !== '23505') throw error; // 23505 = already added (e.g. on another device)
            if (data) { made += 1; setTransactions((l) => [data, ...l].sort(byDateDesc)); }
            paidOn = due; if (b.frequency === 'once') break; due = nextDueDate(due, b.frequency, due);
          }
          if (paidOn) {
            const patch = b.frequency === 'once' ? { status: 'paid', last_paid_on: paidOn } : { due_date: due, last_paid_on: paidOn };
            const row = await one(supabase.from('bill_reminders').update(patch).eq('id', b.id));
            setBills((l) => l.map((x) => (x.id === b.id ? row : x)).sort((a, c) => a.due_date.localeCompare(c.due_date)));
          }
        }
        return made;
      },
      // ----- profile & notifications & chat
      updateProfile: async (patch) => { const row = await one(supabase.from('profiles').update(patch).eq('id', uid)); setProfile(row); return row; },
      markNotificationRead: async (id) => { setNotifications((l) => l.map((n) => (n.id === id ? { ...n, read: true } : n))); await guard(async () => unwrap(await supabase.from('notifications').update({ read: true }).eq('id', id))); },
      markAllNotificationsRead: async () => { setNotifications((l) => l.map((n) => ({ ...n, read: true }))); await guard(async () => unwrap(await supabase.from('notifications').update({ read: true }).eq('read', false).eq('user_id', uid))); },
      addChat: async (role, content, meta) => { const row = await one(supabase.from('chat_history').insert(own({ role, content: content.slice(0, 8000), meta: meta || null }))); return row; },
      clearChat: async () => { await guard(async () => unwrap(await supabase.from('chat_history').delete().eq('user_id', uid))); setChat([]); },
      deleteAllData: async () => {
        for (const t of ['chat_history', 'notifications', 'savings_contributions', 'savings_goals', 'budgets', 'bill_reminders', 'transactions']) {
          await guard(async () => unwrap(await supabase.from(t).delete().eq('user_id', uid)));
        }
        setChat([]); setNotifications([]); setContributions([]); setGoals([]); setBudgets([]); setBills([]); setTransactions([]);
      },
    };
  }, [uid, guard, today]);

  // Bills set to "add automatically" turn into expenses once their due date arrives.
  const autoRan = useRef('');
  useEffect(() => {
    if (status !== 'ready' || !uid) return;
    const due = bills.filter((b) => b.auto_log && b.status === 'pending' && b.due_date <= today);
    const key = `${uid}:${today}:${due.map((b) => b.id + b.due_date).join(',')}`;
    if (!due.length || autoRan.current === key) return;
    autoRan.current = key;
    actions.autoLogDueBills(due, categories, today).then((n) => { if (n) toast.success(`Added ${n} recurring expense${n > 1 ? 's' : ''} automatically`); }).catch((e) => toast.error(friendlyError(e)));
  }, [status, uid, bills, today, categories, actions, toast]);

  const fmt = useCallback((n, opts) => formatMoney(n, profile?.currency || 'INR', opts), [profile?.currency]);
  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const value = useMemo(() => ({
    status, loadError, reload: load, today, fmt, currency: profile?.currency || 'INR',
    profile, categories, categoryById, transactions, budgets, goals, contributions, bills, notifications, chat, setChat, actions,
  }), [status, loadError, load, today, fmt, profile, categories, categoryById, transactions, budgets, goals, contributions, bills, notifications, chat, actions]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export const useData = () => useContext(DataContext);
