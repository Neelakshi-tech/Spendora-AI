import { useEffect, useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { Button, Field, Modal } from './ui';
import { categoryIcon } from './icons';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { PAYMENT_METHODS, parseAmount, validateTransaction } from '../lib/validate';
import { suggestCategoryName } from '../lib/categoryHint';
import { useSubmit } from '../lib/hooks';

const blank = (today, pay) => ({ type: 'expense', amount: '', description: '', category_id: '', transaction_date: today, payment_method: pay || 'UPI', notes: '' });

/** One form for quick-add, add and edit. */
export default function TransactionModal({ open, onClose, editing }) {
  const { categories, today, actions, transactions, fmt } = useData();
  const toast = useToast();
  const lastPay = transactions[0]?.payment_method;
  const [v, setV] = useState(() => blank(today, lastPay));
  const [errors, setErrors] = useState({});
  const [touchedCategory, setTouchedCategory] = useState(false);
  const [showNotes, setShowNotes] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({}); setTouchedCategory(Boolean(editing));
    if (editing) { setV({ type: editing.type, amount: String(editing.amount), description: editing.description, category_id: editing.category_id || '', transaction_date: editing.transaction_date, payment_method: editing.payment_method, notes: editing.notes || '' }); setShowNotes(Boolean(editing.notes)); }
    else { setV(blank(today, lastPay)); setShowNotes(false); }
  }, [open, editing, today, lastPay]);

  const set = (k, val) => setV((p) => ({ ...p, [k]: val }));
  const hint = useMemo(() => suggestCategoryName(v.description), [v.description]);
  const hintCat = hint && categories.find((c) => c.name === hint);
  // Auto-pick the suggested category until the user chooses one themselves.
  useEffect(() => { if (open && !touchedCategory && hintCat && v.type === 'expense') setV((p) => (p.category_id === hintCat.id ? p : { ...p, category_id: hintCat.id })); }, [hintCat, touchedCategory, open, v.type]);

  const [save, busy] = useSubmit(async (another) => {
    const e = validateTransaction(v); setErrors(e);
    if (Object.keys(e).length) return;
    const payload = { type: v.type, amount: parseAmount(v.amount), description: v.description.trim(), category_id: v.category_id || null, transaction_date: v.transaction_date, payment_method: v.payment_method, notes: v.notes.trim() || null };
    try {
      if (editing) { await actions.updateTransaction(editing.id, payload); toast.success('Transaction updated'); onClose(); }
      else { await actions.addTransaction(payload); toast.success(`${v.type === 'income' ? 'Income' : 'Expense'} of ${fmt(payload.amount)} added`); if (another) { setV(blank(today, v.payment_method)); setTouchedCategory(false); } else onClose(); }
    } catch (err) { toast.error(err.message); }
  });

  const isExpense = v.type === 'expense';
  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit transaction' : 'Quick add'}
      footer={<>{!editing && <Button variant="ghost" onClick={() => save(true)} disabled={busy}>Save & add another</Button>}<Button onClick={() => save(false)} loading={busy}>{editing ? 'Save changes' : isExpense ? 'Add expense' : 'Add income'}</Button></>}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save(false); }} noValidate>
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Transaction type">
          {['expense', 'income'].map((t) => (
            <button key={t} type="button" aria-pressed={v.type === t} onClick={() => set('type', t)} className="rounded-2xl py-2.5 text-sm font-bold capitalize transition-colors"
              style={v.type === t ? { background: t === 'expense' ? 'var(--bad-soft)' : 'var(--good-soft)', color: t === 'expense' ? 'var(--bad)' : 'var(--good)', border: `1px solid ${t === 'expense' ? 'var(--bad)' : 'var(--good)'}` } : { border: '1px solid var(--border-strong)', color: 'var(--text-2)' }}>{t}</button>
          ))}
        </div>
        <Field label="Amount" error={errors.amount}>
          {(p) => <input {...p} data-autofocus className="input num text-xl font-bold" inputMode="decimal" placeholder="0" autoComplete="off" value={v.amount} onChange={(e) => set('amount', e.target.value)} />}
        </Field>
        <Field label="What was it for?" error={errors.description} hint={hintCat && !touchedCategory && isExpense ? `Suggested category: ${hintCat.name}` : undefined}>
          {(p) => <input {...p} className="input" placeholder={isExpense ? 'e.g. Lunch at canteen' : 'e.g. Monthly allowance'} maxLength={120} value={v.description} onChange={(e) => set('description', e.target.value)} />}
        </Field>
        <div>
          <span className="label">Category</span>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => { const Icon = categoryIcon(c.icon); const on = v.category_id === c.id; return (
              <button key={c.id} type="button" aria-pressed={on} className="chip" onClick={() => { set('category_id', on ? '' : c.id); setTouchedCategory(true); }}>
                {on ? <Check className="h-3.5 w-3.5" /> : <Icon className="h-3.5 w-3.5" style={{ color: c.color }} />}{c.name}
              </button>); })}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date" error={errors.transaction_date}>{(p) => <input {...p} type="date" className="input" value={v.transaction_date} onChange={(e) => set('transaction_date', e.target.value)} />}</Field>
          <Field label="Paid with">{(p) => <select {...p} className="input" value={v.payment_method} onChange={(e) => set('payment_method', e.target.value)}>{PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}</select>}</Field>
        </div>
        {showNotes
          ? <Field label="Notes (optional)" error={errors.notes}>{(p) => <textarea {...p} className="input" rows={2} maxLength={500} value={v.notes} onChange={(e) => set('notes', e.target.value)} />}</Field>
          : <button type="button" className="text-sm font-semibold" style={{ color: 'var(--accent)' }} onClick={() => setShowNotes(true)}>+ Add a note</button>}
        <button type="submit" className="hidden" />
      </form>
    </Modal>
  );
}
