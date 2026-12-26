import { useMemo, useRef, useState } from 'react';
import Onboarding, { skipKey } from '../components/Onboarding';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CalendarClock, Info, PiggyBank, Plus, ReceiptText, Sparkles, Wallet } from 'lucide-react';
import { Buddy } from '../components/Brand';
import { Button, EmptyState, ProgressBar } from '../components/ui';
import { SpendingArea } from '../components/charts';
import TransactionRow, { CategoryIcon } from '../components/TransactionRow';
import { useData } from '../context/DataContext';
import { useCoach } from '../context/CoachContext';
import { useQuickAdd } from '../context/QuickAddContext';
import { useToast } from '../context/ToastContext';
import { addDays, availableBalance, billBuckets, budgetStatus, buildInsights, dailyLimit, frequentExpenses, goalPlan, monthStart, spendingSeries, totals } from '../lib/calc';
import { relativeDue } from '../lib/dates';
import { useDocumentTitle } from '../lib/hooks';

/** The one thing that needs attention right now (at most two). */
function useAlerts({ bills, budgets, transactions, today, fmt }) {
  return useMemo(() => {
    const out = []; const { overdue, dueSoon } = billBuckets(bills, today);
    if (overdue.length) out.push({ id: 'od', tone: 'bad', icon: AlertTriangle, text: `${overdue.length} bill${overdue.length > 1 ? 's are' : ' is'} overdue (${fmt(overdue.reduce((s, b) => s + Number(b.amount), 0))})`, to: '/plan?tab=bills', cta: 'Review' });
    else if (dueSoon[0]) out.push({ id: 'soon', tone: 'warn', icon: CalendarClock, text: `${dueSoon[0].title} · ${fmt(dueSoon[0].amount)} · ${relativeDue(dueSoon[0].due_date, today).toLowerCase()}`, to: '/plan?tab=bills', cta: 'Open' });
    const hot = budgets.map((b) => ({ b, s: budgetStatus(b, transactions, today) })).filter((x) => x.s.active && x.s.state !== 'ok').sort((a, c) => c.s.pct - a.s.pct)[0];
    if (hot) out.push({ id: 'bud', tone: hot.s.state === 'over' ? 'bad' : 'warn', icon: Wallet, text: hot.s.state === 'over' ? `${hot.b.name} is over by ${fmt(-hot.s.remaining)}` : `${hot.b.name} is ${Math.round(hot.s.pct)}% used`, to: '/plan?tab=budgets', cta: 'See' });
    return out.slice(0, 2);
  }, [bills, budgets, transactions, today, fmt]);
}

function SafeToSpend({ dl, onAsk }) {
  const { fmt } = useData();
  if (!dl) return (
    <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
      <Buddy size="lg" />
      <div><h1 className="text-2xl font-extrabold sm:text-3xl">What can you spend today?</h1><p className="text-2 mt-1.5 max-w-md text-sm">Set one monthly budget and Spendora works out a safe daily amount from your real spending.</p><Link to="/plan?tab=budgets"><Button className="mt-4"><Wallet className="h-4 w-4" /> Set my monthly budget</Button></Link></div>
    </div>
  );
  const R = 52; const C = 2 * Math.PI * R;
  const used = dl.perDay > 0 ? Math.min(1, dl.spentToday / dl.perDay) : dl.spentToday > 0 ? 1 : 0;
  const color = dl.over ? 'var(--bad)' : used >= 1 ? 'var(--warn)' : 'var(--accent)';
  return (
    <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
      <div className="relative h-44 w-44 shrink-0" role="img" aria-label={`${fmt(dl.leftToday)} left to spend today`}>
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
          <circle cx="60" cy="60" r={R} fill="none" stroke="var(--ring-track)" strokeWidth="11" />
          <circle cx="60" cy="60" r={R} fill="none" stroke={color} strokeWidth="11" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * used} style={{ transition: 'stroke-dashoffset .8s cubic-bezier(.2,.8,.2,1)' }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-3 text-xs font-semibold">left today</span><span className="num font-display text-3xl font-extrabold leading-none">{fmt(dl.leftToday, { compact: dl.leftToday >= 100000 })}</span></div>
      </div>
      <div className="min-w-0 flex-1">
        <h1 className="text-xl font-extrabold sm:text-2xl">{dl.over ? 'You’re over this month’s budget' : dl.leftToday > 0 ? 'Safe to spend today' : 'You’ve hit today’s limit'}</h1>
        <p className="text-2 mt-1.5 text-sm leading-relaxed">
          {dl.over ? <>Spent <b className="num">{fmt(dl.spentMonth)}</b> of <b className="num">{fmt(dl.budget)}</b> — <b className="num">{fmt(-dl.remaining)}</b> over with {dl.daysLeft} day{dl.daysLeft === 1 ? '' : 's'} left.</>
            : <>Your daily limit is <b className="num">{fmt(dl.perDay)}</b>. You’ve spent <b className="num">{fmt(dl.spentToday)}</b> today, with {dl.daysLeft} day{dl.daysLeft === 1 ? '' : 's'} left this month.</>}
        </p>
        <Button size="sm" variant="soft" className="mt-3" onClick={() => onAsk('How much can I spend per day?')}><Sparkles className="h-3.5 w-3.5" /> Ask Buddy</Button>
      </div>
      <Buddy size="md" className="hidden xl:block" />
    </div>
  );
}

