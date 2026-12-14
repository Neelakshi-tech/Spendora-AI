import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, Edit3, FileText, Repeat, Tag, Trash2, X } from 'lucide-react';
import { getCategoryIconComponent } from '../utils/categoryIcons';
import { formatCurrency, formatDateReadable } from '../utils/formatters';

export default function TransactionDetailsModal({
  expense,
  categories,
  currency,
  onClose,
  onEdit,
  onDelete,
}) {
  const catMeta = expense
    ? categories.find((c) => c.name === expense.category) || {
        name: expense.category,
        color: '#94A3B8',
        icon: 'layers',
      }
    : null;
  const Icon = catMeta ? getCategoryIconComponent(catMeta.icon) : null;

  return (
    <AnimatePresence>
      {expense && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/65 backdrop-blur-sm"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="tx-detail-title"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="sw-surface relative z-10 w-full max-w-md rounded-2xl p-6"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close transaction details"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3.5">
              {Icon && (
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: `${catMeta.color}20`,
                    color: catMeta.color,
                  }}
                >
                  <Icon className="h-6 w-6" />
                </div>
              )}
              <div className="min-w-0 pr-6">
                <h2
                  id="tx-detail-title"
                  className="font-display text-lg font-bold text-slate-900 dark:text-[#F5F5FA] truncate"
                >
                  {expense.title}
                </h2>
                <p
                  className={`font-mono-num text-xl font-bold ${
                    expense.transactionType === 'income'
                      ? 'text-emerald-600 dark:text-[#51D6A5]'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {expense.transactionType === 'income' ? '+' : '-'} {formatCurrency(expense.amount, currency)}
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-3 border-t border-slate-200/80 pt-4 dark:border-white/10">
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-slate-500 dark:text-[#A3A9BD]">
                  <Tag className="h-4 w-4" />
                  Type
                </span>
                <span className="font-medium text-slate-900 dark:text-[#F5F5FA]">
                  {expense.transactionType === 'income' ? 'Allowance / Income' : 'Expense'}
                </span>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-slate-500 dark:text-[#A3A9BD]">
                  <Tag className="h-4 w-4" />
                  Category
                </span>
                <span className="font-medium text-slate-900 dark:text-[#F5F5FA]">
                  {expense.category}
                </span>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-slate-500 dark:text-[#A3A9BD]">
                  <Calendar className="h-4 w-4" />
                  Date
                </span>
                <span className="font-medium text-slate-900 dark:text-[#F5F5FA]">
                  {formatDateReadable(expense.date)}
                </span>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-slate-500 dark:text-[#A3A9BD]">
                  <Repeat className="h-4 w-4" />
                  Recurring
                </span>
                <span className="font-medium text-slate-900 dark:text-[#F5F5FA]">
                  {expense.isRecurring
                    ? `Yes (${expense.recurringFrequency || 'monthly'})`
                    : 'One-time'}
                </span>
              </div>

              <div className="pt-1">
                <span className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-[#A3A9BD]">
                  <FileText className="h-3.5 w-3.5" />
                  Notes
                </span>
                <p className="mt-1.5 rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700 dark:bg-[#131726] dark:text-slate-300">
                  {expense.notes ? expense.notes : 'No notes recorded for this transaction.'}
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onDelete(expense);
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-rose-500/30 px-3.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(expense);
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 text-xs font-semibold text-white shadow-md shadow-violet-600/20 hover:brightness-110 cursor-pointer"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Edit Expense</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
