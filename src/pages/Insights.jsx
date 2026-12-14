import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  CalendarClock,
  Flame,
  Layers,
  Loader2,
  Repeat,
  RotateCcw,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSpendWise } from '../context/SpendWiseContext';
import { calculateInsights } from '../services/expenseService';
import { requestGeminiInsightsCommentary } from '../services/aiService';
import { getCategoryIconComponent } from '../utils/categoryIcons';
import {
  formatCompactCurrency,
  formatCurrency,
  formatDateReadable,
  formatMonthLabel,
  getPreviousMonthKey,
} from '../utils/formatters';
import EmptyState from '../components/EmptyState';
import AIInsightCard from '../components/AIInsightCard';
import BudgetCoach from '../components/BudgetCoach';
import AnomalyBanner from '../components/AnomalyBanner';
import RobotMascot from '../components/RobotMascot';

function ComparisonTooltip({ active, payload, currency }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0]?.payload;
  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 px-3.5 py-2.5 shadow-xl dark:border-white/15 dark:bg-[#101429]/95">
      <p className="text-xs font-medium text-slate-500 dark:text-[#A3A9C4]">{item.name}</p>
      <p className="font-mono-num mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
        {formatCurrency(item.total, currency)}
      </p>
    </div>
  );
}

export default function Insights() {
  const {
    expenses,
    categories,
    categoryBudgets,
    settings,
    selectedMonth,
    aiInsights,
    budgetCoach,
    anomalyReport,
    aiServerStatus,
    dismissAnomaly,
    resetDismissedAnomalies,
    openAddExpenseModal,
  } = useSpendWise();

  const isDark = settings.theme === 'dark';

  const insights = useMemo(
    () =>
      calculateInsights(
        expenses,
        settings.monthlyBudget,
        categoryBudgets,
        categories,
        selectedMonth
      ),
    [expenses, settings.monthlyBudget, categoryBudgets, categories, selectedMonth]
  );

  const [geminiSummary, setGeminiSummary] = useState(null);
  const [loadingGemini, setLoadingGemini] = useState(false);
  const [geminiError, setGeminiError] = useState('');

  useEffect(() => {
    setGeminiSummary(null);
    setGeminiError('');
  }, [selectedMonth, expenses.length]);

  const handleGenerateGeminiCommentary = async () => {
    if (!insights.hasData) return;
    setLoadingGemini(true);
    setGeminiError('');
    try {
      const payload = {
        activeMonth: formatMonthLabel(selectedMonth),
        currentMonthTotal: insights.currentMonthTotal,
        previousMonthTotal: insights.previousMonthTotal,
        monthPctChange: insights.monthPctChange,
        highestCategory: insights.highestCategory
          ? {
              name: insights.highestCategory.name,
              spent: insights.highestCategory.spent,
              sharePct: Number(insights.highestCategory.sharePct.toFixed(1)),
            }
          : null,
        averageDailySpending: Number(insights.averageDailySpending.toFixed(2)),
        activeDaysCount: insights.activeDaysCount,
        topCategories: insights.categoryAnalysis.slice(0, 5).map((c) => ({
          name: c.name,
          spent: c.spent,
          sharePct: Number(c.sharePct.toFixed(1)),
        })),
      };
      const res = await requestGeminiInsightsCommentary(payload, settings.currency);
      setGeminiSummary(res);
    } catch (err) {
      setGeminiError(err?.message || 'Unable to fetch Gemini insights commentary.');
    } finally {
      setLoadingGemini(false);
    }
  };

  if (!insights.hasData) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-[#F5F5FA]">
            Insights
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-[#A3A9BD]">
            Real spending analytics computed directly from your recorded expenses.
          </p>
        </div>

        <AnomalyBanner
          report={anomalyReport}
          currency={settings.currency}
          onDismiss={dismissAnomaly}
          showHealthyNote
        />

        <EmptyState
          image="/assets/empty-wallet.svg"
          title="Not enough data for insights yet"
          description="Add a few transactions across categories to uncover your highest spending areas, daily averages, and monthly comparisons."
          actionLabel="Add Expense"
          onAction={openAddExpenseModal}
        />
      </motion.div>
    );
  }

  const prevMonthKey = getPreviousMonthKey(selectedMonth);
  const comparisonChartData = [
    {
      name: formatMonthLabel(prevMonthKey),
      total: insights.previousMonthTotal,
      color: '#579BFF',
    },
    {
      name: formatMonthLabel(selectedMonth),
      total: insights.currentMonthTotal,
      color: '#8B5CF6',
    },
  ];

  const hasDismissedAnomalies =
    anomalyReport.allAnomaliesCount > anomalyReport.anomalies.length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-[#F5F5FA]">
            Spending Insights
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-[#A3A9BD]">
            {insights.usingAllTimeFallback ? 'All-time summary' : formatMonthLabel(selectedMonth)}
          </p>
        </div>

        <Link
          to="/assistant"
          className="inline-flex h-10 items-center gap-2 self-start rounded-xl bg-gradient-to-r from-violet-600 to-cyan-600 px-4 text-xs font-semibold text-white shadow-md shadow-violet-600/25 hover:brightness-110 whitespace-nowrap"
        >
          <Sparkles className="h-4 w-4" />
          <span>Ask AI Coach</span>
        </Link>
      </div>

      {/* Your Money, Decoded */}
      <section className="space-y-4">
        <div className="sw-surface relative flex flex-col justify-between gap-4 overflow-hidden rounded-2xl p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="flex items-start gap-4">
            <RobotMascot size="md" showRings={false} />
            <div className="space-y-2">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-[#F5F4FF]">
                Your Money, Decoded
              </h3>
              <p className="text-sm text-slate-600 dark:text-[#A3A9C4]">
                {geminiSummary?.summaryHeadline || aiInsights.summaryHeadline}
              </p>
              {geminiSummary?.takeaways?.length > 0 && (
                <ul className="space-y-1 text-xs text-slate-600 dark:text-[#A3A9C4] list-disc pl-4">
                  {geminiSummary.takeaways.map((tip, i) => (
                    <li key={i}>{tip}</li>
                  ))}
                </ul>
              )}
              {aiServerStatus?.configured && (
                <button
                  type="button"
                  onClick={handleGenerateGeminiCommentary}
                  disabled={loadingGemini}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#9567FF]/15 px-3 text-xs font-semibold text-violet-700 hover:bg-[#9567FF] hover:text-white dark:text-[#50D9E8] dark:hover:bg-[#50D9E8] dark:hover:text-[#090B16] cursor-pointer disabled:opacity-50"
                >
                  {loadingGemini ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Thinking...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>{geminiSummary ? 'Refresh Summary' : 'AI Summary'}</span>
                    </>
                  )}
                </button>
              )}
              {geminiError && (
                <p className="text-xs text-rose-500">{geminiError}</p>
              )}
            </div>
          </div>
          <img
            src="/assets/ai-insights-banner.svg"
            alt="Decoded spending charts illustration"
            className="hidden h-20 w-auto shrink-0 md:block"
            referrerPolicy="no-referrer"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {aiInsights.insights.map((item, idx) => (
            <AIInsightCard key={item.id} insight={item} index={idx} />
          ))}
        </div>
      </section>

      {/* Smart Budget Coach + Unusual Spending Detection */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <BudgetCoach coach={budgetCoach} />
        </div>
        <div className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-[#F5F5FA]">
              Unusual Spending Detection
            </h3>
            {hasDismissedAnomalies && (
              <button
                type="button"
                onClick={resetDismissedAnomalies}
                className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 hover:text-violet-700 dark:text-violet-400 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Restore dismissed alerts</span>
              </button>
            )}
          </div>
          <AnomalyBanner
            report={anomalyReport}
            currency={settings.currency}
            onDismiss={dismissAnomaly}
            showHealthyNote
          />
        </div>
      </section>

      {/* Top 4 Insight Highlights */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="sw-surface rounded-2xl p-5">
          <div className="flex items-center gap-2.5 text-violet-600 dark:text-violet-400">
            <Award className="h-5 w-5" />
            <span className="text-xs font-semibold">Highest Spending Category</span>
          </div>
          {insights.highestCategory ? (
            <>
              <p className="font-display mt-3 text-xl font-bold text-slate-900 dark:text-[#F5F5FA]">
                {insights.highestCategory.name}
              </p>
              <p className="font-mono-num mt-1 text-sm font-semibold text-slate-600 dark:text-[#A3A9BD]">
                {formatCurrency(insights.highestCategory.spent, settings.currency)} ·{' '}
                {insights.highestCategory.sharePct.toFixed(0)}% of spend
              </p>
            </>
          ) : (
            <p className="mt-3 text-sm text-slate-500">No data</p>
          )}
        </div>

        <div className="sw-surface rounded-2xl p-5">
          <div className="flex items-center gap-2.5 text-pink-600 dark:text-[#EC78C7]">
            <Flame className="h-5 w-5" />
            <span className="text-xs font-semibold">Highest Individual Expense</span>
          </div>
          {insights.highestExpense ? (
            <>
              <p className="font-mono-num mt-3 text-xl font-bold text-slate-900 dark:text-[#F5F5FA]">
                {formatCurrency(insights.highestExpense.amount, settings.currency)}
              </p>
              <p className="mt-1 truncate text-sm text-slate-600 dark:text-[#A3A9BD]">
                {insights.highestExpense.title} · {insights.highestExpense.category}
              </p>
            </>
          ) : (
            <p className="mt-3 text-sm text-slate-500">No data</p>
          )}
        </div>

        <div className="sw-surface rounded-2xl p-5">
          <div className="flex items-center gap-2.5 text-emerald-600 dark:text-[#42D6A4]">
            <CalendarClock className="h-5 w-5" />
            <span className="text-xs font-semibold">Average Daily Spending</span>
          </div>
          <p className="font-mono-num mt-3 text-xl font-bold text-slate-900 dark:text-[#F5F5FA]">
            {formatCurrency(insights.averageDailySpending, settings.currency)}
          </p>
          <p className="mt-1 text-sm text-slate-600 dark:text-[#A3A9BD]">
            Across {insights.activeDaysCount} active spending day
            {insights.activeDaysCount === 1 ? '' : 's'}
          </p>
        </div>

        <div className="sw-surface rounded-2xl p-5">
          <div className="flex items-center gap-2.5 text-amber-600 dark:text-[#FFAD66]">
            <Layers className="h-5 w-5" />
            <span className="text-xs font-semibold">Most Expensive Day</span>
          </div>
          {insights.mostExpensiveDay ? (
            <>
              <p className="font-mono-num mt-3 text-xl font-bold text-slate-900 dark:text-[#F5F5FA]">
                {formatCurrency(insights.mostExpensiveDay.total, settings.currency)}
              </p>
              <p className="mt-1 text-sm text-slate-600 dark:text-[#A3A9BD]">
                {formatDateReadable(insights.mostExpensiveDay.date)}
              </p>
            </>
          ) : (
            <p className="mt-3 text-sm text-slate-500">No data</p>
          )}
        </div>
      </section>

      {/* Monthly Comparison + Recurring Summary */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="sw-surface rounded-2xl p-6 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-[#F5F5FA]">
                Monthly Spending Comparison
              </h3>
              <p className="text-xs text-slate-500 dark:text-[#A3A9BD]">
                {formatMonthLabel(prevMonthKey)} vs {formatMonthLabel(selectedMonth)}
              </p>
            </div>

            {insights.monthPctChange !== null ? (
              <div
                className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                  insights.monthDelta > 0
                    ? 'text-rose-500'
                    : 'text-emerald-600 dark:text-[#42D6A4]'
                }`}
              >
                {insights.monthDelta > 0 ? (
                  <TrendingUp className="h-4 w-4" />
                ) : (
                  <TrendingDown className="h-4 w-4" />
                )}
                <span>
                  {insights.monthDelta > 0 ? '+' : ''}
                  {insights.monthPctChange.toFixed(1)}% ({insights.monthDelta > 0 ? '+' : '-'}
                  {formatCurrency(Math.abs(insights.monthDelta), settings.currency)})
                </span>
              </div>
            ) : (
              <span className="text-xs text-slate-500 dark:text-[#A3A9BD]">
                No expenses recorded in {formatMonthLabel(prevMonthKey)}
              </span>
            )}
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={comparisonChartData}
                margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="4 4"
                  vertical={false}
                  stroke={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.07)'}
                />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: isDark ? '#A3A9BD' : '#5A627A', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatCompactCurrency(v, settings.currency)}
                  tick={{ fill: isDark ? '#A3A9BD' : '#5A627A', fontSize: 11 }}
                />
                <Tooltip content={<ComparisonTooltip currency={settings.currency} />} />
                <Bar dataKey="total" radius={[10, 10, 2, 2]} maxBarSize={68}>
                  {comparisonChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="sw-surface flex flex-col justify-between rounded-2xl p-6 lg:col-span-5">
          <div>
            <div className="flex items-center gap-2.5 text-violet-600 dark:text-violet-400">
              <Repeat className="h-5 w-5" />
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-[#F5F5FA]">
                Recurring Bills
              </h3>
            </div>

            {insights.recurringItems.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-slate-300 p-5 text-center dark:border-white/15">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  No recurring expenses flagged
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-[#A3A9BD]">
                  Toggle &ldquo;Mark as recurring&rdquo; when adding subscriptions or monthly bills.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-2.5">
                {insights.recurringItems.slice(0, 4).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-[#101429]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-[#F5F5FA]">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-[#A3A9BD]">
                        {item.category} · {item.recurringFrequency || 'monthly'}
                      </p>
                    </div>
                    <span className="font-mono-num text-xs font-bold text-slate-900 dark:text-[#F5F5FA]">
                      {formatCurrency(item.amount, settings.currency)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-slate-200/70 pt-4 dark:border-white/10">
            <span className="text-xs text-slate-500 dark:text-[#A3A9BD]">
              {insights.recurringItems.length} recurring item
              {insights.recurringItems.length === 1 ? '' : 's'}
            </span>
            <span className="font-mono-num text-sm font-bold text-violet-600 dark:text-violet-400">
              {formatCurrency(insights.recurringMonthlyTotal, settings.currency)}
            </span>
          </div>
        </div>
      </section>

      {/* Category-Wise Spending */}
      <section className="sw-surface rounded-2xl p-6">
        <h3 className="font-display text-base font-bold text-slate-900 dark:text-[#F5F5FA]">
          Category Breakdown
        </h3>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200/80 text-xs text-slate-500 dark:border-white/10 dark:text-[#A3A9BD]">
                <th className="pb-3 font-semibold">Category</th>
                <th className="pb-3 font-semibold">Transactions</th>
                <th className="pb-3 font-semibold">Share of Spend</th>
                <th className="pb-3 text-right font-semibold">Amount Spent</th>
                <th className="pb-3 text-right font-semibold">Category Limit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60 dark:divide-white/[0.06]">
              {insights.categoryAnalysis.map((row) => {
                const Icon = getCategoryIconComponent(row.icon);
                return (
                  <tr key={row.name} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02]">
                    <td className="py-3.5 pr-4">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="flex h-8 w-8 items-center justify-center rounded-lg"
                          style={{ backgroundColor: `${row.color}20`, color: row.color }}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <span className="font-medium text-slate-900 dark:text-[#F5F5FA]">
                          {row.name}
                        </span>
                      </div>
                    </td>
                    <td className="font-mono-num py-3.5 pr-4 text-slate-600 dark:text-[#A3A9BD]">
                      {row.count}
                    </td>
                    <td className="py-3.5 pr-4">
                      <div className="flex items-center gap-2.5">
                        <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.min(100, row.sharePct)}%`,
                              backgroundColor: row.color,
                            }}
                          />
                        </div>
                        <span className="font-mono-num text-xs font-semibold text-slate-700 dark:text-slate-200">
                          {row.sharePct.toFixed(1)}%
                        </span>
                      </div>
                    </td>
                    <td className="font-mono-num py-3.5 text-right font-semibold text-slate-900 dark:text-[#F5F5FA]">
                      {formatCurrency(row.spent, settings.currency)}
                    </td>
                    <td className="font-mono-num py-3.5 text-right text-slate-500 dark:text-[#A3A9BD]">
                      {row.budget > 0
                        ? `${formatCurrency(row.budget, settings.currency)} (${row.budgetPct.toFixed(0)}%)`
                        : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </motion.div>
  );
}
