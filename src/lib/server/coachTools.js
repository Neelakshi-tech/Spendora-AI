/**
 * Tools the AI model may call to look things up in the signed-in user's own data.
 * Every number comes from deterministic code (calc.js) — the model never does the maths itself.
 * Input data is already limited to the user's rows by database Row Level Security.
 */
import { addDays, availableBalance, billBuckets, budgetStatus, byCategory, compareMonths, dailyLimit, daysBetween, detectRecurring, detectUnusual, goalPlan, avgMonthlySurplus, monthEnd, monthStart, prevMonthStart, round2, spendingSeries, totals } from '../calc.js';

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const str = { type: 'STRING' };
const date = (d) => ({ type: 'STRING', description: d });
const clean = (s) => String(s || '').replace(/[\r\n\t]+/g, ' ').slice(0, 60); // user text is DATA, keep it short and single-line

export const TOOL_DECLARATIONS = [
  { name: 'get_overview', description: "Snapshot of the user's money: this month and last month totals, top categories, available balance, daily spending limit, counts. Call this first for general questions.", parameters: { type: 'OBJECT', properties: {} } },
  { name: 'get_spending', description: 'Totals for a date range, optionally broken down. Use for "how much did I spend…", "biggest category", daily/weekly/monthly trends. Defaults to this month so far.', parameters: { type: 'OBJECT', properties: { from: date('Start date YYYY-MM-DD'), to: date('End date YYYY-MM-DD'), group_by: { type: 'STRING', enum: ['category', 'day', 'week', 'month', 'payment_method'], description: 'How to break the expenses down' }, category: { ...str, description: 'Only this category name' } } } },
  { name: 'search_transactions', description: 'List individual transactions matching filters (e.g. everything from Swiggy, or the 5 largest expenses).', parameters: { type: 'OBJECT', properties: { from: date('YYYY-MM-DD'), to: date('YYYY-MM-DD'), type: { type: 'STRING', enum: ['expense', 'income'] }, category: str, text: { ...str, description: 'Words in the description' }, min_amount: { type: 'NUMBER' }, max_amount: { type: 'NUMBER' }, sort: { type: 'STRING', enum: ['date_desc', 'amount_desc'] }, limit: { type: 'INTEGER', description: 'Max 25' } } } },
  { name: 'compare_periods', description: 'Compare two date ranges (expenses, income, and per-category changes). For "this month vs last month" use the ranges from get_overview.', parameters: { type: 'OBJECT', properties: { a_from: date('Period A start'), a_to: date('Period A end'), b_from: date('Period B start'), b_to: date('Period B end') }, required: ['a_from', 'a_to', 'b_from', 'b_to'] } },
  { name: 'get_budgets', description: "The user's budgets with spent, remaining and percent used for the current period.", parameters: { type: 'OBJECT', properties: {} } },
  { name: 'get_goals', description: "The user's savings goals with progress and the monthly amount needed.", parameters: { type: 'OBJECT', properties: {} } },
  { name: 'get_bills', description: 'Overdue and upcoming bills / reminders.', parameters: { type: 'OBJECT', properties: {} } },
  { name: 'check_affordability', description: 'Impact of a planned purchase on balance, monthly budget and daily limit.', parameters: { type: 'OBJECT', properties: { amount: { type: 'NUMBER', description: 'Price in the user\'s currency' } }, required: ['amount'] } },
  { name: 'get_patterns', description: 'Repeating expenses (subscriptions, regular payments), unusually large recent expenses, and the average monthly surplus.', parameters: { type: 'OBJECT', properties: {} } },
];

const dateOr = (v, fallback) => (typeof v === 'string' && ISO.test(v) && !Number.isNaN(Date.parse(v)) ? v : fallback);
const findCat = (cats, name) => { const n = String(name || '').trim().toLowerCase(); return n ? cats.find((c) => c.name.toLowerCase() === n) || cats.find((c) => c.name.toLowerCase().includes(n)) : null; };
const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : null);

