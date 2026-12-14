import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, X } from 'lucide-react';
import { useSpendWise } from '../context/SpendWiseContext';
import RobotMascot from './RobotMascot';

export default function AssistantWidget() {
  const location = useLocation();
  const { aiInsights, budgetCoach } = useSpendWise();
  const [open, setOpen] = useState(false);

  // Hide widget on the Landing Page and AI Assistant page itself
  if (location.pathname === '/' || location.pathname === '/assistant') {
    return null;
  }

  return (
    <div className="fixed bottom-6 right-6 z-40 hidden lg:block">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="sw-surface mb-3 w-80 rounded-2xl p-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <RobotMascot size="mini" showRings={false} />
                <div>
                  <p className="font-display text-xs font-bold text-slate-900 dark:text-[#F5F4FF]">
                    Spendora Companion
                  </p>
                  <p className="text-[11px] text-[#51D6A5] font-medium">
                    Your AI companion is ready
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close companion preview"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-3 space-y-2 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600 dark:bg-[#101429] dark:text-[#A3A9C4]">
              <p className="font-medium text-slate-900 dark:text-[#F5F4FF]">
                {aiInsights?.summaryHeadline}
              </p>
              {budgetCoach?.hasBudget && (
                <p className="text-[11px]">{budgetCoach.headline}</p>
              )}
            </div>

            <Link
              to="/assistant"
              onClick={() => setOpen(false)}
              className="mt-3 inline-flex h-9 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#9567FF] to-[#548CFF] px-3 text-xs font-semibold text-white shadow-md shadow-violet-600/25 hover:brightness-110"
            >
              <span>Open AI Assistant</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        onClick={() => setOpen((v) => !v)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.96 }}
        aria-label="Toggle Spendora AI companion widget"
        className="sw-surface flex h-14 w-14 items-center justify-center rounded-full ring-2 ring-[#9567FF]/35 shadow-xl transition-shadow hover:ring-[#50D9E8]/60 cursor-pointer"
      >
        <RobotMascot size="mini" showRings={false} />
      </motion.button>
    </div>
  );
}
