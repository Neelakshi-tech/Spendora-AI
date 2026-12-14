import { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Calculator, CheckCircle2, Info, Sparkles } from 'lucide-react';
import { useSpendWise } from '../context/SpendWiseContext';
import {
  analyzeAffordability,
  parseAffordabilityPrompt,
  requestGeminiAffordabilityExplanation,
} from '../services/aiService';
import { formatCurrency } from '../utils/formatters';

const QUICK_SCENARIOS = [
  'Headphones ₹1,200',
  'Weekend trip ₹2,200',
];

export default function CanIAffordThis() {
  const {
    expenses,
    categories,
    categoryBudgets,
    settings,
    selectedMonth,
    aiServerStatus,
  } = useSpendWise();

  const [promptInput, setPromptInput] = useState('');
  const [category, setCategory] = useState('Shopping');
  const [analysis, setAnalysis] = useState(null);
  const [aiExplanation, setAiExplanation] = useState('');
  const [loadingAI, setLoadingAI] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const runAnalysis = async (itemName, numericAmount, catName) => {
    setErrorMsg('');
    if (!numericAmount || Number.isNaN(numericAmount) || numericAmount <= 0) {
      setErrorMsg('Include a price, e.g. "Headphones ₹1,200".');
      return;
    }

    const result = analyzeAffordability({
      item: itemName.trim() || 'Planned Purchase',
      amount: numericAmount,
      category: catName,
      expenses,
      categories,
      categoryBudgets,
      settings,
      selectedMonth,
    });

    setAnalysis(result);
    setAiExplanation(result.deterministicExplanation);

    if (aiServerStatus.configured) {
      setLoadingAI(true);
      try {
        const res = await requestGeminiAffordabilityExplanation(result);
        if (res.explanation) {
          setAiExplanation(res.explanation);
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to reach AI.');
      } finally {
        setLoadingAI(false);
      }
    }
  };

  const handleAnalyze = (e) => {
    e.preventDefault();
    const parsed = parseAffordabilityPrompt(promptInput, categories);
    if (parsed.amount <= 0) {
      setErrorMsg('Include a price, e.g. "Headphones ₹1,200".');
      return;
    }
    const chosenCat = parsed.category || category;
    setCategory(chosenCat);
    runAnalysis(parsed.item, parsed.amount, chosenCat);
  };

  const impactStyles = {
    manageable: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-[#51D6A5]',
    tight: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-[#FFAA70]',
    exceeds: 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300',
    unconfigured: 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-[#548CFF]',
  };

  return (
    <section className="sw-surface relative overflow-hidden rounded-2xl p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#51D6A5]/15 text-emerald-600 dark:text-[#51D6A5]">
          <Calculator className="h-4 w-4" />
        </div>
        <div>
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-[#F5F4FF]">
            Can I Afford This?
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#A3A9C4]">
            Check how a purchase affects your remaining allowance
          </p>
        </div>
      </div>

      {/* Single Unified Input Bar */}
      <form onSubmit={handleAnalyze} className="mt-4 space-y-2.5">
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <label htmlFor="afford-prompt-input" className="sr-only">
            Item and price
          </label>
          <input
            id="afford-prompt-input"
            type="text"
            placeholder='Try: "Headphones ₹1,200"'
            value={promptInput}
            onChange={(e) => setPromptInput(e.target.value)}
            className="sw-input h-11 flex-1 rounded-xl px-4 text-sm"
          />
          <label htmlFor="afford-category" className="sr-only">
            Category
          </label>
          <select
            id="afford-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="sw-input h-11 rounded-xl px-3 text-sm cursor-pointer sm:w-40"
          >
            {categories.map((cat) => (
              <option key={cat.id} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={!promptInput.trim() || loadingAI}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#51D6A5] to-[#548CFF] px-5 text-xs font-semibold text-slate-950 shadow-md transition-all hover:brightness-110 disabled:opacity-45 cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            <span>{loadingAI ? 'Checking...' : 'Check'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-[#A3A9C4]">
          <span>Try:</span>
          {QUICK_SCENARIOS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setPromptInput(sample);
                const parsed = parseAffordabilityPrompt(sample, categories);
                setCategory(parsed.category);
                runAnalysis(parsed.item, parsed.amount, parsed.category);
              }}
              className="rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:border-[#51D6A5] dark:border-white/10 dark:bg-[#101429] dark:text-[#A3A9C4] dark:hover:text-[#51D6A5] cursor-pointer"
            >
              {sample}
            </button>
          ))}
        </div>
      </form>

      {errorMsg && (
        <p className="mt-3 text-xs font-medium text-rose-500">{errorMsg}</p>
      )}

      {/* Clean Results */}
      {analysis && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 space-y-3.5 rounded-2xl border border-slate-200/80 bg-white/80 p-4 dark:border-white/10 dark:bg-[#101429]"
        >
          <div className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${impactStyles[analysis.impactLevel]}`}>
            <span className="flex items-center gap-2">
              {analysis.impactLevel === 'manageable' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : analysis.impactLevel === 'unconfigured' ? (
                <Info className="h-4 w-4 shrink-0" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0" />
              )}
              <span>{analysis.impactLabel}</span>
            </span>
            <span className="font-mono-num">
              {analysis.item} · {formatCurrency(analysis.amount, analysis.currency)}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-white/[0.08] dark:bg-[#171D35]">
              <p className="text-[11px] text-slate-500 dark:text-[#A3A9C4]">Cost</p>
              <p className="font-mono-num mt-1 text-base font-bold text-slate-900 dark:text-[#F5F4FF]">
                {formatCurrency(analysis.amount, analysis.currency)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-white/[0.08] dark:bg-[#171D35]">
              <p className="text-[11px] text-slate-500 dark:text-[#A3A9C4]">Left After</p>
              <p
                className={`font-mono-num mt-1 text-base font-bold ${
                  analysis.remainingAfterPurchase >= 0
                    ? 'text-emerald-600 dark:text-[#51D6A5]'
                    : 'text-rose-500'
                }`}
              >
                {analysis.currentAllowance > 0
                  ? analysis.remainingAfterPurchase >= 0
                    ? formatCurrency(analysis.remainingAfterPurchase, analysis.currency)
                    : `-${formatCurrency(Math.abs(analysis.remainingAfterPurchase), analysis.currency)}`
                  : 'Not Set'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-white/[0.08] dark:bg-[#171D35]">
              <p className="text-[11px] text-slate-500 dark:text-[#A3A9C4]">
                New Daily Limit
              </p>
              <p className="font-mono-num mt-1 text-sm font-bold text-slate-900 dark:text-[#F5F4FF]">
                {analysis.dailyLimitBefore !== null && analysis.dailyLimitAfter !== null
                  ? `${formatCurrency(analysis.dailyLimitBefore, analysis.currency)} → ${formatCurrency(analysis.dailyLimitAfter, analysis.currency)}/day`
                  : '—'}
              </p>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-slate-600 dark:text-[#A3A9C4]">
            {loadingAI ? 'Checking...' : aiExplanation}
          </p>
        </motion.div>
      )}
    </section>
  );
}
