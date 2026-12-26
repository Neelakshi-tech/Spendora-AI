import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CalendarClock, CheckCircle2, Info, PiggyBank, Plus, ReceiptText, Sparkles, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { Buddy } from '../components/Brand';
import { Button, EmptyState, ProgressBar, Segmented } from '../components/ui';
import { CategoryDonut, SpendingArea } from '../components/charts';
import TransactionRow from '../components/TransactionRow';
import { useData } from '../context/DataContext';
import { useCoach } from '../context/CoachContext';
import { useQuickAdd } from '../context/QuickAddContext';
import { addDays, availableBalance, billBuckets, buildInsights, byCategory, dailyLimit, goalPlan, monthEnd, monthStart, spendingSeries, totals } from '../lib/calc';
import { relativeDue } from '../lib/dates';
import { useDocumentTitle } from '../lib/hooks';

function SafeToSpend({ dl, onAsk }) {
  const { fmt } = useData();
  if (!dl) return (
    <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-6">
      <Buddy size="lg" />
      <div><h2 className="text-2xl font-extrabold">What can you spend today?</h2><p className="text-2 mt-1 max-w-md text-sm">Set a monthly budget and Spendora will work out a safe daily amount from your real spending.</p><Link to="/budgets"><Button className="mt-4"><Wallet className="h-4 w-4" /> Set a monthly budget</Button></Link></div>
    </div>
  );
  const R = 52; const C = 2 * Math.PI * R;
  const used = dl.perDay > 0 ? Math.min(1, dl.spentToday / dl.perDay) : dl.spentToday > 0 ? 1 : 0;
  const color = dl.over ? 'var(--bad)' : used >= 1 ? 'var(--warn)' : 'var(--accent)';
  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-7">
      <div className="relative mx-auto h-40 w-40 shrink-0 sm:mx-0" role="img" aria-label={`${fmt(dl.leftToday)} left to spend today`}>
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
          <circle cx="60" cy="60" r={R} fill="none" stroke="var(--ring-track)" strokeWidth="11" />
          <circle cx="60" cy="60" r={R} fill="none" stroke={color} strokeWidth="11" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * used} style={{ transition: 'stroke-dashoffset .8s cubic-bezier(.2,.8,.2,1)' }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center"><span className="text-3 text-[11px] font-semibold">left today</span><span className="num font-display text-[1.65rem] font-extrabold leading-none">{fmt(dl.leftToday, { compact: dl.leftToday >= 100000 })}</span></div>
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="text-xl font-extrabold sm:text-2xl">{dl.over ? 'You are over this month\u2019s budget' : dl.leftToday > 0 ? 'Safe to spend today' : 'You\u2019ve reached today\u2019s limit'}</h2>
        <p className="text-2 mt-1.5 text-sm leading-relaxed">
          {dl.over ? <>You have spent <b className="num">{fmt(dl.spentMonth)}</b> of your <b className="num">{fmt(dl.budget)}</b> budget — <b className="num">{fmt(-dl.remaining)}</b> over with {dl.daysLeft} day{dl.daysLeft === 1 ? '' : 's'} left.</>
            : <>Daily limit <b className="num">{fmt(dl.perDay)}</b> = <b className="num">{fmt(dl.remaining + dl.spentToday)}</b> still available across {dl.daysLeft} day{dl.daysLeft === 1 ? '' : 's'}. You’ve spent <b className="num">{fmt(dl.spentToday)}</b> today.</>}
        </p>
        <div className="mt-3 flex flex-wrap gap-2"><Button size="sm" variant="soft" onClick={() => onAsk('How much can I spend per day?')}><Sparkles className="h-3.5 w-3.5" /> Ask Buddy about this</Button><Link to="/budgets"><Button size="sm" variant="ghost">Adjust budget</Button></Link></div>
      </div>
      <Buddy size="md" className="hidden xl:block" />
    </div>
  );
}

function Stat({ label, value, icon: Icon, tone, sub, to }) {
  const inner = (
    <div className="card h-full p-4 sm:p-5">
      <div className="mb-2 flex items-center justify-between"><span className="text-2 text-[13px] font-semibold">{label}</span><span className="flex h-8 w-8 items-center justify-center rounded-xl" style={{ background: `color-mix(in srgb, ${tone} 16%, transparent)`, color: tone }}><Icon className="h-4 w-4" aria-hidden /></span></div>
      <p className="num font-display text-[1.45rem] font-extrabold leading-tight sm:text-[1.6rem]">{value}</p>
      {sub && <p className="text-3 mt-1 text-xs">{sub}</p>}
    </div>
  );
  return to ? <Link to={to} className="block h-full">{inner}</Link> : inner;
}

