import { Link } from 'react-router-dom';
import { ArrowRight, Compass, Lightbulb } from 'lucide-react';
import { motion } from 'framer-motion';

export default function BudgetCoach({ coach, compact = false }) {
  if (!coach) return null;

  const statusTextColor =
    coach.statusBadge === 'Over Target'
      ? 'text-rose-500'
      : coach.statusBadge === 'Watch Pace'
        ? 'text-amber-500 dark:text-[#FFAA70]'
        : coach.statusBadge === 'Budget Setup Needed'
          ? 'text-sky-500 dark:text-[#548CFF]'
          : 'text-emerald-600 dark:text-[#51D6A5]';

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="sw-surface relative overflow-hidden rounded-2xl p-5 sm:p-6"
    >
      <div className="relative flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:bg-[#51D6A5]/20 dark:text-[#51D6A5]">
            <Compass className="h-4 w-4" />
          </div>
          <div className="flex items-center gap-2">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-[#F5F4FF]">
              Budget Coach
            </h2>
            <span className={`text-xs font-semibold ${statusTextColor}`}>
              · {coach.statusBadge}
            </span>
          </div>
        </div>

        <Link
          to="/budgets"
          className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 hover:text-violet-700 dark:text-[#9567FF] dark:hover:text-[#50D9E8] whitespace-nowrap"
        >
          <span>Planner</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <p className="relative mt-3.5 text-sm font-medium text-slate-900 dark:text-[#F5F4FF]">
        {coach.headline}
      </p>

      {!compact && coach.suggestion && (
        <div className="relative mt-3.5 flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-[#101429]">
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-500 dark:text-[#FFAA70]" />
          <p className="text-xs leading-relaxed text-slate-700 dark:text-[#F5F4FF]/90">
            {coach.suggestion.text}
          </p>
        </div>
      )}
    </motion.section>
  );
}
