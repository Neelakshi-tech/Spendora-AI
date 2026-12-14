import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Check, Sparkles, Trash2, Wand2, X } from 'lucide-react';
import { useSpendWise } from '../context/SpendWiseContext';
import { parseSmartExpenses } from '../services/aiService';
import { getCurrencyMeta } from '../utils/formatters';
import RobotMascot from './RobotMascot';

const EXAMPLE_PROMPTS = [
  'Lunch ₹250 today',
  'Coffee ₹80, Auto ₹60 yesterday',
];

export default function SmartExpenseInput({ onSaved }) {
  const {
    categories,
    settings,
    aiServerStatus,
    handleAddMultipleExpenses,
  } = useSpendWise();
  const currencyMeta = getCurrencyMeta(settings.currency);

  const [promptText, setPromptText] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [drafts, setDrafts] = useState([]);
  const [errorMsg, setErrorMsg] = useState('');

  const runParse = async (textToParse) => {
    const clean = textToParse.trim();
    if (!clean) return;

    setIsParsing(true);
    setErrorMsg('');

    try {
      const result = await parseSmartExpenses(clean, categories, aiServerStatus.configured);
      setDrafts(result.items || []);
      if (!result.items || result.items.length === 0) {
        setErrorMsg('Include an item and price, e.g. "Lunch 250".');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not read that entry.');
    } finally {
      setIsParsing(false);
    }
  };

  const handleAnalyze = (e) => {
    e.preventDefault();
    runParse(promptText);
  };

  const updateDraftField = (id, field, value) => {
    setDrafts((prev) =>
      prev.map((d) => (d.id === id ? { ...d, [field]: value } : d))
    );
  };

  const removeDraft = (id) => {
    setDrafts((prev) => prev.filter((d) => d.id !== id));
  };

  const handleConfirmSaveAll = (e) => {
    e.preventDefault();
    if (drafts.length === 0) return;

    for (const d of drafts) {
      const num = Number(d.amount);
      if (!d.amount || Number.isNaN(num) || num <= 0) {
        setErrorMsg('Every item needs a valid amount.');
        return;
      }
      if (!d.title || !d.title.trim()) {
        setErrorMsg('Every item needs a name.');
        return;
      }
      if (!d.date) {
        setErrorMsg('Every item needs a date.');
        return;
      }
    }

    handleAddMultipleExpenses(
      drafts.map((d) => ({
        title: d.title.trim(),
        amount: Number(d.amount),
        category: d.category || 'Others',
        transactionType: 'expense',
        date: d.date,
        notes: d.notes || '',
        isRecurring: Boolean(d.isRecurring),
        recurringFrequency: d.recurringFrequency || 'monthly',
      }))
    );

    setPromptText('');
    setDrafts([]);
    setErrorMsg('');
    if (onSaved) onSaved();
  };

  const handleDiscardAll = () => {
    setDrafts([]);
    setErrorMsg('');
  };

  return (
    <div className="sw-surface relative overflow-hidden rounded-2xl p-5 sm:p-6">
      <div className="relative mb-3.5 flex items-center gap-3">
        <RobotMascot size="sm" thinking={isParsing} showRings={isParsing} />
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-[#F5F4FF]">
            Quick AI Entry
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#A3A9C4]">
            Type one or more expenses in plain English
          </p>
        </div>
      </div>

      <form onSubmit={handleAnalyze} className="relative space-y-2.5">
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <label htmlFor="ai-expense-input" className="sr-only">
            Describe your expenses
          </label>
          <input
            id="ai-expense-input"
            type="text"
            placeholder='Try: "Lunch ₹250 and metro ₹120 today"'
            value={promptText}
            onChange={(e) => setPromptText(e.target.value)}
            className="sw-input h-11 flex-1 rounded-xl px-4 text-sm"
          />
          <button
            type="submit"
            disabled={!promptText.trim() || isParsing}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#9567FF] to-[#548CFF] px-5 text-xs font-semibold text-white shadow-md shadow-[#9567FF]/25 transition-all hover:brightness-110 disabled:opacity-50 cursor-pointer"
          >
            <Wand2 className="h-4 w-4" />
            <span>{isParsing ? 'Reading...' : 'Add'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-[#A3A9C4]">
          <span>Try:</span>
          {EXAMPLE_PROMPTS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setPromptText(sample);
                runParse(sample);
              }}
              className="rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:border-[#9567FF] hover:text-violet-600 dark:border-white/10 dark:bg-[#101429] dark:text-[#A3A9C4] dark:hover:border-[#50D9E8]/40 dark:hover:text-[#50D9E8] cursor-pointer"
            >
              {sample}
            </button>
          ))}
        </div>
      </form>

      {errorMsg && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <AnimatePresence>
        {drafts.length > 0 && (
          <motion.form
            onSubmit={handleConfirmSaveAll}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="mt-4 space-y-3 rounded-2xl border border-[#9567FF]/30 bg-slate-50/90 p-4 dark:bg-[#101429]/95"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-violet-700 dark:text-[#50D9E8]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>
                  Review {drafts.length} {drafts.length === 1 ? 'item' : 'items'}
                </span>
              </div>
              <button
                type="button"
                onClick={handleDiscardAll}
                aria-label="Discard items"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              {drafts.map((draft, index) => (
                <div
                  key={draft.id}
                  className="rounded-xl border border-slate-200/80 bg-white/80 p-3.5 dark:border-white/10 dark:bg-[#171D35]"
                >
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-[#A3A9C4]">
                      Item #{index + 1}
                    </span>
                    {drafts.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeDraft(draft.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-500 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>

                  {draft.clarifications?.length > 0 && (
                    <div className="mb-3 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                      <div className="space-y-0.5">
                        {draft.clarifications.map((msg) => (
                          <p key={msg}>{msg}</p>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <label
                        htmlFor={`draft-amount-${draft.id}`}
                        className="mb-1 block text-[11px] font-semibold text-slate-500 dark:text-[#A3A9C4]"
                      >
                        Amount ({currencyMeta.symbol})
                      </label>
                      <input
                        id={`draft-amount-${draft.id}`}
                        type="number"
                        step="0.01"
                        min="0.01"
                        placeholder="0"
                        value={draft.amount}
                        onChange={(e) => updateDraftField(draft.id, 'amount', e.target.value)}
                        className="sw-input font-mono-num h-9 w-full rounded-lg px-3 text-sm font-semibold"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`draft-title-${draft.id}`}
                        className="mb-1 block text-[11px] font-semibold text-slate-500 dark:text-[#A3A9C4]"
                      >
                        Description
                      </label>
                      <input
                        id={`draft-title-${draft.id}`}
                        type="text"
                        placeholder="What was this for?"
                        value={draft.title}
                        onChange={(e) => updateDraftField(draft.id, 'title', e.target.value)}
                        className="sw-input h-9 w-full rounded-lg px-3 text-sm"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`draft-cat-${draft.id}`}
                        className="mb-1 block text-[11px] font-semibold text-slate-500 dark:text-[#A3A9C4]"
                      >
                        Category
                      </label>
                      <select
                        id={`draft-cat-${draft.id}`}
                        value={draft.category}
                        onChange={(e) => updateDraftField(draft.id, 'category', e.target.value)}
                        className="sw-input h-9 w-full rounded-lg px-2.5 text-sm cursor-pointer"
                      >
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.name}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor={`draft-date-${draft.id}`}
                        className="mb-1 block text-[11px] font-semibold text-slate-500 dark:text-[#A3A9C4]"
                      >
                        Date
                      </label>
                      <input
                        id={`draft-date-${draft.id}`}
                        type="date"
                        value={draft.date}
                        onChange={(e) => updateDraftField(draft.id, 'date', e.target.value)}
                        className="sw-input h-9 w-full rounded-lg px-2.5 text-sm"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={handleDiscardAll}
                className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#51D6A5] to-teal-500 px-4 text-xs font-semibold text-slate-950 shadow-sm hover:brightness-110 cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                <span>
                  Confirm &amp; Save {drafts.length > 1 ? `All (${drafts.length})` : 'Expense'}
                </span>
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
