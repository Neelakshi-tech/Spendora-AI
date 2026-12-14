import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useSpendWise } from '../context/SpendWiseContext';

const TOAST_STYLES = {
  success: {
    icon: CheckCircle2,
    iconColor: 'text-emerald-500 dark:text-[#42D6A4]',
    border: 'border-emerald-500/25',
  },
  warning: {
    icon: AlertTriangle,
    iconColor: 'text-amber-500 dark:text-[#FFAD66]',
    border: 'border-amber-500/30',
  },
  error: {
    icon: XCircle,
    iconColor: 'text-rose-500',
    border: 'border-rose-500/30',
  },
  info: {
    icon: Info,
    iconColor: 'text-sky-500 dark:text-[#579BFF]',
    border: 'border-sky-500/25',
  },
};

export default function ToastContainer() {
  const { toasts, dismissToast } = useSpendWise();

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 top-4 z-[60] flex w-full max-w-sm flex-col gap-2.5 sm:right-6 sm:top-6"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const style = TOAST_STYLES[toast.type] || TOAST_STYLES.info;
          const Icon = style.icon;

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.96 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className={`pointer-events-auto flex items-start gap-3 rounded-2xl border bg-white/95 p-3.5 shadow-xl backdrop-blur-md dark:bg-[#1B2033]/95 ${style.border}`}
            >
              <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${style.iconColor}`} />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-900 dark:text-[#F5F5FA]">
                  {toast.title}
                </p>
                {toast.message && (
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-[#A3A9BD]">
                    {toast.message}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
