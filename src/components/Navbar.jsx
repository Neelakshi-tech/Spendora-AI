import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Bell,
  Calendar,
  CheckCircle2,
  LayoutDashboard,
  Menu,
  Moon,
  Plus,
  Sparkles,
  Sun,
  Target,
  CalendarDays,
} from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useSpendWise } from '../context/SpendWiseContext';
import { formatCurrency, formatMonthLabel } from '../utils/formatters';

const MOBILE_NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/transactions', label: 'Spending', icon: ArrowLeftRight },
  { to: '/budgets', label: 'Plan', icon: Target },
  { to: '/assistant', label: 'AI Coach', icon: Sparkles },
  { to: '/student-life', label: 'Bills', icon: CalendarDays },
];

export default function Navbar({ onOpenSidebar, pageTitle }) {
  const {
    settings,
    toggleTheme,
    selectedMonth,
    setSelectedMonth,
    availableMonths,
    openAddExpenseModal,
    dashboardMetrics,
    anomalyReport,
    dismissAnomaly,
  } = useSpendWise();

  const [notifOpen, setNotifOpen] = useState(false);

  const initial = (settings.displayName || 'S').trim().charAt(0).toUpperCase();

  const notifications = useMemo(() => {
    const items = [];
    if (dashboardMetrics.monthlyBudget > 0 && dashboardMetrics.utilizationPct >= 75) {
      items.push({
        id: 'budget-alert',
        type: dashboardMetrics.utilizationPct > 100 ? 'danger' : 'warning',
        title: dashboardMetrics.warning.label,
        message: dashboardMetrics.warning.message,
        to: '/budgets',
      });
    }
    if (anomalyReport?.anomalies?.length > 0) {
      anomalyReport.anomalies.forEach((anom) => {
        items.push({
          id: anom.id,
          type: 'warning',
          title: anom.title,
          message: `${formatCurrency(anom.amount, settings.currency)} — ${anom.comparisonLabel}`,
          dismissible: true,
        });
      });
    }
    return items;
  }, [dashboardMetrics, anomalyReport, settings.currency]);

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-[#F5F0E6]/90 backdrop-blur-md dark:border-[#9567FF]/15 dark:bg-[#090B16]/85">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onOpenSidebar}
              aria-label="Open navigation menu"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-[#171D35] dark:text-slate-200 dark:hover:bg-[#202743] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link to="/" className="flex items-center gap-2 lg:hidden">
              <img
                src="/assets/logo-icon.svg"
                alt="Spendora AI"
                className="h-7 w-7"
                referrerPolicy="no-referrer"
              />
              <span className="font-display text-base font-bold text-slate-900 dark:text-[#F5F4FF] whitespace-nowrap">
                Spendora AI
              </span>
            </Link>

            <h1 className="hidden font-display text-lg font-semibold text-slate-900 dark:text-[#F5F4FF] lg:block truncate">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="relative hidden sm:flex items-center">
              <Calendar className="pointer-events-none absolute left-3 h-4 w-4 text-[#9567FF]" />
              <select
                aria-label="Select active month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="sw-input h-10 rounded-xl pl-9 pr-8 text-xs font-medium cursor-pointer"
              >
                {availableMonths.map((monthKey) => (
                  <option key={monthKey} value={monthKey}>
                    {formatMonthLabel(monthKey)}
                  </option>
                ))}
              </select>
            </div>

            {/* Functional Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifications"
                aria-expanded={notifOpen}
                className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:border-[#9567FF] hover:text-[#9567FF] dark:border-white/10 dark:bg-[#171D35] dark:text-slate-200 dark:hover:border-[#9567FF]/50 cursor-pointer"
              >
                <Bell className="h-[18px] w-[18px]" />
                {notifications.length > 0 && (
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#E879D4]" />
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.16 }}
                    className="sw-surface absolute right-0 mt-2 w-80 max-w-[88vw] rounded-2xl p-4 z-50"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <p className="font-display text-sm font-bold text-slate-900 dark:text-[#F5F4FF]">
                        Alerts
                      </p>
                      <span className="text-[11px] text-slate-500 dark:text-[#A3A9C4]">
                        {notifications.length}
                      </span>
                    </div>

                    {notifications.length === 0 ? (
                      <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-[#101429] dark:text-[#A3A9C4]">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#51D6A5]" />
                        <span>All clear — no alerts right now.</span>
                      </div>
                    ) : (
                      <div className="space-y-2.5 max-h-72 overflow-y-auto">
                        {notifications.map((n) => (
                          <div
                            key={n.id}
                            className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs dark:border-white/10 dark:bg-[#101429]"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2">
                                <AlertTriangle
                                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                                    n.type === 'danger' ? 'text-rose-500' : 'text-[#FFAA70]'
                                  }`}
                                />
                                <div>
                                  <p className="font-semibold text-slate-900 dark:text-[#F5F4FF]">
                                    {n.title}
                                  </p>
                                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-[#A3A9C4]">
                                    {n.message}
                                  </p>
                                </div>
                              </div>
                              {n.dismissible && (
                                <button
                                  type="button"
                                  onClick={() => dismissAnomaly(n.id)}
                                  className="text-[11px] font-semibold text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                                >
                                  Dismiss
                                </button>
                              )}
                            </div>
                            {n.to && (
                              <Link
                                to={n.to}
                                onClick={() => setNotifOpen(false)}
                                className="mt-2 inline-block text-[11px] font-semibold text-[#9567FF]"
                              >
                                Review in Budgets →
                              </Link>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${settings.theme === 'dark' ? 'light' : 'dark'} mode`}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:border-[#9567FF] dark:border-white/10 dark:bg-[#171D35] dark:text-slate-200 dark:hover:border-[#9567FF]/50 cursor-pointer"
            >
              {settings.theme === 'dark' ? (
                <Sun className="h-[18px] w-[18px] text-[#FFAA70]" />
              ) : (
                <Moon className="h-[18px] w-[18px] text-[#548CFF]" />
              )}
            </button>

            <button
              type="button"
              onClick={openAddExpenseModal}
              className="hidden sm:inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-[#9567FF] to-[#548CFF] px-4 text-xs font-semibold text-white shadow-md shadow-[#9567FF]/25 transition-all hover:brightness-110 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add Expense</span>
            </button>

            <NavLink
              to="/settings"
              title={`${settings.displayName} — Account settings`}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#9567FF] to-[#548CFF] font-display text-sm font-bold text-white shadow-sm ring-2 ring-[#9567FF]/25"
            >
              {initial}
            </NavLink>
          </div>
        </div>
      </header>

      {/* Mobile bottom navigation bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-[#9567FF]/20 dark:bg-[#101429]/95 lg:hidden"
      >
        <div className="grid h-14 grid-cols-5 items-center px-1">
          {MOBILE_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-medium transition-colors ${
                    isActive
                      ? 'text-[#9567FF] dark:text-[#50D9E8]'
                      : 'text-slate-500 dark:text-[#A3A9C4]'
                  }`
                }
              >
                <Icon className="h-[17px] w-[17px]" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>

      {/* Mobile Floating Add Expense Button */}
      <button
        type="button"
        onClick={openAddExpenseModal}
        aria-label="Add new expense"
        className="fixed bottom-[4.4rem] right-4 z-30 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#9567FF] to-[#548CFF] text-white shadow-lg shadow-[#9567FF]/35 transition-transform active:scale-95 sm:hidden"
      >
        <Plus className="h-6 w-6" />
      </button>
    </>
  );
}
