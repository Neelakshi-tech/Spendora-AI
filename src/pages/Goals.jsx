import { useEffect, useState } from 'react';
import { Minus, Pencil, PiggyBank, Plus, Sparkles, Trash2 } from 'lucide-react';
import { Badge } from '../components/Badge';
import { Button, ConfirmModal, EmptyState, Field, Modal, PageHeader, ProgressBar } from '../components/ui';
import { useData } from '../context/DataContext';
import { useCoach } from '../context/CoachContext';
import { useToast } from '../context/ToastContext';
import { goalPlan } from '../lib/calc';
import { fmtDate } from '../lib/dates';
import { parseAmount, validateAmount, validateDate } from '../lib/validate';
import { useDocumentTitle, useSubmit } from '../lib/hooks';

function GoalModal({ open, onClose, editing }) {
  const { actions, today } = useData(); const toast = useToast();
  const [v, setV] = useState({ title: '', target: '', initial: '', date: '', description: '' }); const [err, setErr] = useState({});
  useEffect(() => { if (open) { setErr({}); setV(editing ? { title: editing.title, target: String(editing.target_amount), initial: '', date: editing.target_date || '', description: editing.description || '' } : { title: '', target: '', initial: '', date: '', description: '' }); } }, [open, editing]);
  const set = (k, x) => setV((p) => ({ ...p, [k]: x }));
  const [save, busy] = useSubmit(async () => {
    const e = {}; if (!v.title.trim()) e.title = 'Name your goal.'; const a = validateAmount(v.target, { label: 'Target' }); if (a) e.target = a;
    if (!editing && v.initial.trim() && validateAmount(v.initial, { label: 'Starting amount' })) e.initial = 'Enter a valid starting amount or leave it empty.';
    if (v.date) { const d = validateDate(v.date, { allowFarFuture: true }); if (d) e.date = d; else if (v.date < today && !editing) e.date = 'Pick a date in the future.'; }
    setErr(e); if (Object.keys(e).length) return;
    const p = { title: v.title.trim(), target_amount: parseAmount(v.target), target_date: v.date || null, description: v.description.trim() || null };
    try { if (editing) await actions.updateGoal(editing.id, p); else await actions.addGoal({ ...p, initial: v.initial.trim() ? parseAmount(v.initial) : 0 }); toast.success(editing ? 'Goal updated' : 'Goal created'); onClose(); } catch (x) { toast.error(x.message); }
  });
  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit goal' : 'New savings goal'} footer={<Button onClick={save} loading={busy}>{editing ? 'Save changes' : 'Create goal'}</Button>}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }} noValidate>
        <Field label="Goal" error={err.title}>{(p) => <input {...p} data-autofocus className="input" placeholder="e.g. Goa trip, Laptop, Emergency fund" maxLength={80} value={v.title} onChange={(e) => set('title', e.target.value)} />}</Field>
        <div className="grid grid-cols-2 gap-3"><Field label="Target amount" error={err.target}>{(p) => <input {...p} className="input num" inputMode="decimal" value={v.target} onChange={(e) => set('target', e.target.value)} />}</Field>
          {!editing && <Field label="Already saved" error={err.initial}>{(p) => <input {...p} className="input num" inputMode="decimal" placeholder="0" value={v.initial} onChange={(e) => set('initial', e.target.value)} />}</Field>}</div>
        <Field label="Target date (optional)" error={err.date}>{(p) => <input {...p} type="date" className="input" value={v.date} onChange={(e) => set('date', e.target.value)} />}</Field>
        <Field label="Description (optional)">{(p) => <textarea {...p} className="input" rows={2} maxLength={300} value={v.description} onChange={(e) => set('description', e.target.value)} />}</Field>
      </form>
    </Modal>
  );
}

function ContribModal({ goal, mode, onClose }) {
  const { actions, today, fmt, contributions } = useData(); const toast = useToast();
  const [amt, setAmt] = useState(''); const [note, setNote] = useState(''); const [err, setErr] = useState('');
  useEffect(() => { setAmt(''); setNote(''); setErr(''); }, [goal, mode]);
  const [save, busy] = useSubmit(async () => {
    const e = validateAmount(amt); if (e) { setErr(e); return; } const n = parseAmount(amt);
    if (mode === 'withdraw' && n > Number(goal.current_amount)) { setErr(`You only have ${fmt(goal.current_amount)} in this goal.`); return; }
    try { await actions.addContribution(goal.id, mode === 'withdraw' ? -n : n, note.trim(), today); toast.success(mode === 'withdraw' ? 'Money taken out of the goal' : 'Added to your goal'); onClose(); } catch (x) { setErr(x.message); }
  });
  const recent = goal ? contributions.filter((c) => c.goal_id === goal.id).slice(0, 4) : [];
  return (
    <Modal open={Boolean(goal)} onClose={onClose} title={goal ? `${mode === 'withdraw' ? 'Take out of' : 'Add to'} ${goal.title}` : ''} footer={<Button onClick={save} loading={busy}>{mode === 'withdraw' ? 'Take out' : 'Add money'}</Button>}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }} noValidate>
        <Field label="Amount" error={err}>{(p) => <input {...p} data-autofocus className="input num text-xl font-bold" inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value)} />}</Field>
        <Field label="Note (optional)">{(p) => <input {...p} className="input" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
        {mode !== 'withdraw' && <p className="text-3 text-xs">Money you add here is set aside and reduces your available balance.</p>}
        {recent.length > 0 && <div><p className="label">Recent</p><ul className="text-2 space-y-1 text-sm">{recent.map((c) => <li key={c.id} className="num flex justify-between"><span>{fmtDate(c.contributed_on, today)}{c.note ? ` · ${c.note}` : ''}</span><span>{Number(c.amount) > 0 ? '+' : '−'}{fmt(Math.abs(c.amount))}</span></li>)}</ul></div>}
      </form>
    </Modal>
  );
}

