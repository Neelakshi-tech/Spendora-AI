import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useData } from '../context/DataContext';
import { fmtDayShort, fmtMonth } from '../lib/dates';

const axis = { fill: 'var(--text-3)', fontSize: 11 };
const tip = { background: 'var(--surface)', border: '1px solid var(--border-strong)', borderRadius: 12, color: 'var(--text)', fontSize: 13, boxShadow: 'var(--shadow)' };

const label = (key, bucket) => (bucket === 'month' ? new Date(`${key}T00:00:00`).toLocaleDateString(undefined, { month: 'short', year: '2-digit' }) : fmtDayShort(key));

export function SpendingArea({ data, bucket = 'day', height = 240 }) {
  const { fmt } = useData();
  const rows = data.map((d) => ({ ...d, label: label(d.key, bucket) }));
  return (
    <div style={{ height }} role="img" aria-label="Spending over time chart">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={rows} margin={{ top: 8, right: 6, left: 0, bottom: 0 }}>
          <defs><linearGradient id="spendFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--accent)" stopOpacity={0.45} /><stop offset="100%" stopColor="var(--accent)" stopOpacity={0} /></linearGradient></defs>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={24} />
          <YAxis tick={axis} tickLine={false} axisLine={false} width={46} tickFormatter={(v) => fmt(v, { compact: true })} />
          <Tooltip contentStyle={tip} formatter={(v) => [fmt(v), 'Spent']} labelStyle={{ color: 'var(--text-2)' }} />
          <Area isAnimationActive={false} type="monotone" dataKey="expense" stroke="var(--accent)" strokeWidth={2.5} fill="url(#spendFill)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function IncomeExpenseBars({ data, bucket = 'day', height = 260 }) {
  const { fmt } = useData();
  const rows = data.map((d) => ({ ...d, label: label(d.key, bucket) }));
  return (
    <div style={{ height }} role="img" aria-label="Income versus expenses chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 6, left: 0, bottom: 0 }} barGap={2}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={20} />
          <YAxis tick={axis} tickLine={false} axisLine={false} width={46} tickFormatter={(v) => fmt(v, { compact: true })} />
          <Tooltip contentStyle={tip} formatter={(v, n) => [fmt(v), n === 'income' ? 'Income' : 'Expenses']} cursor={{ fill: 'var(--accent-soft)' }} />
          <Legend formatter={(v) => (v === 'income' ? 'Income' : 'Expenses')} wrapperStyle={{ fontSize: 12 }} />
          <Bar isAnimationActive={false} dataKey="income" fill="var(--good)" radius={[5, 5, 0, 0]} maxBarSize={22} />
          <Bar isAnimationActive={false} dataKey="expense" fill="var(--accent)" radius={[5, 5, 0, 0]} maxBarSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryDonut({ rows, height = 200 }) {
  const { fmt } = useData();
  const total = rows.reduce((s, r) => s + r.amount, 0);
  return (
    <div className="relative" style={{ height }} role="img" aria-label="Spending by category chart">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie isAnimationActive={false} data={rows} dataKey="amount" nameKey="name" innerRadius="62%" outerRadius="92%" paddingAngle={rows.length > 1 ? 2 : 0} stroke="none">
            {rows.map((r) => <Cell key={r.id} fill={r.color} />)}
          </Pie>
          <Tooltip contentStyle={tip} formatter={(v, n) => [fmt(v), n]} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><span className="text-3 text-xs">Total</span><span className="num text-lg font-extrabold">{fmt(total, { compact: total >= 100000 })}</span></div>
    </div>
  );
}

export { fmtMonth };
