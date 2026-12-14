import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Repeat, X } from 'lucide-react';
import { useSpendWise } from '../context/SpendWiseContext';
import { getCurrencyMeta, getTodayISO } from '../utils/formatters';

export default function ExpenseModal() {
  const {
    isExpenseModalOpen,
    editingExpense,
    closeExpenseModal,
    categories,
    settings,
    handleAddExpense,
    handleUpdateExpense,
  } = useSpendWise();

  const currencyMeta = getCurrencyMeta(settings.currency);

  const [transactionType, setTransactionType] = useState('expense');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [date, setDate] = useState(getTodayISO());
  const [notes, setNotes] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringFrequency, setRecurringFrequency] = useState('monthly');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isExpenseModalOpen) return;
    if (editingExpense) {
      setTransactionType(editingExpense.transactionType === 'income' ? 'income' : 'expense');
      setTitle(editingExpense.title || '');
      setAmount(String(editingExpense.amount ?? ''));
      setCategory(editingExpense.category || categories[0]?.name || 'Food');
      setDate(editingExpense.date || getTodayISO());
      setNotes(editingExpense.notes || '');
      setIsRecurring(Boolean(editingExpense.isRecurring));
      setRecurringFrequency(editingExpense.recurringFrequency || 'monthly');
    } else {
      setTransactionType('expense');
      setTitle('');
      setAmount('');
      setCategory(categories[0]?.name || 'Food');
      setDate(getTodayISO());
      setNotes('');
      setIsRecurring(false);
      setRecurringFrequency('monthly');
    }
    setErrors({});
  }, [isExpenseModalOpen, editingExpense, categories]);

  const validate = () => {
    const nextErrors = {};
    const trimmedTitle = title.trim();
    const numericAmount = Number(amount);

    if (!trimmedTitle) {
      nextErrors.title = 'Please enter an expense title.';
    } else if (trimmedTitle.length > 80) {
      nextErrors.title = 'Title must be 80 characters or less.';
    }

    if (amount === '' || Number.isNaN(numericAmount)) {
      nextErrors.amount = 'Please enter a valid amount.';
    } else if (numericAmount <= 0) {
      nextErrors.amount = 'Amount must be greater than zero.';
    } else if (numericAmount > 10000000) {
      nextErrors.amount = 'Amount appears too large.';
    }

    if (!category) {
      nextErrors.category = 'Please choose a category.';
    }

    if (!date) {
      nextErrors.date = 'Please select a date.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      transactionType,
      title,
      amount: Number(amount),
      category,
      date,
      notes,
      isRecurring,
      recurringFrequency,
    };

    if (editingExpense) {
      handleUpdateExpense(editingExpense.id, payload);
    } else {
      handleAddExpense(payload);
    }
    closeExpenseModal();
  };

  return (
    <AnimatePresence>
      {isExpenseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={closeExpenseModal}
            className="fixed inset-0 bg-slate-950/65 backdrop-blur-sm"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="expense-modal-title"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="sw-surface relative z-10 w-full max-w-lg rounded-2xl p-6"
          >
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2
                  id="expense-modal-title"
                  className="font-display text-lg font-bold text-slate-900 dark:text-[#F5F5FA]"
                >
                  {editingExpense ? 'Edit Transaction' : 'Add Transaction'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-[#A3A9BD]">
                  {editingExpense
                    ? 'Update transaction details and save changes.'
                    : 'Record an expense or extra pocket money credit.'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeExpenseModal}
                aria-label="Close modal"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Transaction Type
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTransactionType('expense')}
                    className={`h-9 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      transactionType === 'expense'
                        ? 'border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-300'
                        : 'border-slate-200 text-slate-600 dark:border-white/10 dark:text-[#A3A9C4]'
                    }`}
                  >
                    Expense
                  </button>
                  <button
                    type="button"
                    onClick={() => setTransactionType('income')}
                    className={`h-9 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      transactionType === 'income'
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-[#51D6A5]'
                        : 'border-slate-200 text-slate-600 dark:border-white/10 dark:text-[#A3A9C4]'
                    }`}
                  >
                    Allowance / Income
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="modal-expense-amount"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Amount ({currencyMeta.code})
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono-num text-sm font-semibold text-slate-500 dark:text-[#A3A9BD]">
                    {currencyMeta.symbol}
                  </span>
                  <input
                    id="modal-expense-amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="sw-input font-mono-num h-11 w-full rounded-xl pl-9 pr-4 text-sm font-semibold"
                  />
                </div>
                {errors.amount && (
                  <p className="mt-1 text-xs font-medium text-rose-500">{errors.amount}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="modal-expense-title"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Expense Title
                </label>
                <input
                  id="modal-expense-title"
                  type="text"
                  placeholder="e.g., Campus Canteen Lunch"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="sw-input h-11 w-full rounded-xl px-3.5 text-sm"
                />
                {errors.title && (
                  <p className="mt-1 text-xs font-medium text-rose-500">{errors.title}</p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="modal-expense-category"
                    className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Category
                  </label>
                  <select
                    id="modal-expense-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="sw-input h-11 w-full rounded-xl px-3 text-sm cursor-pointer"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                  {errors.category && (
                    <p className="mt-1 text-xs font-medium text-rose-500">{errors.category}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="modal-expense-date"
                    className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Date
                  </label>
                  <input
                    id="modal-expense-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="sw-input h-11 w-full rounded-xl px-3 text-sm"
                  />
                  {errors.date && (
                    <p className="mt-1 text-xs font-medium text-rose-500">{errors.date}</p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="modal-expense-notes"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Notes <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <textarea
                  id="modal-expense-notes"
                  rows={2}
                  placeholder="Add helpful context like merchant, roommates split, or receipt detail..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="sw-input w-full rounded-xl px-3.5 py-2.5 text-sm resize-none"
                />
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-white/10 dark:bg-[#131726]">
                <div className="flex items-center justify-between gap-3">
                  <label
                    htmlFor="modal-expense-recurring"
                    className="flex items-center gap-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
                  >
                    <Repeat className="h-4 w-4 text-violet-500" />
                    <span>Mark as recurring expense</span>
                  </label>
                  <input
                    id="modal-expense-recurring"
                    type="checkbox"
                    checked={isRecurring}
                    onChange={(e) => setIsRecurring(e.target.checked)}
                    className="h-4 w-4 accent-violet-600 cursor-pointer"
                  />
                </div>
                {isRecurring && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-3 dark:border-white/10">
                    <span className="text-xs text-slate-500 dark:text-[#A3A9BD]">
                      Saved as a local recurring template you can re-log in 1 click.
                    </span>
                    <select
                      aria-label="Recurring frequency"
                      value={recurringFrequency}
                      onChange={(e) => setRecurringFrequency(e.target.value)}
                      className="sw-input h-8 rounded-lg px-2.5 text-xs font-medium"
                    >
                      <option value="monthly">Monthly</option>
                      <option value="weekly">Weekly</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeExpenseModal}
                  className="h-10 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-10 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 text-xs font-semibold text-white shadow-md shadow-violet-600/25 transition-all hover:brightness-110 active:scale-[0.98] cursor-pointer"
                >
                  {editingExpense ? 'Save Changes' : transactionType === 'income' ? 'Save Allowance' : 'Save Expense'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
