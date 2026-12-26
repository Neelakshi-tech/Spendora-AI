import { useEffect, useMemo, useState } from 'react';
import { BellRing, CalendarClock, Check, Info, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
import { Badge } from '../components/Badge';
import { Button, ConfirmModal, EmptyState, Field, Modal, PageHeader, Segmented } from '../components/ui';
import { useData } from '../context/DataContext';
import { useCoach } from '../context/CoachContext';
import { useToast } from '../context/ToastContext';
import { billBuckets, nextDueDate } from '../lib/calc';
import { BILL_KINDS } from '../lib/billKinds';
import { fmtDate, relativeDue } from '../lib/dates';
import { PAYMENT_METHODS, parseAmount, validateAmount, validateDate } from '../lib/validate';
import { useDocumentTitle, useSubmit } from '../lib/hooks';

const KINDS = BILL_KINDS;
const FREQ = [['once', 'One time'], ['weekly', 'Weekly'], ['monthly', 'Monthly'], ['quarterly', 'Every 3 months'], ['yearly', 'Yearly']];
const kindLabel = (k) => KINDS.find((x) => x[0] === k)?.[1] || 'Other';

function BillModal({ open, onClose, editing }) {
  const { actions, today } = useData(); const toast = useToast();
  const blank = { title: '', kind: 'other', amount: '', due_date: today, frequency: 'monthly', notes: '', auto_log: false };
  const [v, setV] = useState(blank); const [err, setErr] = useState({});
  useEffect(() => { if (open) { setErr({}); setV(editing ? { title: editing.title, kind: editing.kind, amount: String(editing.amount), due_date: editing.due_date, frequency: editing.frequency, notes: editing.notes || '', auto_log: Boolean(editing.auto_log) } : { ...blank, due_date: today }); } // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing]);
  const set = (k, x) => setV((p) => ({ ...p, [k]: x }));
  const [save, busy] = useSubmit(async () => {
    const e = {}; if (!v.title.trim()) e.title = 'Give it a title.'; const a = validateAmount(v.amount); if (a) e.amount = a; const d = validateDate(v.due_date, { allowFarFuture: true }); if (d) e.due_date = d;
    setErr(e); if (Object.keys(e).length) return;
    const p = { title: v.title.trim(), kind: v.kind, amount: parseAmount(v.amount), due_date: v.due_date, frequency: v.frequency, notes: v.notes.trim() || null };
    if (v.auto_log || editing?.auto_log !== undefined) p.auto_log = v.auto_log;
    try { if (editing) await actions.updateBill(editing.id, p); else await actions.addBill({ ...p, status: 'pending' }); toast.success(editing ? 'Reminder updated' : 'Reminder added'); onClose(); } catch (x) { toast.error(x.message); }
  });
  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit reminder' : 'New reminder'} footer={<Button onClick={save} loading={busy}>{editing ? 'Save changes' : 'Add reminder'}</Button>}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(); }} noValidate>
        <Field label="Title" error={err.title}>{(p) => <input {...p} data-autofocus className="input" placeholder="e.g. Hostel fees – Term 2" maxLength={80} value={v.title} onChange={(e) => set('title', e.target.value)} />}</Field>
        <div className="grid grid-cols-2 gap-3"><Field label="Type">{(p) => <select {...p} className="input" value={v.kind} onChange={(e) => set('kind', e.target.value)}>{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>}</Field><Field label="Amount" error={err.amount}>{(p) => <input {...p} className="input num" inputMode="decimal" value={v.amount} onChange={(e) => set('amount', e.target.value)} />}</Field></div>
        <div className="grid grid-cols-2 gap-3"><Field label="Due date" error={err.due_date}>{(p) => <input {...p} type="date" className="input" value={v.due_date} onChange={(e) => set('due_date', e.target.value)} />}</Field><Field label="Repeats">{(p) => <select {...p} className="input" value={v.frequency} onChange={(e) => set('frequency', e.target.value)}>{FREQ.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>}</Field></div>
        <label className="card-flat flex cursor-pointer items-start gap-3 p-3.5"><input type="checkbox" className="mt-1 h-4 w-4 accent-[var(--accent)]" checked={v.auto_log} onChange={(e) => set('auto_log', e.target.checked)} /><span className="text-sm"><b>Add it to my expenses automatically</b><br /><span className="text-3">On the due date, Spendora records it as an expense (when you open the app) and moves to the next date.</span></span></label>
        <Field label="Notes (optional)">{(p) => <textarea {...p} className="input" rows={2} maxLength={300} value={v.notes} onChange={(e) => set('notes', e.target.value)} />}</Field>
      </form>
    </Modal>
  );
}

function PaidModal({ bill, onClose }) {
  const { actions, categories, today, fmt } = useData(); const toast = useToast();
  const [rec, setRec] = useState(true); const [cat, setCat] = useState(''); const [pay, setPay] = useState('UPI');
  useEffect(() => { if (bill) { setRec(true); setCat(categories.find((c) => c.name === (bill.kind === 'hostel' || bill.kind === 'rent' ? 'Hostel' : bill.kind === 'subscription' ? 'Subscriptions' : 'Bills'))?.id || ''); } }, [bill, categories]);
  const [go, busy] = useSubmit(async () => { try { await actions.markBillPaid(bill, { recordExpense: rec, categoryId: cat, paymentMethod: pay }); toast.success(bill.frequency === 'once' ? 'Marked as paid' : `Marked paid — next due ${fmtDate(nextDueDate(bill.due_date, bill.frequency, today), today, { withYear: true })}`); onClose(); } catch (e) { toast.error(e.message); } });
  return (
    <Modal open={Boolean(bill)} onClose={onClose} title="Mark as paid" footer={<Button onClick={go} loading={busy}><Check className="h-4 w-4" /> Confirm paid</Button>}>
      {bill && <div className="space-y-4"><p className="text-2 text-sm"><b>{bill.title}</b> · {fmt(bill.amount)}</p>
        <label className="card-flat flex cursor-pointer items-start gap-3 p-3.5"><input type="checkbox" className="mt-1 h-4 w-4 accent-[var(--accent)]" checked={rec} onChange={(e) => setRec(e.target.checked)} /><span className="text-sm"><b>Also record it as an expense</b><br /><span className="text-3">Adds {fmt(bill.amount)} to your transactions today so your totals stay right.</span></span></label>
        {rec && <div className="grid grid-cols-2 gap-3"><Field label="Category">{(p) => <select {...p} className="input" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">None</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}</Field><Field label="Paid with">{(p) => <select {...p} className="input" value={pay} onChange={(e) => setPay(e.target.value)}>{PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}</select>}</Field></div>}</div>}
    </Modal>
  );
}

export default function Bills() {
  useDocumentTitle('Bills & reminders');
  const { bills, today, fmt, actions } = useData(); const { ask } = useCoach(); const toast = useToast();
  const [tab, setTab] = useState('upcoming'); const [modal, setModal] = useState({ open: false, editing: null }); const [paying, setPaying] = useState(null); const [del, setDel] = useState(null);
  const b = useMemo(() => billBuckets(bills, today), [bills, today]);
  const list = tab === 'paid' ? b.paid : [...b.overdue, ...b.upcoming];
  const [doDel, busy] = useSubmit(async () => { try { await actions.deleteBill(del.id); toast.success('Reminder deleted'); setDel(null); } catch (e) { toast.error(e.message); } });
  return (
    <div>
      <PageHeader title="Bills & reminders" subtitle="Rent, fees, recharges and subscriptions in one place." actions={<><Button variant="soft" onClick={() => ask('Review my upcoming bills.', 'review_bills')}><Sparkles className="h-4 w-4" /> Review with Buddy</Button><Button onClick={() => setModal({ open: true, editing: null })}><Plus className="h-4 w-4" /> New reminder</Button></>} />
      <p className="text-2 card-flat mb-4 flex items-start gap-2 p-3 text-[13px]"><Info className="mt-0.5 h-4 w-4 shrink-0" /> Overdue and upcoming bills show on your Home screen. To get them by email even when the app is closed, turn on email reminders in Settings.</p>
      <div className="mb-4 flex flex-wrap items-center gap-3"><Segmented label="Show" value={tab} onChange={setTab} options={[{ value: 'upcoming', label: `Upcoming${b.overdue.length ? ` · ${b.overdue.length} overdue` : ''}` }, { value: 'paid', label: 'Paid' }]} /></div>
      {!list.length ? <div className="card"><EmptyState icon={CalendarClock} title={tab === 'paid' ? 'No paid one-time bills yet' : 'Nothing to pay right now'} text={tab === 'paid' ? 'One-time bills you mark as paid are kept here. Repeating bills roll forward to their next date.' : 'Add hostel fees, rent, mess, recharge or subscriptions to get reminded.'} action={tab !== 'paid' && <Button onClick={() => setModal({ open: true, editing: null })}>Add a reminder</Button>} /></div> : (
        <div className="card divide-y p-2" style={{ '--tw-divide-opacity': 1 }}>{list.map((x) => { const od = x.status === 'pending' && x.due_date < today; return (
          <div key={x.id} className="flex flex-wrap items-center gap-3 rounded-2xl p-3 sm:flex-nowrap">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl" style={{ background: od ? 'var(--bad-soft)' : x.status === 'paid' ? 'var(--good-soft)' : 'var(--peach)', color: od ? 'var(--bad)' : x.status === 'paid' ? 'var(--good)' : 'var(--peach-ink)' }}>{x.status === 'paid' ? <Check className="h-5 w-5" /> : <BellRing className="h-5 w-5" />}</span>
            <div className="min-w-0 flex-1"><p className="truncate font-semibold">{x.title}</p><p className="text-3 text-xs">{kindLabel(x.kind)} · {FREQ.find((f) => f[0] === x.frequency)[1]}{x.auto_log ? ' · auto' : ''} · {x.status === 'paid' ? `Paid ${fmtDate(x.last_paid_on, today)}` : fmtDate(x.due_date, today, { withYear: true })}{x.status === 'pending' && x.last_paid_on ? ` · last paid ${fmtDate(x.last_paid_on, today)}` : ''}</p>{x.notes && <p className="text-3 truncate text-xs">{x.notes}</p>}</div>
            <div className="ml-auto flex items-center gap-2"><div className="text-right"><p className="num font-bold">{fmt(x.amount)}</p>{x.status === 'pending' && <Badge tone={od ? 'bad' : x.due_date <= today || relativeDue(x.due_date, today).includes('in 1') ? 'warn' : 'info'}>{relativeDue(x.due_date, today)}</Badge>}</div>
              {x.status === 'pending' && <Button size="sm" onClick={() => setPaying(x)}><Check className="h-3.5 w-3.5" /> Paid</Button>}
              <button className="icon-btn" aria-label={`Edit ${x.title}`} onClick={() => setModal({ open: true, editing: x })}><Pencil className="h-4 w-4" /></button><button className="icon-btn" aria-label={`Delete ${x.title}`} onClick={() => setDel(x)}><Trash2 className="h-4 w-4" /></button></div>
          </div>); })}</div>)}
      <BillModal open={modal.open} editing={modal.editing} onClose={() => setModal((m) => ({ ...m, open: false }))} />
      <PaidModal bill={paying} onClose={() => setPaying(null)} />
      <ConfirmModal open={Boolean(del)} title="Delete this reminder?" message={del ? `“${del.title}” will be removed. Transactions you already recorded stay.` : ''} onClose={() => setDel(null)} onConfirm={doDel} busy={busy} />
    </div>
  );
}
