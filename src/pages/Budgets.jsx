import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  Edit3,
  Save,
  Sun,
  Target,
} from 'lucide-react';
import { useSpendWise } from '../context/SpendWiseContext';
import { getCategoryBreakdown } from '../services/expenseService';
import { getCategoryIconComponent } from '../utils/categoryIcons';
import { formatCurrency, formatMonthLabel, getCurrencyMeta } from '../utils/formatters';
import BudgetProgress from '../components/BudgetProgress';
import EmptyState from '../components/EmptyState';
import CanIAffordThis from '../components/CanIAffordThis';

export default function Budgets() {
  const {
    expenses,
    categories,
    categoryBudgets,
    settings,
    selectedMonth,
    dashboardMetrics,
    pocketMoneyPlan,
    handleSetMonthlyBudget,
    handleSetCategoryBudget,
  } = useSpendWise();

  const currencyMeta = getCurrencyMeta(settings.currency);
  const [monthlyInput, setMonthlyInput] = useState(String(settings.monthlyBudget || ''));
  const [monthlyError, setMonthlyError] = useState('');
  const [editingCategory, setEditingCategory] = useState(null);
  const [catBudgetInput, setCatBudgetInput] = useState('');

  useEffect(() => {
    setMonthlyInput(settings.monthlyBudget ? String(settings.monthlyBudget) : '');
  }, [settings.monthlyBudget]);

  const monthCategoryData = useMemo(
    () => getCategoryBreakdown(expenses, categories, 'month', selectedMonth),
    [expenses, categories, selectedMonth]
  );

  const spentByCategoryMap = useMemo(() => {
    const map = {};
    monthCategoryData.breakdown.forEach((b) => {
      map[b.name] = b.value;
    });
    return map;
  }, [monthCategoryData]);

  const handleSaveMonthly = (e) => {
    e.preventDefault();
    const num = Number(monthlyInput);
    if (monthlyInput === '' || Number.isNaN(num) || num <= 0) {
      setMonthlyError('Enter an amount greater than 0.');
      return;
    }
    setMonthlyError('');
    handleSetMonthlyBudget(num);
  };

  const startEditCategory = (catName) => {
    setEditingCategory(catName);
    setCatBudgetInput(categoryBudgets[catName] ? String(categoryBudgets[catName]) : '');
  };

  const saveCategoryLimit = (catName) => {
    const num = Number(catBudgetInput);
    if (catBudgetInput !== '' && (Number.isNaN(num) || num < 0)) {
      return;
    }
    handleSetCategoryBudget(catName, catBudgetInput === '' ? 0 : num);
    setEditingCategory(null);
  };

  const warning = dashboardMetrics.warning;

  const warningBannerClass =
    warning.level === 'exceeded'
      ? 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
      : 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-[#F5F4FF]">
          Pocket Money Planner
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-[#A3A9C4]">
          {formatMonthLabel(selectedMonth)} allowance &amp; category caps
        </p>
      </div>

      {/* Show alert banner only when close to or over limit */}
      {pocketMoneyPlan.effectiveAllowance > 0 && pocketMoneyPlan.utilizationPct >= 75 && (
        <div className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-xs ${warningBannerClass}`}>
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span className="font-semibold">{warning.label}</span>
          <span className="opacity-85">· {warning.message}</span>
        </div>
      )}

      {/* 4 Clean Summary Stats */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="sw-surface rounded-2xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-[#A3A9C4]">Monthly Allowance</p>
          <p className="font-mono-num mt-1.5 text-xl font-bold text-slate-900 dark:text-[#F5F4FF]">
            {pocketMoneyPlan.effectiveAllowance > 0
              ? formatCurrency(pocketMoneyPlan.effectiveAllowance, settings.currency)
              : 'Not Set'}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-[#A3A9C4]">
            {pocketMoneyPlan.extraIncome > 0
              ? `+${formatCurrency(pocketMoneyPlan.extraIncome, settings.currency)} extra added`
              : `${pocketMoneyPlan.daysInMonth} days this month`}
          </p>
        </div>

        <div className="sw-surface rounded-2xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-[#A3A9C4]">Spent</p>
          <p className="font-mono-num mt-1.5 text-xl font-bold text-[#9567FF]">
            {formatCurrency(pocketMoneyPlan.totalSpent, settings.currency)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-[#A3A9C4]">
            {pocketMoneyPlan.effectiveAllowance > 0
              ? `${pocketMoneyPlan.utilizationPct.toFixed(0)}% used`
              : 'This month'}
          </p>
        </div>

        <div className="sw-surface rounded-2xl p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-[#A3A9C4]">Remaining</p>
          <p
            className={`font-mono-num mt-1.5 text-xl font-bold ${
              pocketMoneyPlan.remainingAmount >= 0
                ? 'text-emerald-600 dark:text-[#51D6A5]'
                : 'text-rose-500'
            }`}
          >
            {pocketMoneyPlan.effectiveAllowance > 0
              ? pocketMoneyPlan.remainingAmount >= 0
                ? formatCurrency(pocketMoneyPlan.remainingAmount, settings.currency)
                : `-${formatCurrency(Math.abs(pocketMoneyPlan.remainingAmount), settings.currency)}`
              : '—'}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-[#A3A9C4]">
            {pocketMoneyPlan.daysRemaining} day{pocketMoneyPlan.daysRemaining === 1 ? '' : 's'} left
          </p>
        </div>

        <div className="sw-surface rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500 dark:text-[#A3A9C4]">Safe Daily Limit</p>
            <Sun className="h-4 w-4 text-[#FFAA70]" />
          </div>
          <p className="font-mono-num mt-1.5 text-xl font-bold text-slate-900 dark:text-[#F5F4FF]">
            {pocketMoneyPlan.dailyLimit !== null
              ? `${formatCurrency(pocketMoneyPlan.dailyLimit, settings.currency)}/day`
              : '—'}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-[#A3A9C4]">
            {pocketMoneyPlan.effectiveAllowance > 0
              ? `~${formatCurrency(pocketMoneyPlan.weeklyRemainingLimit, settings.currency)}/week`
              : 'Set allowance to calculate'}
          </p>
        </div>
      </section>

      {/* Progress & Allowance Setup */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="sw-surface rounded-2xl p-6 lg:col-span-7">
          {pocketMoneyPlan.effectiveAllowance <= 0 ? (
            <EmptyState
              image="/assets/empty-budget.svg"
              title="No allowance set"
              description="Enter your monthly pocket money on the right to calculate your safe daily limit."
            />
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-600 dark:bg-[#9567FF]/20 dark:text-[#9567FF]">
                    <Target className="h-4 w-4" />
                  </div>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-[#F5F4FF]">
                    Monthly Progress
                  </h3>
                </div>
                <span className="font-mono-num text-lg font-bold text-slate-900 dark:text-[#F5F4FF]">
                  {pocketMoneyPlan.utilizationPct.toFixed(0)}%
                </span>
              </div>

              <BudgetProgress
                title={formatMonthLabel(selectedMonth)}
                spent={pocketMoneyPlan.totalSpent}
                budget={pocketMoneyPlan.effectiveAllowance}
                currencyFormatter={(val) => formatCurrency(val, settings.currency)}
                color="#9567FF"
              />
            </div>
          )}
        </section>

        <section className="sw-surface rounded-2xl p-6 lg:col-span-5">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-[#F5F4FF]">
            {settings.monthlyBudget > 0 ? 'Update Allowance' : 'Set Monthly Allowance'}
          </h3>

          <form onSubmit={handleSaveMonthly} noValidate className="mt-4 space-y-3">
            <div>
              <label
                htmlFor="monthly-budget-input"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Amount ({currencyMeta.code})
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono-num text-sm font-semibold text-slate-500 dark:text-[#A3A9C4]">
                  {currencyMeta.symbol}
                </span>
                <input
                  id="monthly-budget-input"
                  type="number"
                  min="1"
                  step="1"
                  placeholder="6000"
                  value={monthlyInput}
                  onChange={(e) => {
                    setMonthlyInput(e.target.value);
                    if (monthlyError) setMonthlyError('');
                  }}
                  className="sw-input font-mono-num h-11 w-full rounded-xl pl-9 pr-4 text-sm font-semibold"
                />
              </div>
              {monthlyError && (
                <p className="mt-1 text-xs font-medium text-rose-500">{monthlyError}</p>
              )}
            </div>

            <button
              type="submit"
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#9567FF] to-[#548CFF] px-4 text-xs font-semibold text-white shadow-md shadow-[#9567FF]/25 hover:brightness-110 cursor-pointer"
            >
              <Save className="h-4 w-4" />
              <span>Save Allowance</span>
            </button>
          </form>
        </section>
      </div>

      {/* Can I Afford This? */}
      <CanIAffordThis />

      {/* Category Budgets */}
      <section className="sw-surface rounded-2xl p-6">
        <h3 className="font-display mb-4 text-base font-bold text-slate-900 dark:text-[#F5F4FF]">
          Category Limits
        </h3>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {categories.map((cat) => {
            const Icon = getCategoryIconComponent(cat.icon);
            const spent = spentByCategoryMap[cat.name] || 0;
            const limit = Number(categoryBudgets[cat.name] || 0);
            const isEditing = editingCategory === cat.name;

            return (
              <div
                key={cat.id}
                className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-white/[0.08] dark:bg-[#101429]"
              >
                <BudgetProgress
                  title={cat.name}
                  spent={spent}
                  budget={limit}
                  currencyFormatter={(val) => formatCurrency(val, settings.currency)}
                  color={cat.color}
                  icon={Icon}
                />

                <div className="mt-3 flex items-center justify-end gap-2">
                  {isEditing ? (
                    <div className="flex w-full items-center gap-2">
                      <input
                        type="number"
                        min="0"
                        step="1"
                        aria-label={`${cat.name} monthly limit`}
                        placeholder="0 to clear"
                        value={catBudgetInput}
                        onChange={(e) => setCatBudgetInput(e.target.value)}
                        className="sw-input font-mono-num h-9 flex-1 rounded-lg px-3 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => saveCategoryLimit(cat.name)}
                        className="h-9 rounded-lg bg-[#9567FF] px-3 text-xs font-semibold text-white hover:brightness-110 cursor-pointer"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingCategory(null)}
                        className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 dark:border-white/10 dark:text-slate-300 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startEditCategory(cat.name)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-600 hover:text-violet-700 dark:text-[#9567FF] dark:hover:text-[#50D9E8] cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>{limit > 0 ? 'Edit Limit' : 'Set Limit'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </motion.div>
  );
}
