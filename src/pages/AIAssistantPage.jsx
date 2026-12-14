import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarClock, Target, Wallet } from 'lucide-react';
import { useSpendWise } from '../context/SpendWiseContext';
import { formatCurrency, formatMonthLabel } from '../utils/formatters';
import AIAssistant from '../components/AIAssistant';
import SmartExpenseInput from '../components/SmartExpenseInput';
import RobotMascot from '../components/RobotMascot';

export default function AIAssistantPage() {
  const {
    settings,
    selectedMonth,
    dashboardMetrics,
    pocketMoneyPlan,
    aiInsights,
  } = useSpendWise();

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Main AI Coach Chat */}
        <div className="xl:col-span-8">
          <AIAssistant />
        </div>

        {/* Compact Pocket Money Snapshot */}
        <aside className="space-y-5 xl:col-span-4">
          <div className="sw-surface rounded-2xl p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-cyan-600 dark:text-[#50D9E8]">
                  {formatMonthLabel(selectedMonth)}
                </p>
                <h3 className="font-display mt-0.5 text-base font-bold text-slate-900 dark:text-[#F5F4FF]">
                  Your Snapshot
                </h3>
              </div>
              <RobotMascot size="sm" showRings={false} />
            </div>

            <div className="mt-4 space-y-3 border-t border-slate-200/70 pt-4 text-sm dark:border-white/10">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs text-slate-500 dark:text-[#A3A9C4]">
                  <Wallet className="h-4 w-4 text-[#9567FF]" />
                  Spent
                </span>
                <span className="font-mono-num text-sm font-bold text-slate-900 dark:text-[#F5F4FF]">
                  {formatCurrency(dashboardMetrics.totalSpentThisMonth, settings.currency)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs text-slate-500 dark:text-[#A3A9C4]">
                  <Target className="h-4 w-4 text-[#51D6A5]" />
                  Remaining
                </span>
                <span className="font-mono-num text-sm font-bold text-slate-900 dark:text-[#F5F4FF]">
                  {dashboardMetrics.effectiveAllowance > 0
                    ? formatCurrency(dashboardMetrics.remainingBudget, settings.currency)
                    : 'Not Set'}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs text-slate-500 dark:text-[#A3A9C4]">
                  <CalendarClock className="h-4 w-4 text-[#50D9E8]" />
                  Daily Limit
                </span>
                <span className="font-mono-num text-sm font-bold text-violet-600 dark:text-[#50D9E8]">
                  {pocketMoneyPlan.dailyLimit !== null
                    ? `${formatCurrency(pocketMoneyPlan.dailyLimit, settings.currency)}/day`
                    : 'Not Set'}
                </span>
              </div>

              <p className="rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600 dark:bg-[#101429] dark:text-[#A3A9C4]">
                {aiInsights.summaryHeadline}
              </p>
            </div>

            <div className="mt-4 flex items-center justify-between text-xs font-semibold">
              <Link
                to="/budgets"
                className="inline-flex items-center gap-1 text-violet-600 hover:text-violet-700 dark:text-[#9567FF]"
              >
                <span>Pocket Money</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/insights"
                className="inline-flex items-center gap-1 text-cyan-600 hover:text-cyan-700 dark:text-[#50D9E8]"
              >
                <span>Insights</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </aside>
      </div>

      {/* Quick AI Entry */}
      <SmartExpenseInput />
    </motion.div>
  );
}
