import { useMemo, useState } from 'react';
import { Download, Share2, Copy, Check, FileText } from 'lucide-react';
import { motion } from 'framer-motion';
import { formatCurrency, formatMonthLabel } from '../utils/formatters';

export default function FamilySummaryCard({ expenses = [], selectedMonth, currency = 'INR' }) {
  const [copied, setCopied] = useState(false);
  const report = useMemo(() => {
    const rows = expenses.filter((item) => String(item.date || '').slice(0, 7) === selectedMonth && !item.isDemo);
    const spent = rows.filter((x) => x.transactionType !== 'income').reduce((sum, x) => sum + Number(x.amount || 0), 0);
    const income = rows.filter((x) => x.transactionType === 'income').reduce((sum, x) => sum + Number(x.amount || 0), 0);
    const byCategory = {};
    rows.filter((x) => x.transactionType !== 'income').forEach((x) => {
      const key = x.category || 'Other';
      byCategory[key] = (byCategory[key] || 0) + Number(x.amount || 0);
    });
    const top = Object.entries(byCategory).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const lines = [
      `Spendora AI — ${formatMonthLabel(selectedMonth)} money summary`,
      `Money received: ${formatCurrency(income, currency)}`,
      `Total spent: ${formatCurrency(spent, currency)}`,
      `Difference: ${formatCurrency(income - spent, currency)}`,
      `Number of entries: ${rows.length}`,
      '',
      'Spending by category:',
      ...(top.length ? top.map(([name, amount]) => `• ${name}: ${formatCurrency(amount, currency)}`) : ['• No spending recorded']),
      '',
      'Prepared with Spendora AI. Figures are based on entries recorded in the app.'
    ];
    return { text: lines.join('\n'), spent, income, count: rows.length, top };
  }, [expenses, selectedMonth, currency]);

  const copyReport = async () => {
    try {
      await navigator.clipboard.writeText(report.text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt('Copy your monthly summary:', report.text);
    }
  };

  const shareReport = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: 'My Spendora money summary', text: report.text }); } catch { /* User cancelled sharing. */ }
    } else {
      copyReport();
    }
  };

  const downloadReport = () => {
    const blob = new Blob([report.text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `Spendora-${selectedMonth}-family-summary.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="sw-surface rounded-2xl p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-500"><FileText size={19}/></span>
          <div>
            <h2 className="font-display text-base font-bold">Share a money update</h2>
            <p className="mt-1 max-w-xl text-xs leading-5 text-[var(--sw-text-muted)]">Create a clear summary of your recorded allowance and spending to send to your parents.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 sm:shrink-0">
          <button onClick={shareReport} className="inline-flex h-9 items-center gap-2 rounded-xl bg-gradient-to-r from-[#9567FF] to-[#548CFF] px-3 text-xs font-semibold text-white"><Share2 size={14}/> Share</button>
          <button onClick={copyReport} className="inline-flex h-9 items-center gap-2 rounded-xl border border-[var(--sw-border-strong)] px-3 text-xs font-semibold"><span>{copied ? <Check size={14}/> : <Copy size={14}/>}</span>{copied ? 'Copied' : 'Copy'}</button>
          <button onClick={downloadReport} className="inline-flex h-9 items-center gap-2 rounded-xl border border-[var(--sw-border-strong)] px-3 text-xs font-semibold"><Download size={14}/> Save</button>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2">
        <div className="rounded-xl bg-[var(--sw-bg-secondary)] p-3"><p className="text-[10px] text-[var(--sw-text-muted)]">Received</p><p className="mt-1 text-sm font-bold">{formatCurrency(report.income, currency)}</p></div>
        <div className="rounded-xl bg-[var(--sw-bg-secondary)] p-3"><p className="text-[10px] text-[var(--sw-text-muted)]">Spent</p><p className="mt-1 text-sm font-bold">{formatCurrency(report.spent, currency)}</p></div>
        <div className="rounded-xl bg-[var(--sw-bg-secondary)] p-3"><p className="text-[10px] text-[var(--sw-text-muted)]">Entries</p><p className="mt-1 text-sm font-bold">{report.count}</p></div>
      </div>
      <p className="mt-3 text-[10px] leading-4 text-[var(--sw-text-muted)]">Only transactions you have recorded for {formatMonthLabel(selectedMonth)} are included. Check the summary before sharing.</p>
    </motion.section>
  );
}
