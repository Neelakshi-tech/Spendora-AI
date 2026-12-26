import { useMemo, useState } from 'react';
import { BarChart3, Download, FileText, Share2, Sparkles } from 'lucide-react';
import { Button, EmptyState, PageHeader, ProgressBar, Segmented } from '../components/ui';
import { CategoryDonut, IncomeExpenseBars, SpendingArea } from '../components/charts';
import TransactionRow from '../components/TransactionRow';
import { useData } from '../context/DataContext';
import { useCoach } from '../context/CoachContext';
import { useToast } from '../context/ToastContext';
import { addDays, budgetStatus, byCategory, daysBetween, goalPlan, monthEnd, monthStart, prevMonthStart, spendingSeries, totals } from '../lib/calc';
import { downloadFile, toCSV, transactionsCSV } from '../lib/csv';
import { fmtDate } from '../lib/dates';
import { pdfMoney } from '../lib/money';
import { useDocumentTitle, useSubmit } from '../lib/hooks';

export default function Reports() {
  useDocumentTitle('Reports');
  const { transactions, categories, categoryById, budgets, goals, today, fmt, currency } = useData(); const { ask } = useCoach(); const toast = useToast();
  const [preset, setPreset] = useState('month'); const [custom, setCustom] = useState({ from: monthStart(today), to: today }); const [bucket, setBucket] = useState('auto');
  const { from, to, label } = useMemo(() => {
    if (preset === 'month') return { from: monthStart(today), to: today, label: 'This month' };
    if (preset === 'last') { const f = prevMonthStart(today); return { from: f, to: monthEnd(f), label: 'Last month' }; }
    if (preset === '30') return { from: addDays(today, -29), to: today, label: 'Last 30 days' };
    if (preset === '90') return { from: addDays(today, -89), to: today, label: 'Last 90 days' };
    return { from: custom.from, to: custom.to >= custom.from ? custom.to : custom.from, label: 'Custom range' };
  }, [preset, custom, today]);
  const span = daysBetween(from, to) + 1;
  const b = bucket === 'auto' ? (span > 120 ? 'month' : span > 31 ? 'week' : 'day') : bucket;
  const data = useMemo(() => {
    const tx = transactions.filter((t) => t.transaction_date >= from && t.transaction_date <= to);
    return { tx, sum: { ...totals(transactions, from, to), count: tx.length }, series: spendingSeries(transactions, from, to, b), cats: byCategory(transactions, from, to, categories), bud: budgets.map((x) => ({ x, s: budgetStatus(x, transactions, to) })) };
  }, [transactions, from, to, b, categories, budgets]);
  const rangeText = `${fmtDate(from, null, { withYear: true })} – ${fmtDate(to, null, { withYear: true })}`;

  const [pdf, pdfBusy] = useSubmit(async () => {
    try {
      const { buildReportPDF } = await import('../lib/pdf');
      const doc = await buildReportPDF({ title: `Spending report (${label})`, range: rangeText, currency, summary: data.sum, categories: data.cats,
        budgets: data.bud.map(({ x, s }) => ({ name: x.name, spent: s.spent, amount: s.amount, pct: s.pct })), goals: goals.map((g) => { const p = goalPlan(g, today); return { title: g.title, current: p.current, target: p.target, pct: p.pct }; }),
        transactions: data.tx.slice(0, 300).map((t) => ({ date: t.transaction_date, description: t.description.slice(0, 40), category: categoryById.get(t.category_id)?.name || '-', type: t.type, amount: t.amount })) });
      doc.save(`spendora-report-${from}_to_${to}.pdf`); toast.success('PDF downloaded');
    } catch (e) { console.error(e); toast.error('Could not create the PDF. Please try again.'); }
  });
  const csv = () => { downloadFile(`spendora-transactions-${from}_to_${to}.csv`, transactionsCSV(data.tx, categories)); toast.success('CSV downloaded'); };
  const summaryCSV = () => { downloadFile(`spendora-category-summary-${from}_to_${to}.csv`, toCSV(data.cats, [{ label: 'Category', key: 'name' }, { label: 'Amount', get: (c) => c.amount.toFixed(2) }, { label: 'Share %', get: (c) => (c.share * 100).toFixed(1) }])); };
  const share = async () => {
    const text = `Spendora report · ${label} (${rangeText})\nIncome ${pdfMoney(data.sum.income, currency)}, spent ${pdfMoney(data.sum.expense, currency)}, net ${pdfMoney(data.sum.net, currency)}.\nTop: ${data.cats.slice(0, 3).map((c) => `${c.name} ${pdfMoney(c.amount, currency)}`).join(', ') || 'no expenses'}.`;
    try { if (navigator.share) await navigator.share({ title: 'My spending summary', text }); else { await navigator.clipboard.writeText(text); toast.success('Summary copied — paste it anywhere'); } } catch (e) { if (e?.name !== 'AbortError') toast.error('Sharing is not available here. Use Download instead.'); }
  };

  return (
    <div>
      <PageHeader title="Reports" subtitle={rangeText} actions={<><Button variant="soft" onClick={() => ask(`Summarize my financial activity.`, 'analyze')}><Sparkles className="h-4 w-4" /> Explain with Buddy</Button><Button variant="ghost" onClick={share}><Share2 className="h-4 w-4" /> Share</Button><Button variant="ghost" onClick={csv} disabled={!data.tx.length}><Download className="h-4 w-4" /> CSV</Button><Button onClick={pdf} loading={pdfBusy}><FileText className="h-4 w-4" /> PDF</Button></>} />
      <div className="card mb-5 flex flex-wrap items-center gap-3 p-4">
        <Segmented label="Period" value={preset} onChange={setPreset} options={[{ value: 'month', label: 'This month' }, { value: 'last', label: 'Last month' }, { value: '30', label: '30 days' }, { value: '90', label: '90 days' }, { value: 'custom', label: 'Custom' }]} />
        {preset === 'custom' && <div className="flex items-center gap-2"><input type="date" className="input !w-auto" aria-label="From date" value={custom.from} max={custom.to} onChange={(e) => setCustom({ ...custom, from: e.target.value })} /><span className="text-3">to</span><input type="date" className="input !w-auto" aria-label="To date" value={custom.to} min={custom.from} onChange={(e) => setCustom({ ...custom, to: e.target.value })} /></div>}
        <div className="ml-auto"><Segmented label="Group by" value={bucket} onChange={setBucket} options={[{ value: 'auto', label: 'Auto' }, { value: 'day', label: 'Daily' }, { value: 'week', label: 'Weekly' }, { value: 'month', label: 'Monthly' }]} /></div>
      </div>
      {!data.tx.length ? <div className="card"><EmptyState icon={BarChart3} title="No transactions in this period" text="Pick a different range or add some transactions to see your report." /></div> : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{[['Income', fmt(data.sum.income), 'var(--good)'], ['Expenses', fmt(data.sum.expense), 'var(--bad)'], ['Net', fmt(data.sum.net), data.sum.net < 0 ? 'var(--bad)' : 'var(--text)'], ['Avg per day', fmt(data.sum.expense / span), 'var(--text)']].map(([l, v, c]) => <div key={l} className="card p-4"><p className="text-2 text-[13px] font-semibold">{l}</p><p className="num font-display mt-1 text-2xl font-extrabold" style={{ color: c }}>{v}</p></div>)}</div>
          <div className="grid gap-5 lg:grid-cols-2">
            <section className="card p-5"><h2 className="mb-3 text-lg font-bold">{b === 'day' ? 'Daily' : b === 'week' ? 'Weekly' : 'Monthly'} spending</h2><SpendingArea data={data.series} bucket={b} /></section>
            <section className="card p-5"><h2 className="mb-3 text-lg font-bold">Income vs expenses</h2><IncomeExpenseBars data={data.series} bucket={b} /></section>
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <section className="card p-5"><div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold">Category breakdown</h2><button className="text-sm font-semibold" style={{ color: 'var(--accent)' }} onClick={summaryCSV}>CSV</button></div>
              {data.cats.length ? <div className="grid items-center gap-4 sm:grid-cols-2"><CategoryDonut rows={data.cats} /><ul className="space-y-2">{data.cats.map((c) => <li key={c.id} className="flex items-center gap-2 text-sm"><span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color }} /><span className="flex-1 truncate">{c.name}</span><span className="text-3 num text-xs">{Math.round(c.share * 100)}%</span><span className="num font-semibold">{fmt(c.amount)}</span></li>)}</ul></div> : <p className="text-2 text-sm">No expenses in this period.</p>}</section>
            <section className="card p-5"><h2 className="mb-3 text-lg font-bold">Budget performance</h2>{data.bud.length ? <ul className="space-y-4">{data.bud.map(({ x, s }) => <li key={x.id}><div className="mb-1 flex justify-between text-sm"><span className="font-semibold">{x.name}</span><span className="num text-2">{fmt(s.spent)} / {fmt(s.amount)}</span></div><ProgressBar pct={s.pct} state={s.state} label={x.name} /></li>)}</ul> : <p className="text-2 text-sm">No budgets yet. Budgets are measured over their own period (as of the end of this report).</p>}
              <h2 className="mb-3 mt-6 text-lg font-bold">Savings progress</h2>{goals.length ? <ul className="space-y-4">{goals.map((g) => { const p = goalPlan(g, today); return <li key={g.id}><div className="mb-1 flex justify-between text-sm"><span className="font-semibold">{g.title}</span><span className="num text-2">{fmt(p.current)} / {fmt(p.target)}</span></div><ProgressBar pct={p.pct} state={p.done ? 'done' : 'ok'} label={g.title} /></li>; })}</ul> : <p className="text-2 text-sm">No savings goals yet.</p>}</section>
          </div>
          <section className="card p-4"><h2 className="mb-2 px-1 text-lg font-bold">Transaction history <span className="text-3 text-sm font-medium">({data.tx.length})</span></h2>{data.tx.slice(0, 25).map((t) => <TransactionRow key={t.id} t={t} showMethod />)}{data.tx.length > 25 && <p className="text-3 p-3 text-center text-sm">Showing the latest 25. Download the CSV for all {data.tx.length}.</p>}</section>
        </div>)}
    </div>
  );
}