const INSIGHT_ICON = { warn: AlertTriangle, info: Info, good: CheckCircle2 };
const INSIGHT_COLOR = { warn: 'var(--warn)', info: 'var(--accent)', good: 'var(--good)' };

export default function Dashboard() {
  useDocumentTitle('Dashboard');
  const { transactions, budgets, goals, bills, categories, profile, today, fmt } = useData();
  const { ask } = useCoach(); const { openAdd } = useQuickAdd();
  const [range, setRange] = useState('30');

  const m = useMemo(() => {
    const from = monthStart(today);
    return {
      month: totals(transactions, from, today), bal: availableBalance(transactions, goals), dl: dailyLimit({ budgets, profile, tx: transactions, today }),
      cats: byCategory(transactions, from, today, categories), upcoming: [...billBuckets(bills, today).overdue, ...billBuckets(bills, today).upcoming].slice(0, 4),
      insights: buildInsights({ tx: transactions, budgets, bills, goals, categories, today, fmt }).slice(0, 4),
    };
  }, [transactions, budgets, goals, bills, categories, profile, today, fmt]);

  const series = useMemo(() => {
    const from = range === '7' ? addDays(today, -6) : range === '30' ? addDays(today, -29) : monthStart(today);
    const to = range === 'month' ? monthEnd(today) : today;
    return spendingSeries(transactions, from, to, 'day');
  }, [transactions, today, range]);
  const hasSpend = series.some((d) => d.expense > 0);
  const activeGoals = goals.filter((g) => !goalPlan(g, today).done).slice(0, 3);

  if (!transactions.length && !budgets.length && !goals.length && !bills.length) return (
    <div className="card mx-auto max-w-2xl px-6 py-10 text-center sm:py-14">
      <Buddy size="xl" className="mx-auto" />
      <h1 className="mt-2 text-3xl font-extrabold">Welcome{profile?.display_name ? `, ${profile.display_name.split(' ')[0]}` : ''}!</h1>
      <p className="text-2 mx-auto mt-2 max-w-md text-[15px] leading-relaxed">Your dashboard is empty because you haven't added anything yet — nothing here is made up. Start with one expense or your monthly allowance.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3"><Button onClick={openAdd}><Plus className="h-4 w-4" /> Add your first transaction</Button><Link to="/budgets"><Button variant="ghost">Set a budget</Button></Link><Link to="/learn"><Button variant="ghost">Learn the basics</Button></Link></div>
    </div>
  );

  const remaining = m.dl ? m.dl.remaining : null;
  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-3">
        <section className="card relative overflow-hidden p-5 sm:p-7 lg:col-span-2" style={{ background: 'linear-gradient(140deg, var(--surface) 0%, var(--surface-2) 100%)' }} aria-label="Safe to spend today">
          <SafeToSpend dl={m.dl} onAsk={ask} />
        </section>
        <Stat label="Available balance" value={fmt(m.bal.balance)} icon={Wallet} tone="var(--accent)" sub={m.bal.saved > 0 ? `after ${fmt(m.bal.saved)} set aside for goals` : 'all income − all expenses'} />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        <Stat label="Income this month" value={fmt(m.month.income)} icon={TrendingUp} tone="var(--good)" />
        <Stat label="Spent this month" value={fmt(m.month.expense)} icon={TrendingDown} tone="var(--bad)" />
        <Stat label="Total savings" value={fmt(m.bal.saved)} icon={PiggyBank} tone="var(--accent-2)" to="/goals" sub={goals.length ? `${goals.length} goal${goals.length > 1 ? 's' : ''}` : 'No goals yet'} />
        <Stat label="Remaining budget" value={remaining === null ? 'Not set' : fmt(remaining)} icon={Wallet} tone={remaining !== null && remaining < 0 ? 'var(--bad)' : 'var(--warn)'} to="/budgets" sub={remaining === null ? 'Set a monthly budget' : `of ${fmt(m.dl.budget)}`} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="card p-5 lg:col-span-2">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-bold">Spending overview</h2><Segmented label="Time range" value={range} onChange={setRange} options={[{ value: '7', label: '7D' }, { value: '30', label: '30D' }, { value: 'month', label: 'This month' }]} /></div>
          {hasSpend ? <SpendingArea data={series} /> : <EmptyState icon={TrendingDown} title="No spending in this period" text="Add an expense and your trend will appear here." action={<Button size="sm" onClick={openAdd}>Add expense</Button>} />}
        </section>
        <section className="card p-5">
          <h2 className="mb-3 text-lg font-bold">Where it went this month</h2>
          {m.cats.length ? (<>
            <CategoryDonut rows={m.cats} />
            <ul className="mt-3 space-y-2">{m.cats.slice(0, 5).map((c) => <li key={c.id} className="flex items-center gap-2.5 text-sm"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: c.color }} /><span className="flex-1 truncate">{c.name}</span><span className="text-3 num text-xs">{Math.round(c.share * 100)}%</span><span className="num w-20 text-right font-semibold">{fmt(c.amount)}</span></li>)}</ul>
          </>) : <EmptyState icon={ReceiptText} title="No expenses this month" text="Your category breakdown shows up after your first expense." />}
        </section>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="card p-5 lg:col-span-2">
          <div className="mb-2 flex items-center justify-between"><h2 className="text-lg font-bold">Recent transactions</h2><Link to="/transactions" className="flex items-center gap-1 text-sm font-semibold" style={{ color: 'var(--accent)' }}>View all <ArrowRight className="h-4 w-4" /></Link></div>
          {transactions.length ? <div className="-mx-1.5">{transactions.slice(0, 6).map((t) => <TransactionRow key={t.id} t={t} />)}</div> : <EmptyState icon={ReceiptText} title="No transactions yet" action={<Button size="sm" onClick={openAdd}>Add one</Button>} />}
        </section>
        <section className="card p-5">
          <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold">Upcoming payments</h2><Link to="/bills" className="text-sm font-semibold" style={{ color: 'var(--accent)' }}>Manage</Link></div>
          {m.upcoming.length ? <ul className="space-y-3">{m.upcoming.map((b) => { const od = b.due_date < today; return (
            <li key={b.id} className="flex items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl" style={{ background: od ? 'var(--bad-soft)' : 'var(--peach)', color: od ? 'var(--bad)' : 'var(--peach-ink)' }}><CalendarClock className="h-[18px] w-[18px]" /></span>
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{b.title}</span><span className="text-xs" style={{ color: od ? 'var(--bad)' : 'var(--text-3)' }}>{relativeDue(b.due_date, today)}</span></span><span className="num text-sm font-bold">{fmt(b.amount)}</span></li>); })}</ul>
            : <EmptyState icon={CalendarClock} title="Nothing due" text="Add rent, hostel fees or subscriptions so they never sneak up on you." action={<Link to="/bills"><Button size="sm" variant="soft">Add a reminder</Button></Link>} />}
        </section>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="card p-5 lg:col-span-2">
          <div className="mb-3 flex flex-wrap items-center gap-2"><h2 className="text-lg font-bold">Insights</h2><span className="badge badge-info"><Sparkles className="h-3 w-3" /> Based on your records</span></div>
          {m.insights.length ? <ul className="space-y-3">{m.insights.map((i) => { const Icon = INSIGHT_ICON[i.tone]; return (
            <li key={i.id} className="card-flat flex gap-3 p-3.5"><Icon className="mt-0.5 h-5 w-5 shrink-0" style={{ color: INSIGHT_COLOR[i.tone] }} aria-hidden />
              <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{i.title}</p><p className="text-2 mt-0.5 text-[13px] leading-relaxed">{i.body}</p>{i.ask && <button className="mt-1.5 text-xs font-semibold" style={{ color: 'var(--accent)' }} onClick={() => ask(i.ask)}>Ask Buddy about this →</button>}</div></li>); })}</ul>
            : <EmptyState icon={Sparkles} title="Insights are warming up" text="Once you have a few transactions, budgets or bills, Spendora spots changes and reminders worth knowing about." />}
        </section>
        <section className="card p-5">
          <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold">Savings progress</h2><Link to="/goals" className="text-sm font-semibold" style={{ color: 'var(--accent)' }}>Goals</Link></div>
          {activeGoals.length ? <ul className="space-y-4">{activeGoals.map((g) => { const p = goalPlan(g, today); return (<li key={g.id}><div className="mb-1.5 flex items-baseline justify-between gap-2"><span className="truncate text-sm font-semibold">{g.title}</span><span className="text-3 num text-xs">{Math.round(p.pct)}%</span></div><ProgressBar pct={p.pct} label={`${g.title} progress`} /><p className="text-3 num mt-1 text-xs">{fmt(p.current)} of {fmt(p.target)}</p></li>); })}</ul>
            : <EmptyState icon={PiggyBank} title={goals.length ? 'All goals reached!' : 'No savings goals'} text={goals.length ? 'Nice work. Set a new one whenever you like.' : 'A trip, a laptop, an emergency fund — start with one.'} action={<Link to="/goals"><Button size="sm" variant="soft">{goals.length ? 'View goals' : 'Create a goal'}</Button></Link>} />}
        </section>
      </div>
    </div>
  );
}
