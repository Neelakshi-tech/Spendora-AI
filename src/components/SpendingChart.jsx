import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, TrendingUp } from 'lucide-react';
import { formatCompactCurrency, formatCurrency } from '../utils/formatters';

function ChartTooltip({ active, payload, currency }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0]?.payload;
  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 px-3.5 py-2.5 shadow-xl backdrop-blur-md dark:border-white/15 dark:bg-[#151827]/95">
      <p className="text-xs font-medium text-slate-500 dark:text-[#A3A9BD]">
        {item?.fullDate || item?.label}
      </p>
      <p className="font-mono-num mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
        {formatCurrency(payload[0]?.value || 0, currency)}
      </p>
    </div>
  );
}

export function SpendingTrendChart({ data, range, onRangeChange, currency, isDark }) {
  const hasAnySpend = data.some((d) => d.amount > 0);

  return (
    <div className="sw-surface flex flex-col rounded-2xl p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-600 dark:bg-violet-500/20 dark:text-violet-300">
            <TrendingUp className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-[#F5F5FA]">
              Spending Trend
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#A3A9BD]">
              Daily & weekly expenditure trajectory
            </p>
          </div>
        </div>

        <div
          role="group"
          aria-label="Trend date range"
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100/80 p-1 dark:border-white/10 dark:bg-[#131726]"
        >
          {[
            { key: '7d', label: '7 Days' },
            { key: '30d', label: '30 Days' },
            { key: '3m', label: '3 Months' },
          ].map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => onRangeChange(opt.key)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                range === opt.key
                  ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-[#A3A9BD] dark:hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {!hasAnySpend ? (
        <div className="flex h-64 flex-col items-center justify-center text-center">
          <img
            src="/assets/empty-wallet.svg"
            alt="No spending data in this period"
            className="mb-3 h-24 w-auto opacity-90"
            referrerPolicy="no-referrer"
          />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            No spending logged for this date range
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#A3A9BD]">
            Add an expense or switch the date filter to view your trend.
          </p>
        </div>
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="swTrendFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.38} />
                  <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="4 4"
                vertical={false}
                stroke={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.07)'}
              />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                interval={range === '30d' ? 4 : range === '3m' ? 1 : 0}
                tick={{
                  fill: isDark ? '#A3A9BD' : '#5A627A',
                  fontSize: 11,
                }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => formatCompactCurrency(v, currency)}
                tick={{
                  fill: isDark ? '#A3A9BD' : '#5A627A',
                  fontSize: 11,
                }}
              />
              <Tooltip content={<ChartTooltip currency={currency} />} />
              <Area
                type="monotone"
                dataKey="amount"
                stroke="#8B5CF6"
                strokeWidth={2.75}
                fillOpacity={1}
                fill="url(#swTrendFill)"
                activeDot={{
                  r: 5,
                  fill: '#EC78C7',
                  stroke: '#FFFFFF',
                  strokeWidth: 2,
                }}
                animationDuration={500}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export function WeeklySpendingBarChart({ data, currency, isDark }) {
  const hasAnySpend = data.some((d) => d.amount > 0);

  return (
    <div className="sw-surface flex flex-col rounded-2xl p-5 sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:bg-[#579BFF]/20 dark:text-[#579BFF]">
            <BarChart3 className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-[#F5F5FA]">
              Weekly Spending
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#A3A9BD]">
              Day-by-day breakdown over the last 7 days
            </p>
          </div>
        </div>
      </div>

      {!hasAnySpend ? (
        <div className="flex h-56 flex-col items-center justify-center text-center">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            No expenses recorded in the last 7 days
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#A3A9BD]">
            Your daily spending bars will appear here as you log expenses.
          </p>
        </div>
      ) : (
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 6, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="swBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#579BFF" />
                  <stop offset="100%" stopColor="#8B5CF6" />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="4 4"
                vertical={false}
                stroke={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.07)'}
              />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{
                  fill: isDark ? '#A3A9BD' : '#5A627A',
                  fontSize: 11,
                }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => formatCompactCurrency(v, currency)}
                tick={{
                  fill: isDark ? '#A3A9BD' : '#5A627A',
                  fontSize: 11,
                }}
              />
              <Tooltip
                cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(99,102,241,0.06)' }}
                content={<ChartTooltip currency={currency} />}
              />
              <Bar
                dataKey="amount"
                fill="url(#swBarGrad)"
                radius={[8, 8, 2, 2]}
                maxBarSize={36}
                animationDuration={500}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