/** Your most repeated expenses as buttons: one tap logs it, with Undo. */
function OneTap({ items }) {
  const { actions, today, fmt, categoryById } = useData(); const toast = useToast(); const { openAdd } = useQuickAdd();
  const busy = useRef(new Set()); const [, force] = useState(0);
  const tap = async (it) => {
    const key = `${it.description}|${it.category_id}`; if (busy.current.has(key)) return;
    busy.current.add(key); force((n) => n + 1);
    try {
      const row = await actions.addTransaction({ type: 'expense', amount: it.amount, description: it.description, category_id: it.category_id || null, transaction_date: today, payment_method: it.payment_method || 'UPI', notes: null });
      toast.success(`Added ${it.description} · ${fmt(it.amount)}`, { action: { label: 'Undo', onClick: () => actions.deleteTransaction(row.id).catch((e) => toast.error(e.message)) } });
    } catch (e) { toast.error(e.message); } finally { busy.current.delete(key); force((n) => n + 1); }
  };
  return (
    <section aria-label="Add in one tap">
      <h2 className="text-2 mb-2.5 text-sm font-bold">{items.length ? 'Add in one tap' : 'Quick add'}</h2>
      <div className="-mx-1 flex gap-2.5 overflow-x-auto px-1 pb-1">
        {items.map((it) => (
          <button key={`${it.description}|${it.category_id}`} onClick={() => tap(it)} disabled={busy.current.has(`${it.description}|${it.category_id}`)} className="card flex shrink-0 items-center gap-3 px-3.5 py-2.5 text-left transition-transform active:scale-95 disabled:opacity-60">
            <CategoryIcon category={categoryById.get(it.category_id)} size={36} />
            <span><span className="block max-w-[9rem] truncate text-sm font-bold">{it.description}</span><span className="num text-3 text-xs">{fmt(it.amount)}</span></span>
          </button>
        ))}
        <button onClick={openAdd} className="flex shrink-0 items-center gap-2 rounded-[22px] border border-dashed px-4 py-2.5 text-sm font-bold" style={{ borderColor: 'var(--border-strong)', color: 'var(--accent)' }}><Plus className="h-4 w-4" /> Something else</button>
      </div>
      {!items.length && <p className="text-3 mt-1 text-xs">Expenses you repeat (like chai or auto rides) will appear here as one-tap buttons.</p>}
    </section>
  );
}

const TONE = { bad: ['var(--bad-soft)', 'var(--bad)'], warn: ['var(--warn-soft)', 'var(--warn)'], info: ['var(--accent-soft)', 'var(--accent)'] };

