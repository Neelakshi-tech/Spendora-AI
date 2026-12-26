import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Delete } from 'lucide-react';
import { Button, Field, Modal } from './ui';
import { categoryIcon } from './icons';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { PAYMENT_METHODS, parseAmount, validateAmount, validateTransaction } from '../lib/validate';
import { suggestCategoryName } from '../lib/categoryHint';
import { useSubmit } from '../lib/hooks';

const blank = (today, pay) => ({ type: 'expense', amount: '', description: '', category_id: '', transaction_date: today, payment_method: pay || 'UPI', notes: '' });

/** Full form — used when editing an existing transaction. */
function EditForm({ open, onClose, editing }) {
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
    <Modal open={open} onClose={onClose} title="Edit transaction"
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

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'];

/** New transaction in about 3 taps: type the amount, tap a category — it saves. */
function QuickPad({ open, onClose, onSms }) {
  const { categories, transactions, today, actions, fmt } = useData();
  const toast = useToast();
  const [type, setType] = useState('expense');
  const [amount, setAmount] = useState('');
  const [desc, setDesc] = useState('');
  const [details, setDetails] = useState(false);
  const [date, setDate] = useState(today);
  const [pay, setPay] = useState('UPI');
  const [notes, setNotes] = useState('');
  const [hint, setHint] = useState('');
  const lastPay = transactions[0]?.payment_method;

  useEffect(() => { if (open) { setType('expense'); setAmount(''); setDesc(''); setDetails(false); setDate(today); setPay(lastPay || 'UPI'); setNotes(''); setHint(''); } }, [open, today, lastPay]);

  // Most-used categories first, so your usual one is under your thumb.
  const sorted = useMemo(() => {
    const n = new Map(); for (const t of transactions.slice(0, 400)) if (t.type === 'expense' && t.category_id) n.set(t.category_id, (n.get(t.category_id) || 0) + 1);
    return [...categories].sort((a, b) => (n.get(b.id) || 0) - (n.get(a.id) || 0) || a.name.localeCompare(b.name));
  }, [categories, transactions]);
  const suggested = useMemo(() => { const name = suggestCategoryName(desc); return name ? categories.find((c) => c.name === name)?.id : null; }, [desc, categories]);

  const press = useCallback((k) => {
    setHint('');
    setAmount((a) => {
      if (k === 'back') return a.slice(0, -1);
      if (k === '.') return a.includes('.') ? a : (a || '0') + '.';
      if (a.includes('.') && a.split('.')[1].length >= 2) return a;
      if (a === '0') return k;
      return a.length >= 10 ? a : a + k;
    });
  }, []);

  // Physical keyboard works too (when you're not typing in a text box).
  useEffect(() => {
    if (!open) return undefined;
    const h = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName) || e.ctrlKey || e.metaKey) return;
      if (/^[0-9.]$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('back');
    };
    document.addEventListener('keydown', h); return () => document.removeEventListener('keydown', h);
  }, [open, press]);

  const [save, busy] = useSubmit(async (categoryId) => {
    const err = validateAmount(amount);
    if (err) { setHint(amount ? err : 'Type the amount first'); return; }
    const cat = categories.find((c) => c.id === categoryId);
    const description = desc.trim() || (type === 'income' ? 'Income' : cat?.name || 'Expense');
    const row = { type, amount: parseAmount(amount), description, category_id: type === 'expense' ? categoryId || null : null, transaction_date: date, payment_method: pay, notes: notes.trim() || null };
    const dErr = validateTransaction({ ...row, amount });
    if (dErr.description || dErr.transaction_date || dErr.notes) { setHint(Object.values(dErr)[0]); return; }
    try {
      const saved = await actions.addTransaction(row);
      toast.success(`${type === 'income' ? 'Income' : 'Expense'} ${fmt(row.amount)} added`, { action: { label: 'Undo', onClick: () => actions.deleteTransaction(saved.id).catch((e) => toast.error(e.message)) } });
      onClose();
    } catch (e) { toast.error(e.message); }
  });

  const isExpense = type === 'expense';
  const onChip = (id) => (details ? setSelected(id) : save(id));
  const [selected, setSelected] = useState(null);
  useEffect(() => { if (open) setSelected(null); }, [open]);

  return (
    <Modal open={open} onClose={onClose} title="Add">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Transaction type">
          {['expense', 'income'].map((t) => (
            <button key={t} type="button" aria-pressed={type === t} onClick={() => setType(t)} className="rounded-2xl py-2 text-sm font-bold capitalize"
              style={type === t ? { background: t === 'expense' ? 'var(--bad-soft)' : 'var(--good-soft)', color: t === 'expense' ? 'var(--bad)' : 'var(--good)', border: `1px solid ${t === 'expense' ? 'var(--bad)' : 'var(--good)'}` } : { border: '1px solid var(--border-strong)', color: 'var(--text-2)' }}>{t}</button>
          ))}
        </div>

        <div className="text-center" aria-live="polite">
          <p className="num font-display text-5xl font-extrabold leading-none" aria-label={`Amount ${amount || 0}`}>{amount ? amount : <span className="text-3">0</span>}</p>
          <p className="mt-2 h-4 text-xs font-semibold" style={{ color: 'var(--bad)' }} role="alert">{hint}</p>
        </div>

        <input className="input" placeholder={isExpense ? 'What for? (optional) e.g. Lunch' : 'Source (optional) e.g. Allowance'} aria-label="Description" maxLength={120} value={desc} onChange={(e) => setDesc(e.target.value)} />

        <div className="mx-auto grid max-w-xs grid-cols-3 gap-2" role="group" aria-label="Number pad">
          {KEYS.map((k) => (
            <button key={k} type="button" aria-label={k === 'back' ? 'Delete' : k} onClick={() => press(k)} className="card-flat flex h-12 items-center justify-center rounded-2xl text-xl font-bold active:scale-95">{k === 'back' ? <Delete className="h-5 w-5" /> : k}</button>
          ))}
        </div>

        {isExpense ? (
          <div>
            <p className="label">{details ? 'Pick a category' : 'Tap a category to save'}</p>
            <div className="flex flex-wrap gap-2">
              {sorted.map((c) => { const Icon = categoryIcon(c.icon); const on = (details ? selected : suggested) === c.id; return (
                <button key={c.id} type="button" disabled={busy} aria-pressed={on} className="chip !py-2" onClick={() => onChip(c.id)}><Icon className="h-3.5 w-3.5" style={{ color: c.color }} />{c.name}</button>); })}
            </div>
          </div>
        ) : null}

        {details && (
          <div className="card-flat space-y-3 p-3.5">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Date">{(p) => <input {...p} type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
              <Field label="Paid with">{(p) => <select {...p} className="input" value={pay} onChange={(e) => setPay(e.target.value)}>{PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}</select>}</Field>
            </div>
            <Field label="Note (optional)">{(p) => <input {...p} className="input" maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />}</Field>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-3 text-sm font-semibold" style={{ color: 'var(--accent)' }}>
            <button type="button" onClick={() => setDetails(!details)}>{details ? 'Hide details' : 'More details'}</button>
            <button type="button" onClick={onSms}>Paste a bank SMS</button>
          </div>
          {(details || !isExpense) && <Button onClick={() => save(selected)} loading={busy}>{isExpense ? 'Save' : 'Save income'}</Button>}
          {!details && isExpense && <Button variant="ghost" size="sm" onClick={() => save(null)} disabled={busy}>Save without category</Button>}
        </div>
      </div>
    </Modal>
  );
}

/** Add (new) or edit (existing) a transaction. */
export default function TransactionModal({ open, onClose, editing, onSms }) {
  return editing ? <EditForm open={open} onClose={onClose} editing={editing} /> : <QuickPad open={open} onClose={onClose} onSms={onSms} />;
}
