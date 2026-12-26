import { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Sparkles, Trash2, Wallet } from 'lucide-react';
import { Badge } from '../components/Badge';
import { Button, ConfirmModal, EmptyState, Field, Modal, PageHeader, ProgressBar } from '../components/ui';
import { useData } from '../context/DataContext';
import { useCoach } from '../context/CoachContext';
import { useToast } from '../context/ToastContext';
import { budgetStatus } from '../lib/calc';
import { fmtDayShort } from '../lib/dates';
import { parseAmount, validateAmount } from '../lib/validate';
import { useDocumentTitle, useSubmit } from '../lib/hooks';

const blank = (today) => ({ name: '', period: 'monthly', category_id: '', amount: '', start_date: today, end_date: today, alert_threshold: 80 });

function BudgetModal({ open, onClose, editing }) {
  const { categories, today, actions } = useData(); const toast = useToast();
  const [v, setV] = useState(blank(today)); const [err, setErr] = useState({});
  useEffect(() => { if (open) { setErr({}); setV(editing ? { name: editing.name, period: editing.period, category_id: editing.category_id || '', amount: String(editing.amount), start_date: editing.start_date || today, end_date: editing.end_date || today, alert_threshold: editing.alert_threshold } : blank(today)); } }, [open, editing, today]);
  const set = (k, x) => setV((p) => ({ ...p, [k]: x }));
  const [save, busy] = useSubmit(async () => {
    const e = {}; if (!v.name.trim()) e.name = 'Give the budget a name.'; const a = validateAmount(v.amount); if (a) e.amount = a;
    if (v.period === 'custom' && v.end_date < v.start_date) e.end_date = 'End date must be after the start date.';
    setErr(e); if (Object.keys(e).length) return;
    const p = { name: v.name.trim(), period: v.period, category_id: v.category_id || null, amount: parseAmount(v.amount), alert_threshold: Number(v.alert_threshold), start_date: v.period === 'custom' ? v.start_date : null, end_date: v.period === 'custom' ? v.end_date : null };
    try { if (editing) await actions.updateBudget(editing.id, p); else await actions.addBudget(p); toast.success(editing ? 'Budget updated' : 'Budget created'); onClose(); } catch (x) { toast.error(x.message); }
  });
  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit budget' : 'New budget'} footer={<Button onClick={save} loading={busy}>{editing ? 'Save changes' : 'Create budget'}</Button>}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }} noValidate>
        <Field label="Name" error={err.name}>{(p) => <input {...p} data-autofocus className="input" placeholder="e.g. Monthly pocket money" maxLength={60} value={v.name} onChange={(e) => set('name', e.target.value)} />}</Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Repeats">{(p) => <select {...p} className="input" value={v.period} onChange={(e) => set('period', e.target.value)}><option value="monthly">Every month</option><option value="weekly">Every week</option><option value="custom">Custom dates</option></select>}</Field>
          <Field label="Limit" error={err.amount}>{(p) => <input {...p} className="input num" inputMode="decimal" placeholder="0" value={v.amount} onChange={(e) => set('amount', e.target.value)} />}</Field>
        </div>
        <Field label="Applies to" hint="Choose “All spending” for an overall budget — it also drives your daily limit.">{(p) => <select {...p} className="input" value={v.category_id} onChange={(e) => set('category_id', e.target.value)}><option value="">All spending</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}</Field>
        {v.period === 'custom' && <div className="grid grid-cols-2 gap-3"><Field label="Start">{(p) => <input {...p} type="date" className="input" value={v.start_date} onChange={(e) => set('start_date', e.target.value)} />}</Field><Field label="End" error={err.end_date}>{(p) => <input {...p} type="date" className="input" value={v.end_date} onChange={(e) => set('end_date', e.target.value)} />}</Field></div>}
        <Field label={`Alert me at ${v.alert_threshold}% used`}>{(p) => <input {...p} type="range" min="50" max="100" step="5" className="w-full accent-[var(--accent)]" value={v.alert_threshold} onChange={(e) => set('alert_threshold', e.target.value)} />}</Field>
      </form>
    </Modal>
  );
}

