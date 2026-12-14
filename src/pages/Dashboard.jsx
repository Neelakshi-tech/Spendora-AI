import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Calendar,
  History,
  Info,
  PiggyBank,
  Plus,
  Target,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useSpendWise } from '../context/SpendWiseContext';
import {
  getCategoryBreakdown,
  getSpendingTrendSeries,
} from '../services/expenseService';
import { formatCurrency, formatMonthLabel } from '../utils/formatters';
import SummaryCard from '../components/SummaryCard';
import { SpendingTrendChart } from '../components/SpendingChart';
import CategoryChart from '../components/CategoryChart';
import TransactionList from '../components/TransactionList';
import QuickAddCard from '../components/QuickAddCard';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import RobotMascot from '../components/RobotMascot';
import SmartExpenseInput from '../components/SmartExpenseInput';
import AnomalyBanner from '../components/AnomalyBanner';
import FamilySummaryCard from '../components/FamilySummaryCard';

export default function Dashboard() {
  const {
    expenses,
    categories,
    settings,
    selectedMonth,
    setSelectedMonth,
    availableMonths,
    dashboardMetrics,
    pocketMoneyPlan,
    hasDemoEntries,
    anomalyReport,
    dismissAnomaly,
    openEditExpenseModal,
    openAddExpenseModal,
    handleDeleteExpense,
  } = useSpendWise();

  const [chartRange, setChartRange] = useState('7d');
  const [confirmDeleteTx, setConfirmDeleteTx] = useState(null);

  const isDark = settings.theme === 'dark';

  const trendSeries = useMemo(
    () => getSpendingTrendSeries(expenses, chartRange),
    [expenses, chartRange]
  );

  const categoryData = useMemo(
    () => getCategoryBreakdown(expenses, categories, chartRange, selectedMonth),
    [expenses, categories, chartRange, selectedMonth]
  );

  const recentTransactions = useMemo(() => {
    return [...expenses]
      .sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || '').localeCompare(a.createdAt || ''))
      .slice(0, 5);
  }, [expenses]);

  const monthComparisonLabel = useMemo(() => {
    if (dashboardMetrics.monthChangePct === null) {
      return `${dashboardMetrics.transactionCountThisMonth} entries`;
    }
    const pct = Math.abs(dashboardMetrics.monthChangePct).toFixed(0);
    return dashboardMetrics.monthChangePct >= 0
      ? `+${pct}% vs last month`
      : `-${pct}% vs last month`;
  }, [dashboardMetrics]);

  const todayComparisonLabel = useMemo(() => {
    if (dashboardMetrics.todayChangePct === null) {
      return dashboardMetrics.todaysExpenses > 0 ? 'Logged today' : 'Nothing today';
    }
    const pct = Math.abs(dashboardMetrics.todayChangePct).toFixed(0);
    return dashboardMetrics.todayChangePct >= 0
      ? `+${pct}% vs yesterday`
      : `-${pct}% vs yesterday`;
  }, [dashboardMetrics]);

  const heroStatusLine = useMemo(() => {
    if (dashboardMetrics.effectiveAllowance <= 0) {
      return 'Set your monthly allowance to see your daily safe limit.';
    }
    if (dashboardMetrics.remainingBudget < 0) {
      return `Over allowance by ${formatCurrency(Math.abs(dashboardMetrics.remainingBudget), settings.currency)}`;
    }
    const daily =
      pocketMoneyPlan.dailyLimit !== null
        ? ` · Safe limit: ${formatCurrency(pocketMoneyPlan.dailyLimit, settings.currency)}/day`
        : '';
    return `${formatCurrency(dashboardMetrics.remainingBudget, settings.currency)} left in ${formatMonthLabel(selectedMonth)}${daily}`;
  }, [dashboardMetrics, pocketMoneyPlan.dailyLimit, selectedMonth, settings.currency]);

  const rangeLabelMap = {
    '7d': 'Last 7 Days',
    '30d': 'Last 30 Days',
    '3m': 'Last 3 Months',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      {hasDemoEntries && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#50D9E8]/25 bg-[#50D9E8]/10 px-4 py-2.5 text-xs text-slate-700 dark:text-[#F5F4FF]">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 shrink-0 text-cyan-600 dark:text-[#50D9E8]" />
            <span>Sample data loaded so you can explore right away.</span>
          </div>
          <Link
            to="/settings"
            className="font-semibold text-violet-700 hover:underline dark:text-[#50D9E8] whitespace-nowrap"
          >
            Clear in Settings →
          </Link>
        </div>
      )}

      {/* Calm Greeting Header */}
      <section className="sw-surface relative overflow-hidden rounded-3xl p-5 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[#9567FF]/15 blur-3xl"
        />

        <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <RobotMascot size="md" showRings={false} />
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-[#F5F4FF]">
                Hey {settings.displayName || 'there'}!
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-[#A3A9C4]">
                {heroStatusLine}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex items-center sm:hidden">
              <Calendar className="pointer-events-none absolute left-3 h-4 w-4 text-violet-500" />
              <select
                aria-label="Select month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="sw-input h-10 rounded-xl pl-9 pr-8 text-xs font-medium"
              >
                {availableMonths.map((monthKey) => (
                  <option key={monthKey} value={monthKey}>
                    {formatMonthLabel(monthKey)}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={openAddExpenseModal}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-[#9567FF] to-[#548CFF] px-4 text-xs font-semibold text-white shadow-md shadow-[#9567FF]/25 transition-all hover:brightness-110 whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add Expense</span>
            </button>
          </div>
        </div>
      </section>

      <AnomalyBanner
        report={anomalyReport}
        currency={settings.currency}
        onDismiss={dismissAnomaly}
      />

      {/* 4 Core KPIs */}
      <section aria-label="Financial overview" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Monthly Allowance"
          value={
            dashboardMetrics.effectiveAllowance > 0
              ? formatCurrency(dashboardMetrics.effectiveAllowance, settings.currency)
              : 'Not Set'
          }
          subtitle={
            dashboardMetrics.monthlyBudget > 0 ? 'Monthly target' : 'Set in Pocket Money'
          }
          icon={PiggyBank}
          accent="blue"
        />
        <SummaryCard
          title="Total Spent"
          value={formatCurrency(dashboardMetrics.totalSpentThisMonth, settings.currency)}
          subtitle={monthComparisonLabel}
          icon={Wallet}
          accent="violet"
          sparkline
        />
        <SummaryCard
          title="Remaining Balance"
          value={
            dashboardMetrics.effectiveAllowance > 0
              ? dashboardMetrics.remainingBudget >= 0
                ? formatCurrency(dashboardMetrics.remainingBudget, settings.currency)
                : `-${formatCurrency(Math.abs(dashboardMetrics.remainingBudget), settings.currency)}`
              : 'Not Set'
          }
          subtitle={dashboardMetrics.warning.label}
          icon={Target}
          accent="orange"
          progressPct={dashboardMetrics.effectiveAllowance > 0 ? dashboardMetrics.utilizationPct : 0}
        />
        <SummaryCard
          title="Today's Expenses"
          value={formatCurrency(dashboardMetrics.todaysExpenses, settings.currency)}
          subtitle={todayComparisonLabel}
          icon={TrendingUp}
          accent="mint"
          sparkline
        />
      </section>

      {/* Quick AI Entry */}
      <SmartExpenseInput />

      {/* Charts Row */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <SpendingTrendChart
            data={trendSeries}
            range={chartRange}
            onRangeChange={setChartRange}
            currency={settings.currency}
            isDark={isDark}
          />
        </div>
        <div className="xl:col-span-5">
          <CategoryChart
            breakdown={categoryData.breakdown}
            total={categoryData.total}
            currency={settings.currency}
            rangeLabel={rangeLabelMap[chartRange]}
          />
        </div>
      </section>

      {/* Recent Transactions + Quick Add */}
      <FamilySummaryCard expenses={expenses} selectedMonth={selectedMonth} currency={settings.currency} />

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="sw-surface rounded-2xl p-5 sm:p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200">
                <History className="h-4 w-4" />
              </div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-[#F5F5FA]">
                Recent Transactions
              </h2>
            </div>

            <Link
              to="/transactions"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-600 hover:text-violet-700 dark:text-violet-400 dark:hover:text-violet-300 whitespace-nowrap"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentTransactions.length === 0 ? (
            <EmptyState
              image="/assets/empty-wallet.svg"
              title="No expenses yet"
              description="Add your first expense to start tracking."
              actionLabel="Add First Expense"
              onAction={openAddExpenseModal}
            />
          ) : (
            <TransactionList
              transactions={recentTransactions}
              categories={categories}
              currency={settings.currency}
              onEdit={openEditExpenseModal}
              onDelete={setConfirmDeleteTx}
              compact
            />
          )}
        </div>

        <div className="lg:col-span-5">
          <QuickAddCard />
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(confirmDeleteTx)}
        title="Delete transaction?"
        message={
          confirmDeleteTx
            ? `Delete "${confirmDeleteTx.title}" (${formatCurrency(confirmDeleteTx.amount, settings.currency)})?`
            : ''
        }
        confirmLabel="Delete"
        onConfirm={() => {
          if (confirmDeleteTx) {
            handleDeleteExpense(confirmDeleteTx.id);
            setConfirmDeleteTx(null);
          }
        }}
        onCancel={() => setConfirmDeleteTx(null)}
      />
    </motion.div>
  );
}
