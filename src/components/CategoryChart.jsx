import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { PieChart as PieChartIcon } from 'lucide-react';
import { formatCompactCurrency, formatCurrency } from '../utils/formatters';

function CategoryTooltip({ active, payload, currency }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0]?.payload;
  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 px-3.5 py-2.5 shadow-xl backdrop-blur-md dark:border-white/15 dark:bg-[#151827]/95">
      <div className="flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: item.color }}
        />
        <span className="text-xs font-semibold text-slate-900 dark:text-white">
          {item.name}
        </span>
      </div>
      <p className="font-mono-num mt-1 text-xs font-bold text-slate-700 dark:text-slate-200">
        {formatCurrency(item.value, currency)} · {item.percentage}%
      </p>
    </div>
  );
}

export default function CategoryChart({ breakdown, total, currency, rangeLabel = 'This Range' }) {
  return (
    <div className="sw-surface flex flex-col justify-between rounded-2xl p-5 sm:p-6">
      <div className="mb-4 flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-pink-500/15 text-pink-600 dark:bg-[#EC78C7]/20 dark:text-[#EC78C7]">
          <PieChartIcon className="h-4 w-4" />
        </div>
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-[#F5F5FA]">
            Category Breakdown
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#A3A9BD]">
            Where your money goes ({rangeLabel})
          </p>
        </div>
      </div>

      {breakdown.length === 0 ? (
        <div className="flex h-60 flex-col items-center justify-center text-center">
          <img
            src="/assets/empty-wallet.svg"
            alt="No category breakdown yet"
            className="mb-3 h-24 w-auto opacity-90"
            referrerPolicy="no-referrer"
          />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            No categorized expenses yet
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-[#A3A9BD]">
            Add transactions to see your category split.
          </p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
          <div className="relative h-52 w-52 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={breakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={86}
                  paddingAngle={3}
                  cornerRadius={6}
                  stroke="none"
                  animationDuration={500}
                >
                  {breakdown.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CategoryTooltip currency={currency} />} />
              </PieChart>
            </ResponsiveContainer>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono-num text-lg font-bold text-slate-900 dark:text-[#F5F5FA]">
                {formatCompactCurrency(total, currency)}
              </span>
              <span className="text-[11px] font-medium text-slate-500 dark:text-[#A3A9BD]">
                {rangeLabel}
              </span>
            </div>
          </div>

          <div className="w-full flex-1 space-y-2.5">
            {breakdown.slice(0, 5).map((item) => (
              <div key={item.name} className="flex items-center justify-between gap-2 text-sm">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="truncate text-xs font-medium text-slate-700 dark:text-slate-200">
                    {item.name}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono-num text-xs text-slate-500 dark:text-[#A3A9BD]">
                    {formatCurrency(item.value, currency)}
                  </span>
                  <span className="font-mono-num w-9 text-right text-xs font-semibold text-slate-900 dark:text-[#F5F5FA]">
                    {item.percentage}%
                  </span>
                </div>
              </div>
            ))}
            {breakdown.length > 5 && (
              <p className="pt-1 text-xs text-slate-500 dark:text-[#A3A9BD]">
                +{breakdown.length - 5} more categories
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