export default function Budgets() {
  useDocumentTitle('Budgets');
  const { budgets, transactions, categoryById, today, fmt, actions } = useData(); const { ask } = useCoach(); const toast = useToast();
  const [modal, setModal] = useState({ open: false, editing: null }); const [del, setDel] = useState(null);
  const rows = useMemo(() => budgets.map((b) => ({ b, s: budgetStatus(b, transactions, today) })).sort((a, c) => Number(c.s.active) - Number(a.s.active)), [budgets, transactions, today]);
  const [doDel, busy] = useSubmit(async () => { try { await actions.deleteBudget(del.id); toast.success('Budget deleted'); setDel(null); } catch (e) { toast.error(e.message); } });
  return (
    <div>
      <PageHeader title="Budgets" subtitle="Limits that use your real transactions." actions={<><Button variant="soft" onClick={() => ask('Help me create a monthly budget.', 'suggest_budget')}><Sparkles className="h-4 w-4" /> Suggest a budget</Button><Button onClick={() => setModal({ open: true, editing: null })}><Plus className="h-4 w-4" /> New budget</Button></>} />
      {!rows.length ? <div className="card"><EmptyState icon={Wallet} title="No budgets yet" text="Start with one monthly budget for all spending. Spendora will turn it into a safe daily amount." action={<Button onClick={() => setModal({ open: true, editing: null })}>Create a budget</Button>} /></div> : (
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map(({ b, s }) => { const cat = categoryById.get(b.category_id); return (
            <article key={b.id} className="card p-5">
              <div className="flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="truncate text-base font-bold">{b.name}</h3><p className="text-3 text-xs">{cat ? cat.name : 'All spending'} · {b.period === 'custom' ? `${fmtDayShort(b.start_date)} – ${fmtDayShort(b.end_date)}` : b.period === 'weekly' ? 'This week' : 'This month'}</p></div>
                <div className="flex shrink-0 items-center gap-1">{s.state === 'over' ? <Badge tone="bad">Over budget</Badge> : s.state === 'warn' ? <Badge tone="warn">Close to limit</Badge> : !s.active ? <Badge tone="info">Not active</Badge> : <Badge tone="good">On track</Badge>}</div></div>
              <p className="num mt-4 text-2xl font-extrabold">{fmt(s.spent)} <span className="text-3 text-base font-semibold">of {fmt(s.amount)}</span></p>
              <div className="my-3"><ProgressBar pct={s.pct} state={s.state} label={`${b.name} used`} /></div>
              <div className="text-2 flex justify-between text-sm"><span className="num">{Math.round(s.pct)}% used</span><span className="num font-semibold" style={{ color: s.remaining < 0 ? 'var(--bad)' : 'var(--text)' }}>{s.remaining < 0 ? `${fmt(-s.remaining)} over` : `${fmt(s.remaining)} left`}</span></div>
              <div className="mt-4 flex gap-2"><Button size="sm" variant="soft" onClick={() => ask(`Explain my ${b.name} budget and how to pace it.`, 'analyze')}><Sparkles className="h-3.5 w-3.5" /> Ask Buddy</Button><Button size="sm" variant="ghost" onClick={() => setModal({ open: true, editing: b })} aria-label={`Edit ${b.name}`}><Pencil className="h-3.5 w-3.5" /> Edit</Button><Button size="sm" variant="danger-soft" onClick={() => setDel(b)} aria-label={`Delete ${b.name}`}><Trash2 className="h-3.5 w-3.5" /></Button></div>
            </article>); })}
        </div>)}
      <BudgetModal open={modal.open} editing={modal.editing} onClose={() => setModal((m) => ({ ...m, open: false }))} />
      <ConfirmModal open={Boolean(del)} title="Delete this budget?" message="Your transactions are not affected." onClose={() => setDel(null)} onConfirm={doDel} busy={busy} />
    </div>
  );
}