export default function Dashboard() {
  useDocumentTitle('Home');
  const { transactions, budgets, goals, bills, categories, profile, today, fmt } = useData();
  const { ask } = useCoach(); const { openAdd } = useQuickAdd(); const { user } = useAuth();
  const [skipped, setSkipped] = useState(() => { try { return localStorage.getItem(skipKey(user.id)) === '1'; } catch { return false; } });
  const alerts = useAlerts({ bills, budgets, transactions, today, fmt });

  const m = useMemo(() => ({
    month: totals(transactions, monthStart(today), today), bal: availableBalance(transactions, goals), dl: dailyLimit({ budgets, profile, tx: transactions, today }),
    frequent: frequentExpenses(transactions, today), week: spendingSeries(transactions, addDays(today, -6), today, 'day'),
    insights: buildInsights({ tx: transactions, budgets, bills, goals, categories, today, fmt }).filter((i) => !['bw-', 'bo-', 'bills-'].some((p) => i.id.startsWith(p))).slice(0, 2),
  }), [transactions, budgets, goals, bills, categories, profile, today, fmt]);
  const weekTotal = m.week.reduce((s, d) => s + d.expense, 0);
  const activeGoals = goals.filter((g) => !goalPlan(g, today).done).slice(0, 2);

  const fresh = !transactions.length && !budgets.length && !goals.length && !bills.length;
  if (fresh && !skipped) return <Onboarding onSkip={() => { try { localStorage.setItem(skipKey(user.id), '1'); } catch { /* ignore */ } setSkipped(true); }} />;
  if (fresh) return (
    <div className="card mx-auto max-w-2xl px-6 py-10 text-center sm:py-14">
      <Buddy size="xl" className="mx-auto" />
      <h1 className="mt-2 text-3xl font-extrabold">Welcome{profile?.display_name ? `, ${profile.display_name.split(' ')[0]}` : ''}!</h1>
      <p className="text-2 mx-auto mt-2 max-w-md text-[15px] leading-relaxed">Nothing here is made up, so it starts empty. Add your first expense, or set a monthly budget to see how much you can spend each day.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3"><Button onClick={openAdd}><Plus className="h-4 w-4" /> Add an expense</Button><Link to="/plan?tab=budgets"><Button variant="ghost">Set a budget</Button></Link></div>
    </div>
  );

  return (
    <div className="space-y-5">
      {alerts.map((a) => (
        <Link key={a.id} to={a.to} className="flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold" style={{ background: TONE[a.tone][0], color: TONE[a.tone][1] }}>
          <a.icon className="h-5 w-5 shrink-0" /><span className="flex-1">{a.text}</span><span className="flex items-center gap-1 text-xs font-bold">{a.cta} <ArrowRight className="h-3.5 w-3.5" /></span>
        </Link>
      ))}

      <section className="card p-5 sm:p-7" style={{ background: 'linear-gradient(140deg, var(--surface) 0%, var(--surface-2) 100%)' }} aria-label="Safe to spend today"><SafeToSpend dl={m.dl} onAsk={ask} /></section>

      <OneTap items={m.frequent} />

      <div className="grid grid-cols-3 gap-3 sm:gap-5">
        {[['Balance', fmt(m.bal.balance), m.bal.saved > 0 ? `after ${fmt(m.bal.saved, { compact: true })} saved` : null, 'var(--text)', null],
          ['Spent this month', fmt(m.month.expense), `${fmt(m.month.income, { compact: true })} in`, 'var(--text)', null],
          ['Left in budget', m.dl ? fmt(m.dl.remaining) : 'Not set', m.dl ? `of ${fmt(m.dl.budget, { compact: true })}` : 'Set a budget', m.dl?.remaining < 0 ? 'var(--bad)' : 'var(--text)', '/plan?tab=budgets']].map(([l, v, sub, c, to]) => {
          const inner = <div className="card h-full p-3.5 sm:p-5"><p className="text-2 text-xs font-semibold sm:text-[13px]">{l}</p><p className="num font-display mt-1 text-lg font-extrabold leading-tight sm:text-2xl" style={{ color: c }}>{v}</p>{sub && <p className="text-3 mt-0.5 text-[11px] sm:text-xs">{sub}</p>}</div>;
          return to ? <Link key={l} to={to}>{inner}</Link> : <div key={l}>{inner}</div>;
        })}
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        <section className="card p-5 lg:col-span-3">
          <div className="mb-1 flex items-baseline justify-between"><h2 className="text-base font-bold">Last 7 days</h2><span className="num text-2 text-sm">{fmt(weekTotal)}</span></div>
          {weekTotal > 0 ? <SpendingArea data={m.week} height={170} /> : <EmptyState icon={ReceiptText} title="No spending this week" text="Add an expense and your week appears here." />}
        </section>
        <section className="card p-5 lg:col-span-2">
          <div className="mb-2 flex items-center justify-between"><h2 className="text-base font-bold">Recent</h2><Link to="/transactions" className="flex items-center gap-1 text-sm font-semibold" style={{ color: 'var(--accent)' }}>See all <ArrowRight className="h-4 w-4" /></Link></div>
          <div className="-mx-1.5">{transactions.slice(0, 5).map((t) => <TransactionRow key={t.id} t={t} />)}</div>
        </section>
      </div>

      {(m.insights.length > 0 || activeGoals.length > 0) && (
        <div className="grid gap-5 md:grid-cols-2">
          {m.insights.length > 0 && <section className="card p-5"><h2 className="mb-3 flex items-center gap-2 text-base font-bold">Worth knowing <span className="badge badge-info">From your records</span></h2><ul className="space-y-3">{m.insights.map((i) => <li key={i.id} className="card-flat flex gap-3 p-3.5"><Info className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--accent)' }} /><div className="min-w-0"><p className="text-sm font-semibold">{i.title}</p><p className="text-2 mt-0.5 text-[13px]">{i.body}</p>{i.ask && <button className="mt-1 text-xs font-semibold" style={{ color: 'var(--accent)' }} onClick={() => ask(i.ask)}>Ask Buddy →</button>}</div></li>)}</ul></section>}
          {activeGoals.length > 0 && <section className="card p-5"><div className="mb-3 flex items-center justify-between"><h2 className="flex items-center gap-2 text-base font-bold"><PiggyBank className="h-4 w-4" /> Saving for</h2><Link to="/plan?tab=goals" className="text-sm font-semibold" style={{ color: 'var(--accent)' }}>Manage</Link></div><ul className="space-y-4">{activeGoals.map((g) => { const p = goalPlan(g, today); return <li key={g.id}><div className="mb-1.5 flex justify-between gap-2 text-sm"><span className="truncate font-semibold">{g.title}</span><span className="text-3 num text-xs">{Math.round(p.pct)}%</span></div><ProgressBar pct={p.pct} label={`${g.title} progress`} /><p className="text-3 num mt-1 text-xs">{fmt(p.current)} of {fmt(p.target)}</p></li>; })}</ul></section>}
        </div>
      )}
    </div>
  );
}
