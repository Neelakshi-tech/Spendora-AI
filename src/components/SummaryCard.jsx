import { motion } from 'framer-motion';

const ACCENT_THEMES = {
  violet: {
    iconBg: 'bg-violet-500/15 text-violet-600 dark:bg-[#9567FF]/20 dark:text-[#9567FF]',
    glow: 'from-[#9567FF]/16 via-transparent to-transparent',
    stroke: '#9567FF',
  },
  mint: {
    iconBg: 'bg-emerald-500/15 text-emerald-600 dark:bg-[#51D6A5]/20 dark:text-[#51D6A5]',
    glow: 'from-[#51D6A5]/16 via-transparent to-transparent',
    stroke: '#51D6A5',
  },
  orange: {
    iconBg: 'bg-amber-500/15 text-amber-600 dark:bg-[#FFAA70]/20 dark:text-[#FFAA70]',
    glow: 'from-[#FFAA70]/16 via-transparent to-transparent',
    stroke: '#FFAA70',
  },
  blue: {
    iconBg: 'bg-sky-500/15 text-sky-600 dark:bg-[#548CFF]/20 dark:text-[#548CFF]',
    glow: 'from-[#548CFF]/16 via-transparent to-transparent',
    stroke: '#548CFF',
  },
};

export default function SummaryCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'violet',
  sparkline = false,
  progressPct = null,
}) {
  const theme = ACCENT_THEMES[accent] || ACCENT_THEMES.violet;

  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="sw-surface relative overflow-hidden rounded-2xl p-5 transition-colors"
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${theme.glow} opacity-80`}
      />

      <div className="relative flex items-start justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${theme.iconBg}`}
          >
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500 dark:text-[#A3A9BD] truncate">
              {title}
            </p>
            <p className="font-mono-num mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-[#F5F5FA] truncate">
              {value}
            </p>
          </div>
        </div>
      </div>

      <div className="relative mt-4 flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          {progressPct !== null ? (
            <div className="space-y-1.5">
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/10">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, Math.max(0, progressPct))}%` }}
                  transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                  className={`h-full rounded-full ${
                    progressPct > 100
                      ? 'bg-rose-500'
                      : progressPct >= 90
                        ? 'bg-amber-500'
                        : progressPct >= 75
                          ? 'bg-orange-400'
                          : 'bg-gradient-to-r from-[#FFAD66] to-[#EC78C7]'
                  }`}
                />
              </div>
              <p className="text-xs text-slate-500 dark:text-[#A3A9BD] truncate">{subtitle}</p>
            </div>
          ) : (
            <p className="text-xs font-medium text-slate-600 dark:text-[#A3A9BD] truncate">
              {subtitle}
            </p>
          )}
        </div>

        {sparkline && (
          <svg
            aria-hidden="true"
            viewBox="0 0 68 24"
            className="h-6 w-16 shrink-0 opacity-85"
            fill="none"
          >
            <path
              d="M2 20 C 12 20, 16 12, 26 14 C 36 16, 40 7, 50 9 C 56 10, 61 4, 66 2"
              stroke={theme.stroke}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
        )}
      </div>
    </motion.div>
  );
}
