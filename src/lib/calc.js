/**
 * Deterministic financial calculations. Pure functions only (no network, no randomness),
 * shared by the browser UI and the AI server so every number comes from the same code.
 * Dates are plain 'YYYY-MM-DD' strings in the user's local calendar.
 */
const pad = (n) => String(n).padStart(2, '0');
export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseISO = (s) => {
  const [y, m, d] = String(s).slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const todayISO = () => toISO(new Date());
export const addDays = (s, n) => { const d = parseISO(s); d.setDate(d.getDate() + n); return toISO(d); };
export const monthStart = (s) => `${String(s).slice(0, 7)}-01`;
export const monthEnd = (s) => { const d = parseISO(s); return toISO(new Date(d.getFullYear(), d.getMonth() + 1, 0)); };
export const addMonthsISO = (s, n) => {
  const d = parseISO(s); const day = d.getDate();
  const t = new Date(d.getFullYear(), d.getMonth() + n, 1);
  t.setDate(Math.min(day, new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate()));
  return toISO(t);
};
export const prevMonthStart = (s) => monthStart(addMonthsISO(monthStart(s), -1));
export const weekStart = (s) => { const d = parseISO(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return toISO(d); }; // Monday
export const weekEnd = (s) => addDays(weekStart(s), 6);
export const daysBetween = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 86400000);
export const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const inRange = (t, from, to) => t.transaction_date >= from && t.transaction_date <= to;

export function totals(tx, from, to) {
  let income = 0; let expense = 0;
  for (const t of tx) {
    if (!inRange(t, from, to)) continue;
    if (t.type === 'income') income += Number(t.amount); else expense += Number(t.amount);
  }
  return { income: round2(income), expense: round2(expense), net: round2(income - expense) };
}

export function byCategory(tx, from, to, categories = []) {
  const map = new Map();
  let total = 0;
  for (const t of tx) {
    if (t.type !== 'expense' || !inRange(t, from, to)) continue;
    const key = t.category_id || 'none';
    const cat = categories.find((c) => c.id === t.category_id);
    const row = map.get(key) || { id: key, name: cat?.name || 'Uncategorized', color: cat?.color || '#94A3B8', amount: 0, count: 0 };
    row.amount += Number(t.amount); row.count += 1; total += Number(t.amount);
    map.set(key, row);
  }
  return [...map.values()]
    .map((r) => ({ ...r, amount: round2(r.amount), share: total ? r.amount / total : 0 }))
    .sort((a, b) => b.amount - a.amount);
}

/** Money you can actually use: all income − all expenses − money set aside in goals. */
export function availableBalance(tx, goals) {
  const all = totals(tx, '0000-01-01', '9999-12-31');
  const saved = goals.reduce((s, g) => s + Number(g.current_amount || 0), 0);
  return { balance: round2(all.net - saved), saved: round2(saved), income: all.income, expense: all.expense };
}

export function budgetWindow(b, today) {
  if (b.period === 'weekly') return { from: weekStart(today), to: weekEnd(today) };
  if (b.period === 'custom') return { from: b.start_date, to: b.end_date };
  return { from: monthStart(today), to: monthEnd(today) };
}

export function budgetStatus(b, tx, today) {
  const { from, to } = budgetWindow(b, today);
  let spent = 0;
  for (const t of tx) {
    if (t.type !== 'expense' || !inRange(t, from, to)) continue;
    if (b.category_id && t.category_id !== b.category_id) continue;
    spent += Number(t.amount);
  }
  spent = round2(spent);
  const amount = Number(b.amount);
  const pct = amount ? (spent / amount) * 100 : 0;
  const state = spent > amount ? 'over' : pct >= (b.alert_threshold || 80) ? 'warn' : 'ok';
  const active = today >= from && today <= to;
  return { from, to, spent, amount, remaining: round2(amount - spent), pct, state, active, daysLeft: active ? daysBetween(today, to) + 1 : 0 };
}

/** The budget that drives "remaining budget" and the daily limit: overall monthly budget, else the profile's monthly budget. */
export function monthlyBudgetAmount(budgets, profile) {
  const overall = budgets.find((b) => b.period === 'monthly' && !b.category_id);
  if (overall) return { amount: Number(overall.amount), source: 'budget', name: overall.name };
  if (profile?.monthly_budget > 0) return { amount: Number(profile.monthly_budget), source: 'profile', name: 'Monthly budget' };
  return null;
}

export function dailyLimit({ budgets, profile, tx, today }) {
  const mb = monthlyBudgetAmount(budgets, profile);
  if (!mb) return null;
  const from = monthStart(today); const to = monthEnd(today);
  const spentMonth = totals(tx, from, to).expense;
  const spentToday = totals(tx, today, today).expense;
  const daysLeft = daysBetween(today, to) + 1;
  const remaining = round2(mb.amount - spentMonth);
  const availableAtDayStart = mb.amount - (spentMonth - spentToday);
  const perDay = availableAtDayStart > 0 ? round2(availableAtDayStart / daysLeft) : 0;
  return {
    budget: mb.amount, source: mb.source, spentMonth, spentToday, remaining, daysLeft, perDay,
    leftToday: round2(Math.max(0, perDay - spentToday)), over: remaining < 0, usedPct: mb.amount ? (spentMonth / mb.amount) * 100 : 0,
  };
}

export function spendingSeries(tx, from, to, bucket = 'day') {
  const rows = new Map();
  let d = from;
  while (d <= to) {
    const key = bucket === 'month' ? monthStart(d) : bucket === 'week' ? weekStart(d) : d;
    if (!rows.has(key)) rows.set(key, { key, expense: 0, income: 0 });
    d = addDays(d, 1);
  }
  for (const t of tx) {
    if (!inRange(t, from, to)) continue;
    const key = bucket === 'month' ? monthStart(t.transaction_date) : bucket === 'week' ? weekStart(t.transaction_date) : t.transaction_date;
    const r = rows.get(key); if (!r) continue;
    if (t.type === 'income') r.income += Number(t.amount); else r.expense += Number(t.amount);
  }
  return [...rows.values()].map((r) => ({ ...r, expense: round2(r.expense), income: round2(r.income) }));
}

/** Current month so far vs the same number of days last month, plus last month in full. */
export function compareMonths(tx, today, categories = []) {
  const curFrom = monthStart(today);
  const prevFrom = prevMonthStart(today);
  const prevFullTo = addDays(curFrom, -1);
  const dayNo = parseISO(today).getDate();
  const prevSameTo = addDays(prevFrom, Math.min(dayNo, daysBetween(prevFrom, prevFullTo) + 1) - 1);
  const cur = totals(tx, curFrom, today);
  const prevSame = totals(tx, prevFrom, prevSameTo);
  const prevFull = totals(tx, prevFrom, prevFullTo);
  const catCur = byCategory(tx, curFrom, today, categories);
  const catPrev = byCategory(tx, prevFrom, prevSameTo, categories);
  const changes = catCur.map((c) => {
    const p = catPrev.find((x) => x.id === c.id)?.amount || 0;
    return { id: c.id, name: c.name, current: c.amount, previous: p, diff: round2(c.amount - p), pct: p ? ((c.amount - p) / p) * 100 : null };
  });
  for (const p of catPrev) if (!catCur.find((c) => c.id === p.id)) changes.push({ id: p.id, name: p.name, current: 0, previous: p.amount, diff: -p.amount, pct: -100 });
  return {
    current: cur, previousSamePeriod: prevSame, previousFull: prevFull,
    expenseDiff: round2(cur.expense - prevSame.expense),
    expensePct: prevSame.expense ? ((cur.expense - prevSame.expense) / prevSame.expense) * 100 : null,
    hasPrevious: prevFull.expense > 0 || prevFull.income > 0, changes,
  };
}

const normName = (s) => String(s || '').toLowerCase().replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
const median = (a) => { const s = [...a].sort((x, y) => x - y); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/** Expenses that repeat with a steady gap (≈weekly or ≈monthly) and a similar amount. */
export function detectRecurring(tx) {
  const groups = new Map();
  for (const t of tx) {
    if (t.type !== 'expense') continue;
    const k = normName(t.description); if (k.length < 3) continue;
    (groups.get(k) || groups.set(k, []).get(k)).push(t);
  }
  const out = [];
  for (const [name, list] of groups) {
    if (list.length < 3) continue;
    const sorted = [...list].sort((a, b) => a.transaction_date.localeCompare(b.transaction_date));
    const amounts = sorted.map((t) => Number(t.amount)); const med = median(amounts);
    if (!amounts.every((a) => Math.abs(a - med) <= med * 0.15)) continue;
    const gaps = []; for (let i = 1; i < sorted.length; i++) gaps.push(daysBetween(sorted[i - 1].transaction_date, sorted[i].transaction_date));
    const gap = median(gaps);
    const cadence = gap >= 26 && gap <= 35 ? 'monthly' : gap >= 6 && gap <= 8 ? 'weekly' : null;
    if (!cadence || !gaps.every((g) => Math.abs(g - gap) <= Math.max(3, gap * 0.2))) continue;
    out.push({ name: sorted.at(-1).description, amount: round2(med), cadence, count: sorted.length, lastDate: sorted.at(-1).transaction_date });
  }
  return out.sort((a, b) => b.amount - a.amount);
}

/** Recent expenses that are much larger than what is normal for their category. */
export function detectUnusual(tx, today, categories = []) {
  const since = addDays(today, -30); const hist = addDays(today, -150); const out = [];
  for (const t of tx) {
    if (t.type !== 'expense' || t.transaction_date < since || t.transaction_date > today || !t.category_id) continue;
    const past = tx.filter((x) => x.type === 'expense' && x.category_id === t.category_id && x.id !== t.id
      && x.transaction_date >= hist && x.transaction_date < t.transaction_date).map((x) => Number(x.amount));
    if (past.length < 5) continue;
    const mean = past.reduce((s, v) => s + v, 0) / past.length;
    const sd = Math.sqrt(past.reduce((s, v) => s + (v - mean) ** 2, 0) / past.length);
    const med = median(past); const a = Number(t.amount);
    if (a > mean + 2 * sd && a > med * 1.8) out.push({ id: t.id, description: t.description, amount: a, date: t.transaction_date, category: categories.find((c) => c.id === t.category_id)?.name || 'Other', typical: round2(med) });
  }
  return out.sort((a, b) => b.amount - a.amount).slice(0, 5);
}

/** Average monthly (income − expenses) over up to 3 completed months that have any data. */
export function avgMonthlySurplus(tx, today) {
  const vals = []; let m = prevMonthStart(today);
  for (let i = 0; i < 3; i++) {
    const t = totals(tx, m, monthEnd(m));
    if (t.income > 0 || t.expense > 0) vals.push(t);
    m = prevMonthStart(m);
  }
  if (!vals.length) return null;
  return { months: vals.length, surplus: round2(vals.reduce((s, v) => s + v.net, 0) / vals.length), avgExpense: round2(vals.reduce((s, v) => s + v.expense, 0) / vals.length), avgIncome: round2(vals.reduce((s, v) => s + v.income, 0) / vals.length) };
}

export function goalPlan(goal, today) {
  const target = Number(goal.target_amount); const cur = Number(goal.current_amount);
  const remaining = round2(Math.max(0, target - cur));
  const pct = target ? Math.min(100, (cur / target) * 100) : 0;
  const done = cur >= target;
  let monthsLeft = null; let perMonth = null; let overdue = false;
  if (!done && goal.target_date) {
    const days = daysBetween(today, goal.target_date);
    overdue = days < 0;
    monthsLeft = Math.max(1, Math.round(days / 30.44));
    perMonth = overdue ? remaining : round2(remaining / monthsLeft);
  }
  return { target, current: cur, remaining, pct, done, monthsLeft, perMonth, overdue };
}

export function nextDueDate(due, frequency, today) {
  if (frequency === 'once') return due;
  const step = { weekly: (d) => addDays(d, 7), monthly: (d) => addMonthsISO(d, 1), quarterly: (d) => addMonthsISO(d, 3), yearly: (d) => addMonthsISO(d, 12) }[frequency];
  let next = step(due); let guard = 0;
  while (next < today && guard++ < 500) next = step(next);
  return next;
}

export function billBuckets(bills, today) {
  const pending = bills.filter((b) => b.status === 'pending');
  const overdue = pending.filter((b) => b.due_date < today).sort((a, b) => a.due_date.localeCompare(b.due_date));
  const upcoming = pending.filter((b) => b.due_date >= today).sort((a, b) => a.due_date.localeCompare(b.due_date));
  const paid = bills.filter((b) => b.status === 'paid').sort((a, b) => (b.last_paid_on || '').localeCompare(a.last_paid_on || ''));
  return { overdue, upcoming, paid, dueSoon: upcoming.filter((b) => daysBetween(today, b.due_date) <= 3) };
}

/** Plain-language insights, each backed by numbers from the user's records. */
export function buildInsights({ tx, budgets, bills, goals, categories, today, fmt }) {
  const out = [];
  if (!tx.length) return out;
  const cmp = compareMonths(tx, today, categories);

  for (const b of budgets) {
    const s = budgetStatus(b, tx, today);
    if (!s.active) continue;
    if (s.state === 'over') out.push({ id: `bo-${b.id}`, tone: 'warn', title: `${b.name} is over by ${fmt(-s.remaining)}`, body: `You have spent ${fmt(s.spent)} of ${fmt(s.amount)} in this period.`, ask: `Help me get back on track with my ${b.name} budget.` });
    else if (s.state === 'warn') out.push({ id: `bw-${b.id}`, tone: 'warn', title: `${b.name} is ${Math.round(s.pct)}% used`, body: `${fmt(s.remaining)} left with ${s.daysLeft} day${s.daysLeft === 1 ? '' : 's'} to go.`, ask: `How should I pace my ${b.name} budget for the rest of the period?` });
  }

  const { overdue, dueSoon } = billBuckets(bills, today);
  if (overdue.length) out.push({ id: 'bills-overdue', tone: 'warn', title: `${overdue.length} bill${overdue.length > 1 ? 's are' : ' is'} past due`, body: `${overdue.slice(0, 3).map((b) => b.title).join(', ')} — ${fmt(overdue.reduce((s, b) => s + Number(b.amount), 0))} in total.`, ask: 'Review my upcoming bills.' });
  else if (dueSoon.length) out.push({ id: 'bills-soon', tone: 'info', title: `${dueSoon.length} payment${dueSoon.length > 1 ? 's' : ''} due within 3 days`, body: `${dueSoon.slice(0, 3).map((b) => `${b.title} (${fmt(b.amount)})`).join(', ')}.`, ask: 'Review my upcoming bills.' });

  if (cmp.hasPrevious) {
    const big = cmp.changes.filter((c) => c.previous > 0 && c.pct !== null && c.pct >= 25 && c.diff >= Math.max(100, cmp.previousSamePeriod.expense * 0.05)).sort((a, b) => b.diff - a.diff)[0];
    if (big) out.push({ id: `cat-up-${big.id}`, tone: 'info', title: `${big.name} spending is up ${Math.round(big.pct)}%`, body: `${fmt(big.current)} so far this month vs ${fmt(big.previous)} in the same days last month.`, ask: `Explain my ${big.name} spending pattern.` });
    if (cmp.expensePct !== null && Math.abs(cmp.expensePct) >= 20 && Math.abs(cmp.expenseDiff) >= 100) {
      const up = cmp.expenseDiff > 0;
      out.push({ id: 'mom', tone: up ? 'info' : 'good', title: up ? `Spending is ${Math.round(cmp.expensePct)}% higher than this point last month` : `Spending is ${Math.round(-cmp.expensePct)}% lower than this point last month`, body: `${fmt(cmp.current.expense)} so far vs ${fmt(cmp.previousSamePeriod.expense)}.`, ask: 'Compare my current month with the previous month.' });
    }
  }

  for (const r of detectRecurring(tx).slice(0, 2)) out.push({ id: `rec-${r.name}`, tone: 'info', title: `${r.name} looks like a ${r.cadence} expense`, body: `About ${fmt(r.amount)} each time, seen ${r.count} times. Adding it to Bills & Reminders can help you plan ahead.`, ask: 'Help me understand my recurring expenses.' });

  for (const u of detectUnusual(tx, today, categories).slice(0, 1)) out.push({ id: `un-${u.id}`, tone: 'info', title: `${u.description} (${fmt(u.amount)}) was bigger than usual`, body: `Typical ${u.category} spending is around ${fmt(u.typical)}. It may well be planned — just flagging it.`, ask: 'Show unusual spending patterns.' });

  for (const g of goals) {
    const p = goalPlan(g, today);
    if (p.done) { out.push({ id: `goal-done-${g.id}`, tone: 'good', title: `Goal reached: ${g.title}`, body: `You have saved ${fmt(p.current)}.`, ask: null }); continue; }
    if (g.target_date && p.perMonth) {
      const total = daysBetween(g.created_at.slice(0, 10), g.target_date); const elapsed = daysBetween(g.created_at.slice(0, 10), today);
      if (total > 30 && elapsed / total > 0.5 && p.pct < (elapsed / total) * 100 - 15) out.push({ id: `goal-${g.id}`, tone: 'info', title: `${g.title} may need an adjustment`, body: `${Math.round(p.pct)}% saved with ${Math.max(0, daysBetween(today, g.target_date))} days left. About ${fmt(p.perMonth)} a month would reach it, or you could move the date.`, ask: `Help me plan my ${g.title} goal.` });
    }
  }
  return out;
}

export function buildSummary({ profile, categories, tx, budgets, goals, bills, today }) {
  const from = monthStart(today); const to = monthEnd(today);
  const cmp = compareMonths(tx, today, categories);
  const prevFrom = prevMonthStart(today);
  const { overdue, upcoming } = billBuckets(bills, today);
  const bal = availableBalance(tx, goals);
  return {
    today, currency: profile?.currency || 'INR', daysLeftInMonth: daysBetween(today, to) + 1,
    transactionCount: tx.length,
    balance: bal,
    thisMonth: { ...totals(tx, from, today), topCategories: byCategory(tx, from, today, categories).slice(0, 6).map(({ name, amount, share }) => ({ name, amount, sharePct: Math.round(share * 100) })) },
    lastMonth: { ...totals(tx, prevFrom, addDays(from, -1)), topCategories: byCategory(tx, prevFrom, addDays(from, -1), categories).slice(0, 6).map(({ name, amount, share }) => ({ name, amount, sharePct: Math.round(share * 100) })) },
    comparison: { expenseDiffVsSamePeriodLastMonth: cmp.expenseDiff, expensePctVsSamePeriodLastMonth: cmp.expensePct === null ? null : Math.round(cmp.expensePct), categoryChanges: cmp.changes.filter((c) => c.diff !== 0).sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff)).slice(0, 5) },
    dailyLimit: dailyLimit({ budgets, profile, tx, today }),
    budgets: budgets.map((b) => { const s = budgetStatus(b, tx, today); return { name: b.name, period: b.period, category: categories.find((c) => c.id === b.category_id)?.name || 'All spending', amount: s.amount, spent: s.spent, remaining: s.remaining, pctUsed: Math.round(s.pct), active: s.active }; }),
    goals: goals.map((g) => { const p = goalPlan(g, today); return { title: g.title, target: p.target, saved: p.current, remaining: p.remaining, pctDone: Math.round(p.pct), targetDate: g.target_date, neededPerMonth: p.perMonth }; }),
    bills: { overdue: overdue.slice(0, 8).map((b) => ({ title: b.title, amount: Number(b.amount), due: b.due_date })), upcoming: upcoming.slice(0, 8).map((b) => ({ title: b.title, amount: Number(b.amount), due: b.due_date, daysAway: daysBetween(today, b.due_date) })) },
    recurring: detectRecurring(tx).slice(0, 5),
    unusual: detectUnusual(tx, today, categories),
    history: avgMonthlySurplus(tx, today),
    recentTransactions: tx.slice(0, 10).map((t) => ({ date: t.transaction_date, type: t.type, amount: Number(t.amount), description: t.description, category: categories.find((c) => c.id === t.category_id)?.name || 'Uncategorized' })),
  };
}

/** Expenses the user repeats often (same description + category), for one-tap adding. */
export function frequentExpenses(tx, today, limit = 6) {
  const since = addDays(today, -90);
  const groups = new Map();
  for (const t of tx) {
    if (t.type !== 'expense' || t.transaction_date < since || t.transaction_date > today) continue;
    const name = normName(t.description);
    if (name.length < 2) continue;
    const key = `${name}|${t.category_id || ''}`;
    const g = groups.get(key) || { items: [] };
    g.items.push(t); groups.set(key, g);
  }
  return [...groups.values()]
    .filter((g) => g.items.length >= 2)
    .map((g) => {
      const latest = g.items.reduce((a, b) => (b.transaction_date > a.transaction_date ? b : a));
      return { description: latest.description, category_id: latest.category_id, payment_method: latest.payment_method, amount: round2(median(g.items.map((i) => Number(i.amount)))), count: g.items.length, last: latest.transaction_date };
    })
    .sort((a, b) => b.count - a.count || b.last.localeCompare(a.last))
    .slice(0, limit);
}
