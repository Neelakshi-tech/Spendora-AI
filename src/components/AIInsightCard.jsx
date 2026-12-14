import { motion } from 'framer-motion';
import { getCategoryIconComponent } from '../utils/categoryIcons';

export default function AIInsightCard({ insight, index = 0 }) {
  const Icon = getCategoryIconComponent(insight.icon);
  const accentColor = insight.color || '#8B5CF6';

  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay: Math.min(index * 0.05, 0.25), ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -2 }}
      className="sw-surface relative overflow-hidden rounded-2xl p-5 transition-colors"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full opacity-20 blur-2xl"
        style={{ backgroundColor: accentColor }}
      />

      <div className="relative flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: `${accentColor}22`, color: accentColor }}
          >
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-500 dark:text-[#A3A9BD]">
              {insight.title}
            </p>
            <p className="text-[11px] text-slate-400 dark:text-[#7B829B]">
              {insight.category}
            </p>
          </div>
        </div>
      </div>

      <p className="relative mt-3.5 text-sm font-medium leading-relaxed text-slate-900 dark:text-[#F5F5FA]">
        {insight.statement}
      </p>

      <div className="relative mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-3 text-xs dark:border-white/[0.07]">
        <span className="text-slate-500 dark:text-[#A3A9BD]">{insight.metricLabel}</span>
        <span className="font-mono-num font-semibold text-slate-900 dark:text-[#F5F5FA]">
          {insight.metricValue}
        </span>
      </div>
    </motion.article>
  );
}
