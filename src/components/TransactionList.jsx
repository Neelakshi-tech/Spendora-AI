import { Edit3, Eye, Repeat, Trash2 } from 'lucide-react';
import { getCategoryIconComponent } from '../utils/categoryIcons';
import { formatCurrency, formatRelativeDate } from '../utils/formatters';

export default function TransactionList({
  transactions,
  categories,
  currency,
  onEdit,
  onDelete,
  onView,
  compact = false,
}) {
  const categoryMap = new Map(categories.map((c) => [c.name, c]));

  return (
    <div className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
      {transactions.map((tx) => {
        const catMeta = categoryMap.get(tx.category) || {
          name: tx.category,
          color: '#94A3B8',
          icon: 'layers',
        };
        const Icon = getCategoryIconComponent(catMeta.icon);

        return (
          <div
            key={tx.id}
            className="group flex items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1 transition-colors"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{
                  backgroundColor: `${catMeta.color}20`,
                  color: catMeta.color,
                }}
              >
                <Icon className="h-[18px] w-[18px]" />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-[#F5F5FA]">
                    {tx.title}
                  </p>
                  {tx.isRecurring && (
                    <span
                      title={`Recurring (${tx.recurringFrequency || 'monthly'})`}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-violet-600 dark:text-violet-400 shrink-0"
                    >
                      <Repeat className="h-3 w-3" />
                      {!compact && <span>Recurring</span>}
                    </span>
                  )}
                  {!compact && tx.isDemo && (
                    <span className="text-[10px] font-medium text-cyan-600 dark:text-[#50D9E8] shrink-0">
                      Sample
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-[#A3A9BD]">
                  {tx.transactionType === 'income' ? 'Allowance / Income' : tx.category} · {formatRelativeDate(tx.date)}
                  {!compact && tx.notes ? ` · ${tx.notes}` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <span
                className={`font-mono-num text-sm font-semibold ${
                  tx.transactionType === 'income'
                    ? 'text-emerald-600 dark:text-[#51D6A5]'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {tx.transactionType === 'income' ? '+' : '-'} {formatCurrency(tx.amount, currency)}
              </span>

              <div className="flex items-center gap-1">
                {onView && (
                  <button
                    type="button"
                    onClick={() => onView(tx)}
                    aria-label={`View details for ${tx.title}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                )}
                {onEdit && (
                  <button
                    type="button"
                    onClick={() => onEdit(tx)}
                    aria-label={`Edit ${tx.title}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-violet-50 hover:text-violet-600 dark:hover:bg-violet-500/15 dark:hover:text-violet-300 cursor-pointer"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                )}
                {onDelete && (
                  <button
                    type="button"
                    onClick={() => onDelete(tx)}
                    aria-label={`Delete ${tx.title}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
