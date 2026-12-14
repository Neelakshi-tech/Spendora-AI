import { motion } from 'framer-motion';

export default function BudgetProgress({
  title,
  spent,
  budget,
  currencyFormatter,
  color = '#8B5CF6',
  icon: Icon = null,
}) {
  const hasBudget = budget > 0;
  const pct = hasBudget ? (spent / budget) * 100 : 0;
  const clampedPct = Math.min(100, Math.max(0, pct));

  const barColor =
    pct > 100
      ? '#F43F5E'
      : pct >= 90
        ? '#F59E0B'
        : pct >= 75
          ? '#FFAD66'
          : color;

  const statusText = !hasBudget
    ? 'No limit set'
    : pct > 100
      ? 'Budget exceeded'
      : pct >= 90
        ? 'Close to limit'
        : pct >= 75
          ? 'Approaching limit'
          : 'Within budget';

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {Icon && (
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
              style={{ backgroundColor: `${color}20`, color }}
            >
              <Icon className="h-4 w-4" />
            </div>
          )}
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 dark:text-[#F5F5FA] truncate">
              {title}
            </p>
            <p className="text-xs text-slate-500 dark:text-[#A3A9BD]">{statusText}</p>
          </div>
        </div>

        <div className="text-right shrink-0">
          <p className="font-mono-num text-sm font-semibold text-slate-900 dark:text-[#F5F5FA]">
            {currencyFormatter(spent)}
            {hasBudget && (
              <span className="font-normal text-slate-500 dark:text-[#A3A9BD]">
                {' '}
                / {currencyFormatter(budget)}
              </span>
            )}
          </p>
          {hasBudget && (
            <p
              className={`font-mono-num text-xs font-medium ${
                pct > 100
                  ? 'text-rose-500'
                  : pct >= 90
                    ? 'text-amber-500'
                    : pct >= 75
                      ? 'text-orange-400'
                      : 'text-emerald-500 dark:text-[#42D6A4]'
              }`}
            >
              {pct.toFixed(0)}% used
            </p>
          )}
        </div>
      </div>

      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/10">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${hasBudget ? clampedPct : 0}%` }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="h-full rounded-full"
          style={{ backgroundColor: barColor }}
        />
      </div>
    </div>
  );
}