export function runTool(name, args = {}, ctx) {
  const { profile, categories, tx, budgets, goals, bills, today } = ctx;
  const cur = profile?.currency || 'INR';
  const catName = (id) => categories.find((c) => c.id === id)?.name || 'Uncategorized';

  switch (name) {
    case 'get_overview': {
      const from = monthStart(today); const lastFrom = prevMonthStart(today); const lastTo = addDays(from, -1);
      const t = totals(tx, from, today); const l = totals(tx, lastFrom, lastTo); const bal = availableBalance(tx, goals);
      const dl = dailyLimit({ budgets, profile, tx, today });
      return { currency: cur, today, thisMonth: { from, to: today, ...t, topCategories: byCategory(tx, from, today, categories).slice(0, 5).map((c) => ({ category: c.name, amount: c.amount, sharePercent: Math.round(c.share * 100) })) },
        lastMonth: { from: lastFrom, to: lastTo, ...l }, balance: { available: bal.balance, setAsideInGoals: bal.saved }, dailyLimit: dl ? { monthlyBudget: dl.budget, spentThisMonth: dl.spentMonth, remainingThisMonth: dl.remaining, daysLeftIncludingToday: dl.daysLeft, safeToSpendPerDay: dl.perDay, spentToday: dl.spentToday, leftToday: dl.leftToday } : 'No monthly budget set',
        counts: { transactions: tx.length, budgets: budgets.length, goals: goals.length, pendingBills: bills.filter((b) => b.status === 'pending').length }, firstTransactionDate: tx.length ? tx[tx.length - 1].transaction_date : null };
    }
    case 'get_spending': {
      const from = dateOr(args.from, monthStart(today)); const to = dateOr(args.to, today);
      if (from > to) return { error: 'from must not be after to' };
      if (daysBetween(from, to) > 800) return { error: 'Range too long (max about 2 years)' };
      const cat = args.category ? findCat(categories, args.category) : null;
      if (args.category && !cat) return { error: `Unknown category "${clean(args.category)}"`, availableCategories: categories.map((c) => c.name) };
      const rows = cat ? tx.filter((t) => t.category_id === cat.id) : tx;
      const t = totals(rows, from, to); const days = daysBetween(from, to) + 1;
      const out = { from, to, days, category: cat?.name || 'all', income: t.income, expenses: t.expense, net: t.net, averageExpensePerDay: round2(t.expense / days), transactionCount: rows.filter((x) => x.transaction_date >= from && x.transaction_date <= to).length };
      const g = args.group_by;
      if (g === 'category') out.byCategory = byCategory(rows, from, to, categories).map((c) => ({ category: c.name, amount: c.amount, sharePercent: Math.round(c.share * 100), transactions: c.count }));
      else if (['day', 'week', 'month'].includes(g)) out[`by${g[0].toUpperCase()}${g.slice(1)}`] = spendingSeries(rows, from, to, g).filter((r) => r.expense > 0 || r.income > 0).slice(-62).map((r) => ({ periodStart: r.key, expenses: r.expense, income: r.income }));
      else if (g === 'payment_method') { const m = new Map(); for (const x of rows) if (x.type === 'expense' && x.transaction_date >= from && x.transaction_date <= to) m.set(x.payment_method, round2((m.get(x.payment_method) || 0) + Number(x.amount))); out.byPaymentMethod = [...m].map(([method, amount]) => ({ method, amount })).sort((a, b) => b.amount - a.amount); }
      return out;
    }
    case 'search_transactions': {
      const from = dateOr(args.from, '0000-01-01'); const to = dateOr(args.to, today);
      const cat = args.category ? findCat(categories, args.category) : null;
      if (args.category && !cat) return { error: `Unknown category "${clean(args.category)}"`, availableCategories: categories.map((c) => c.name) };
      const text = String(args.text || '').trim().toLowerCase();
      let list = tx.filter((t) => t.transaction_date >= from && t.transaction_date <= to && (!args.type || t.type === args.type) && (!cat || t.category_id === cat.id)
        && (!text || t.description.toLowerCase().includes(text) || (t.notes || '').toLowerCase().includes(text)) && (args.min_amount == null || Number(t.amount) >= Number(args.min_amount)) && (args.max_amount == null || Number(t.amount) <= Number(args.max_amount)));
      const total = round2(list.reduce((s, t) => s + Number(t.amount), 0));
      if (args.sort === 'amount_desc') list = [...list].sort((a, b) => Number(b.amount) - Number(a.amount));
      const limit = Math.min(25, Math.max(1, Number(args.limit) || 10));
      return { matchCount: list.length, totalAmountOfAllMatches: total, shown: Math.min(limit, list.length), transactions: list.slice(0, limit).map((t) => ({ date: t.transaction_date, type: t.type, amount: Number(t.amount), description: clean(t.description), category: catName(t.category_id), paidWith: t.payment_method })) };
    }
    case 'compare_periods': {
      const aF = dateOr(args.a_from); const aT = dateOr(args.a_to); const bF = dateOr(args.b_from); const bT = dateOr(args.b_to);
      if (!aF || !aT || !bF || !bT || aF > aT || bF > bT) return { error: 'Provide four valid dates (YYYY-MM-DD) with start before end' };
      const a = totals(tx, aF, aT); const b = totals(tx, bF, bT);
      const ca = byCategory(tx, aF, aT, categories); const cb = byCategory(tx, bF, bT, categories);
      const names = new Set([...ca, ...cb].map((c) => c.name));
      const changes = [...names].map((n) => { const x = ca.find((c) => c.name === n)?.amount || 0; const y = cb.find((c) => c.name === n)?.amount || 0; return { category: n, periodA: x, periodB: y, difference: round2(x - y), changePercent: y ? pct(x - y, y) : null }; }).sort((p, q) => Math.abs(q.difference) - Math.abs(p.difference)).slice(0, 8);
      return { periodA: { from: aF, to: aT, ...a }, periodB: { from: bF, to: bT, ...b }, expenseDifference: round2(a.expense - b.expense), expenseChangePercent: b.expense ? pct(a.expense - b.expense, b.expense) : null, incomeDifference: round2(a.income - b.income), categoryChanges: changes };
    }
    case 'get_budgets': return { budgets: budgets.map((b) => { const s = budgetStatus(b, tx, today); return { name: b.name, appliesTo: b.category_id ? catName(b.category_id) : 'All spending', period: b.period, window: `${s.from} to ${s.to}`, limit: s.amount, spent: s.spent, remaining: s.remaining, percentUsed: Math.round(s.pct), state: s.state, daysLeft: s.daysLeft, currentlyActive: s.active }; }) };
    case 'get_goals': return { goals: goals.map((g) => { const p = goalPlan(g, today); return { title: g.title, target: p.target, saved: p.current, remaining: p.remaining, percentDone: Math.round(p.pct), targetDate: g.target_date || null, monthsLeft: p.monthsLeft, neededPerMonth: p.perMonth, reached: p.done }; }) };
    case 'get_bills': { const b = billBuckets(bills, today); const map = (x) => ({ title: clean(x.title), amount: Number(x.amount), due: x.due_date, daysFromToday: daysBetween(today, x.due_date), repeats: x.frequency, autoAdded: Boolean(x.auto_log) }); return { overdue: b.overdue.map(map), upcoming: b.upcoming.slice(0, 10).map(map), overdueTotal: round2(b.overdue.reduce((s, x) => s + Number(x.amount), 0)), upcomingNext30DaysTotal: round2(b.upcoming.filter((x) => daysBetween(today, x.due_date) <= 30).reduce((s, x) => s + Number(x.amount), 0)) }; }
    case 'check_affordability': {
      const amt = Number(args.amount); if (!(amt > 0) || amt > 1e9) return { error: 'amount must be a positive number' };
      const bal = availableBalance(tx, goals); const dl = dailyLimit({ budgets, profile, tx, today }); const h = avgMonthlySurplus(tx, today);
      return { purchaseAmount: amt, balanceNow: bal.balance, balanceAfter: round2(bal.balance - amt), enoughBalance: bal.balance >= amt,
        budget: dl ? { remainingThisMonthNow: dl.remaining, remainingThisMonthAfter: round2(dl.remaining - amt), safePerDayAfter: dl.remaining - amt > 0 ? round2((dl.remaining - amt) / dl.daysLeft) : 0, daysLeftIncludingToday: dl.daysLeft, wouldExceedBudget: dl.remaining - amt < 0 } : 'No monthly budget set',
        averageMonthlySurplus: h ? h.surplus : 'Not enough history', monthsToSaveAtThatSurplus: h && h.surplus > 0 ? Math.ceil(amt / h.surplus) : null };
    }
    case 'get_patterns': return { recurringExpenses: detectRecurring(tx).slice(0, 8).map((r) => ({ name: clean(r.name), typicalAmount: r.amount, repeats: r.cadence, timesSeen: r.count, lastSeen: r.lastDate })), unusualRecentExpenses: detectUnusual(tx, today, categories), monthlyHistory: avgMonthlySurplus(tx, today) || 'Not enough history yet' };
    default: return { error: `Unknown tool ${clean(name)}` };
  }
}

/** Plain-English label for the "what I looked at" list shown to the user. */
export function describeTool(name, a = {}) {
  const range = a.from || a.to ? ` (${a.from || 'start'} → ${a.to || 'today'})` : '';
  return ({ get_overview: 'Your month at a glance', get_spending: `Spending totals${range}${a.group_by ? ` by ${a.group_by.replace('_', ' ')}` : ''}${a.category ? ` · ${a.category}` : ''}`, search_transactions: `Transactions${a.text ? ` matching “${clean(a.text)}”` : ''}${a.category ? ` · ${a.category}` : ''}${range}`, compare_periods: 'Comparison of two periods', get_budgets: 'Your budgets', get_goals: 'Your savings goals', get_bills: 'Your bills', check_affordability: 'Purchase impact check', get_patterns: 'Repeating & unusual spending' })[name] || name;
}

/** Every number in a tool result (used to check the model's answer). */
export function collectNumbers(value, out = []) {
  if (typeof value === 'number' && Number.isFinite(value)) out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => collectNumbers(v, out));
  else if (value && typeof value === 'object') Object.values(value).forEach((v) => collectNumbers(v, out));
  return out;
}
