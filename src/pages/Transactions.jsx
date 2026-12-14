import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  Plus,
  Repeat,
  Search,
  X,
} from 'lucide-react';
import { useSpendWise } from '../context/SpendWiseContext';
import { useFilteredTransactions } from '../hooks/useFilteredTransactions';
import { exportTransactionsToCSV, formatCurrency } from '../utils/formatters';
import TransactionList from '../components/TransactionList';
import TransactionDetailsModal from '../components/TransactionDetailsModal';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';

const PAGE_SIZE = 10;

export default function Transactions() {
  const {
    expenses,
    categories,
    settings,
    selectedMonth,
    openAddExpenseModal,
    openEditExpenseModal,
    handleDeleteExpense,
    handleLogRecurringCopy,
    addToast,
  } = useSpendWise();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [transactionType, setTransactionType] = useState('all');
  const [dateRange, setDateRange] = useState('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);

  const [viewingTx, setViewingTx] = useState(null);
  const [confirmDeleteTx, setConfirmDeleteTx] = useState(null);

  const filtered = useFilteredTransactions(expenses, {
    search,
    category,
    transactionType,
    dateRange,
    customStart,
    customEnd,
    sortBy,
    selectedMonth,
  });

  useEffect(() => {
    setPage(1);
  }, [search, category, transactionType, dateRange, customStart, customEnd, sortBy, selectedMonth]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const filteredExpenseTotal = useMemo(
    () =>
      filtered
        .filter((tx) => (tx.transactionType || 'expense') !== 'income')
        .reduce((sum, tx) => sum + Number(tx.amount || 0), 0),
    [filtered]
  );

  const filteredIncomeTotal = useMemo(
    () =>
      filtered
        .filter((tx) => tx.transactionType === 'income')
        .reduce((sum, tx) => sum + Number(tx.amount || 0), 0),
    [filtered]
  );

  const recurringTemplates = useMemo(
    () => expenses.filter((tx) => tx.isRecurring),
    [expenses]
  );

  const hasActiveFilters =
    search.trim() !== '' ||
    category !== 'all' ||
    transactionType !== 'all' ||
    dateRange !== 'all';

  const resetFilters = () => {
    setSearch('');
    setCategory('all');
    setTransactionType('all');
    setDateRange('all');
    setCustomStart('');
    setCustomEnd('');
    setSortBy('newest');
  };

  const handleExportCSV = () => {
    if (filtered.length === 0) {
      addToast({
        type: 'warning',
        title: 'Nothing to export',
        message: 'Add or broaden filters so at least one transaction is included.',
      });
      return;
    }
    exportTransactionsToCSV(filtered, settings.currency);
    addToast({
      type: 'success',
      title: 'CSV exported',
      message: `${filtered.length} transaction${filtered.length === 1 ? '' : 's'} downloaded.`,
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      {/* Header Actions */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-[#F5F5FA]">
            Transactions
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-[#A3A9BD]">
            Search, filter, or export your transactions
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-white/10 dark:bg-[#1B2033] dark:text-slate-200 dark:hover:bg-[#222840] cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={openAddExpenseModal}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 text-xs font-semibold text-white shadow-md shadow-violet-600/25 transition-all hover:brightness-110 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Expense</span>
          </button>
        </div>
      </div>

      {/* Recurring Bills Quick-Log */}
      {recurringTemplates.length > 0 && (
        <section className="sw-surface rounded-2xl p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2">
            <Repeat className="h-4 w-4 text-violet-500" />
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-[#F5F5FA]">
              Recurring Bills
            </h3>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {recurringTemplates.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 dark:border-white/10 dark:bg-[#131726]"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-900 dark:text-[#F5F5FA]">
                    {item.title}
                  </p>
                  <p className="font-mono-num text-xs text-slate-500 dark:text-[#A3A9BD]">
                    {formatCurrency(item.amount, settings.currency)} · {item.recurringFrequency || 'monthly'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleLogRecurringCopy(item)}
                  className="h-8 shrink-0 rounded-lg bg-violet-600/15 px-2.5 text-xs font-semibold text-violet-700 transition-colors hover:bg-violet-600 hover:text-white dark:bg-violet-500/20 dark:text-violet-300 dark:hover:bg-violet-500 dark:hover:text-white cursor-pointer"
                >
                  Log Today
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Search & Filters */}
      <section className="sw-surface rounded-2xl p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-3">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <label htmlFor="tx-search" className="sr-only">
              Search transactions
            </label>
            <input
              id="tx-search"
              type="search"
              placeholder="Search title, notes, category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="sw-input h-10 w-full rounded-xl pl-10 pr-3.5 text-sm"
            />
          </div>

          <div className="relative md:col-span-3">
            <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <label htmlFor="tx-category-filter" className="sr-only">
              Filter by category
            </label>
            <select
              id="tx-category-filter"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="sw-input h-10 w-full rounded-xl pl-9 pr-3 text-sm cursor-pointer"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="tx-type-filter" className="sr-only">
              Filter by transaction type
            </label>
            <select
              id="tx-type-filter"
              value={transactionType}
              onChange={(e) => setTransactionType(e.target.value)}
              className="sw-input h-10 w-full rounded-xl px-3 text-sm cursor-pointer"
            >
              <option value="all">All Types</option>
              <option value="expense">Expenses</option>
              <option value="income">Allowance / Income</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="tx-date-filter" className="sr-only">
              Filter by date range
            </label>
            <select
              id="tx-date-filter"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="sw-input h-10 w-full rounded-xl px-3 text-sm cursor-pointer"
            >
              <option value="all">All Dates</option>
              <option value="today">Today</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="month">Selected Month</option>
              <option value="custom">Custom Range</option>
            </select>
          </div>

          <div className="relative md:col-span-2">
            <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <label htmlFor="tx-sort" className="sr-only">
              Sort transactions
            </label>
            <select
              id="tx-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="sw-input h-10 w-full rounded-xl pl-9 pr-3 text-sm cursor-pointer"
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="highest">Highest</option>
              <option value="lowest">Lowest</option>
            </select>
          </div>
        </div>

        {dateRange === 'custom' && (
          <div className="mt-3 grid grid-cols-1 gap-3 border-t border-slate-200/70 pt-3 dark:border-white/10 sm:grid-cols-2">
            <div>
              <label
                htmlFor="custom-start"
                className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#A3A9BD]"
              >
                From Date
              </label>
              <input
                id="custom-start"
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="sw-input h-10 w-full rounded-xl px-3 text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="custom-end"
                className="mb-1 block text-xs font-medium text-slate-500 dark:text-[#A3A9BD]"
              >
                To Date
              </label>
              <input
                id="custom-end"
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="sw-input h-10 w-full rounded-xl px-3 text-sm"
              />
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-3 text-xs text-slate-500 dark:border-white/10 dark:text-[#A3A9BD]">
          <span>
            Showing <strong className="text-slate-900 dark:text-white">{filtered.length}</strong>{' '}
            transaction{filtered.length === 1 ? '' : 's'} · Spent{' '}
            <strong className="font-mono-num text-rose-600 dark:text-rose-400">
              {formatCurrency(filteredExpenseTotal, settings.currency)}
            </strong>
            {filteredIncomeTotal > 0 && (
              <>
                {' '}
                · Allowance Added{' '}
                <strong className="font-mono-num text-emerald-600 dark:text-[#51D6A5]">
                  +{formatCurrency(filteredIncomeTotal, settings.currency)}
                </strong>
              </>
            )}
          </span>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-semibold text-violet-600 hover:text-violet-700 dark:text-violet-400 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              <span>Clear Filters</span>
            </button>
          )}
        </div>
      </section>

      {/* Results */}
      {expenses.length === 0 ? (
        <EmptyState
          image="/assets/empty-wallet.svg"
          title="Your transaction history is empty"
          description="Log your first expense to track daily spending, filter by category, or export CSV reports."
          actionLabel="Add First Expense"
          onAction={openAddExpenseModal}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          image="/assets/empty-search.svg"
          title="No matching transactions found"
          description="Try adjusting your search keywords, category selection, or date filter."
          actionLabel="Reset All Filters"
          onAction={resetFilters}
        />
      ) : (
        <section className="sw-surface rounded-2xl p-5 sm:p-6">
          <TransactionList
            transactions={paginated}
            categories={categories}
            currency={settings.currency}
            onView={setViewingTx}
            onEdit={openEditExpenseModal}
            onDelete={setConfirmDeleteTx}
          />

          {totalPages > 1 && (
            <div className="mt-5 flex items-center justify-between border-t border-slate-200/70 pt-4 dark:border-white/10">
              <p className="text-xs text-slate-500 dark:text-[#A3A9BD]">
                Page <span className="font-mono-num font-semibold">{page}</span> of{' '}
                <span className="font-mono-num font-semibold">{totalPages}</span>
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5 cursor-pointer disabled:cursor-not-allowed"
                >
                  <span>Next</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      <TransactionDetailsModal
        expense={viewingTx}
        categories={categories}
        currency={settings.currency}
        onClose={() => setViewingTx(null)}
        onEdit={openEditExpenseModal}
        onDelete={setConfirmDeleteTx}
      />

      <ConfirmDialog
        open={Boolean(confirmDeleteTx)}
        title="Delete transaction?"
        message={
          confirmDeleteTx
            ? `Are you sure you want to delete "${confirmDeleteTx.title}" (${formatCurrency(confirmDeleteTx.amount, settings.currency)})? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete Expense"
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