export default function Goals() {
  useDocumentTitle('Savings goals');
  const { goals, today, fmt, actions } = useData(); const { ask } = useCoach(); const toast = useToast();
  const [modal, setModal] = useState({ open: false, editing: null }); const [contrib, setContrib] = useState({ goal: null, mode: 'add' }); const [del, setDel] = useState(null);
  const [doDel, busy] = useSubmit(async () => { try { await actions.deleteGoal(del.id); toast.success('Goal deleted'); setDel(null); } catch (e) { toast.error(e.message); } });
  return (
    <div>
      <PageHeader title="Savings goals" subtitle="Small, steady contributions add up." actions={<><Button variant="soft" onClick={() => ask('How can I save more?', 'help_save')}><Sparkles className="h-4 w-4" /> Help me save</Button><Button onClick={() => setModal({ open: true, editing: null })}><Plus className="h-4 w-4" /> New goal</Button></>} />
      {!goals.length ? <div className="card"><EmptyState icon={PiggyBank} title="No goals yet" text="Pick something you want — a trip, a laptop, a safety net — and track it here." action={<Button onClick={() => setModal({ open: true, editing: null })}>Create your first goal</Button>} /></div> : (
        <div className="grid gap-4 md:grid-cols-2">{goals.map((g) => { const p = goalPlan(g, today); return (
          <article key={g.id} className="card p-5">
            <div className="flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="truncate text-base font-bold">{g.title}</h3>{g.description && <p className="text-3 truncate text-xs">{g.description}</p>}</div>{p.done ? <Badge tone="good">Reached 🎉</Badge> : p.overdue ? <Badge tone="warn">Past target date</Badge> : g.target_date ? <Badge tone="info">by {fmtDate(g.target_date, null, { withYear: true })}</Badge> : null}</div>
            <p className="num mt-4 text-2xl font-extrabold">{fmt(p.current)} <span className="text-3 text-base font-semibold">of {fmt(p.target)}</span></p>
            <div className="my-3"><ProgressBar pct={p.pct} state={p.done ? 'done' : 'ok'} label={`${g.title} progress`} /></div>
            <p className="text-2 num text-sm">{Math.round(p.pct)}% saved{!p.done && ` · ${fmt(p.remaining)} to go`}</p>
            {p.perMonth > 0 && <p className="text-3 mt-1 text-xs">About {fmt(p.perMonth)} a month would reach it{p.monthsLeft ? ` in ${p.monthsLeft} month${p.monthsLeft > 1 ? 's' : ''}` : ''}. An estimate, not a promise.</p>}
            <div className="mt-4 flex flex-wrap gap-2"><Button size="sm" onClick={() => setContrib({ goal: g, mode: 'add' })}><Plus className="h-3.5 w-3.5" /> Add money</Button>{p.current > 0 && <Button size="sm" variant="ghost" onClick={() => setContrib({ goal: g, mode: 'withdraw' })} aria-label={`Take money out of ${g.title}`}><Minus className="h-3.5 w-3.5" /></Button>}<Button size="sm" variant="soft" onClick={() => ask(`Help me plan my ${g.title} goal.`, 'help_save')}><Sparkles className="h-3.5 w-3.5" /> Plan</Button><Button size="sm" variant="ghost" onClick={() => setModal({ open: true, editing: g })} aria-label={`Edit ${g.title}`}><Pencil className="h-3.5 w-3.5" /></Button><Button size="sm" variant="danger-soft" onClick={() => setDel(g)} aria-label={`Delete ${g.title}`}><Trash2 className="h-3.5 w-3.5" /></Button></div>
          </article>); })}</div>)}
      <GoalModal open={modal.open} editing={modal.editing} onClose={() => setModal((m) => ({ ...m, open: false }))} />
      <ContribModal goal={contrib.goal} mode={contrib.mode} onClose={() => setContrib((c) => ({ ...c, goal: null }))} />
      <ConfirmModal open={Boolean(del)} title="Delete this goal?" message="The saved amount goes back to your available balance." onClose={() => setDel(null)} onConfirm={doDel} busy={busy} />
    </div>
  );
}
