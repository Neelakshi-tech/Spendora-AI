import { useState } from 'react';
import { ArrowRight, Zap } from 'lucide-react';
import { useSpendWise } from '../context/SpendWiseContext';
import { getCurrencyMeta, getTodayISO } from '../utils/formatters';

export default function QuickAddCard() {
  const { categories, settings, handleAddExpense } = useSpendWise();
  const currencyMeta = getCurrencyMeta(settings.currency);

  const [amount, setAmount] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(categories[0]?.name || 'Food');
  const [date, setDate] = useState(getTodayISO());
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const numericAmount = Number(amount);

    if (!amount || Number.isNaN(numericAmount) || numericAmount <= 0) {
      setError('Enter a valid amount greater than 0.');
      return;
    }
    if (!title.trim()) {
      setError('Enter a short title for this expense.');
      return;
    }
    if (!date) {
      setError('Select an expense date.');
      return;
    }

    handleAddExpense({
      amount: numericAmount,
      title: title.trim(),
      category: category || 'Others',
      date,
      notes: '',
      isRecurring: false,
    });

    setAmount('');
    setTitle('');
    setDate(getTodayISO());
    setError('');
  };

  return (
    <div className="sw-surface relative overflow-hidden rounded-2xl p-5 sm:p-6">
      <div className="mb-4 flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-600 dark:bg-violet-500/20 dark:text-violet-300">
          <Zap className="h-4 w-4" />
        </div>
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-[#F5F5FA]">
          Quick Add
        </h2>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="quick-amount" className="sr-only">
              Amount
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono-num text-sm font-semibold text-slate-500 dark:text-[#A3A9BD]">
                {currencyMeta.symbol}
              </span>
              <input
                id="quick-amount"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="Amount"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  if (error) setError('');
                }}
                className="sw-input font-mono-num h-10 w-full rounded-xl pl-8 pr-3 text-sm font-medium"
              />
            </div>
          </div>

          <div>
            <label htmlFor="quick-title" className="sr-only">
              Expense Title
            </label>
            <input
              id="quick-title"
              type="text"
              placeholder="Expense title (e.g., Coffee)"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              className="sw-input h-10 w-full rounded-xl px-3.5 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="quick-category" className="sr-only">
              Category
            </label>
            <select
              id="quick-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="sw-input h-10 w-full rounded-xl px-3 text-sm cursor-pointer"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="quick-date" className="sr-only">
              Date
            </label>
            <input
              id="quick-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="sw-input h-10 w-full rounded-xl px-3 text-sm"
            />
          </div>
        </div>

        {error && <p className="text-xs font-medium text-rose-500">{error}</p>}

        <button
          type="submit"
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 text-xs font-semibold text-white shadow-md shadow-violet-600/25 transition-all hover:brightness-110 active:scale-[0.99] cursor-pointer"
        >
          <span>Add Expense</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
