import { AnimatePresence, motion } from 'framer-motion';
import { Activity, AlertTriangle, X } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

export default function AnomalyBanner({ report, currency, onDismiss, showHealthyNote = false }) {
  if (!report) return null;

  if (!report.hasEnoughHistory) {
    if (!showHealthyNote) return null;
    return (
      <div className="sw-surface flex items-start gap-3 rounded-2xl p-4 sm:p-5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:bg-[#579BFF]/20 dark:text-[#579BFF]">
          <Activity className="h-4 w-4" />
        </div>
        <div>
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-[#F5F5FA]">
            Unusual Spending Detection
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-[#A3A9BD]">
            {report.message}
          </p>
        </div>
      </div>
    );
  }

  if (report.anomalies.length === 0) {
    if (!showHealthyNote) return null;
    return (
      <div className="sw-surface flex items-start gap-3 rounded-2xl p-4 sm:p-5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:bg-[#42D6A4]/20 dark:text-[#42D6A4]">
          <Activity className="h-4 w-4" />
        </div>
        <div>
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-[#F5F5FA]">
            Unusual Spending Detection
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-[#A3A9BD]">
            {report.message}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <AnimatePresence initial={false}>
        {report.anomalies.map((item) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, height: 0, marginBottom: 0 }}
            transition={{ duration: 0.18 }}
            className="flex items-start justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 dark:bg-amber-500/[0.08]"
          >
            <div className="flex items-start gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-600 dark:text-[#FFAD66]">
                <AlertTriangle className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F5F5FA]">
                    {item.title}
                  </h3>
                  <span className="font-mono-num text-xs font-bold text-amber-700 dark:text-[#FFAD66]">
                    {formatCurrency(item.amount, currency)}
                  </span>
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {item.explanation}
                </p>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-[#A3A9BD]">
                  {item.comparisonLabel} (baseline ~{formatCurrency(item.baselineAmount, currency)})
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onDismiss(item.id)}
              aria-label={`Dismiss alert: ${item.title}`}
              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-slate-600 hover:bg-black/5 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Dismiss</span>
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
