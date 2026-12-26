import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { Button, Modal } from './ui';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { parseSms, splitMessages } from '../lib/smsParse';
import { useSubmit } from '../lib/hooks';

/** The user pastes bank / UPI SMS text; we read it in the browser and show a preview before saving. */
export default function SmsImportModal({ open, onClose }) {
  const { categories, today, actions, fmt, transactions } = useData(); const toast = useToast();
  const [text, setText] = useState(''); const [rows, setRows] = useState(null);
  useEffect(() => { if (open) { setText(''); setRows(null); } }, [open]);

  const read = () => {
    const parsed = splitMessages(text).map((raw, i) => ({ i, raw, r: parseSms(raw, today) }));
    setRows(parsed.map(({ i, raw, r }) => {
      if (!r.ok) return { i, raw, ok: false, reason: r.reason };
      const dup = transactions.some((t) => t.transaction_date === r.date && Number(t.amount) === r.amount && t.type === r.type);
      return { i, raw, ok: true, include: !dup, dup, type: r.type, amount: r.amount, description: r.description, date: r.date, category_id: categories.find((c) => c.name === r.categoryName)?.id || '' };
    }));
  };
  const upd = (i, patch) => setRows((l) => l.map((x) => (x.i === i ? { ...x, ...patch } : x)));
  const chosen = (rows || []).filter((r) => r.ok && r.include);

  const [run, busy] = useSubmit(async () => {
    try {
      const n = await actions.importTransactions(chosen.map((r) => ({ type: r.type, amount: r.amount, description: r.description.trim().slice(0, 120) || 'Bank payment', transaction_date: r.date, category_id: r.type === 'expense' ? r.category_id || null : null, payment_method: 'UPI', notes: 'From pasted SMS' })));
      toast.success(`Added ${n} transaction${n === 1 ? '' : 's'}`); onClose();
    } catch (e) { toast.error(e.message); }
  });

  return (
    <Modal open={open} onClose={onClose} title="Paste bank SMS" wide footer={rows ? <><Button variant="ghost" onClick={() => setRows(null)}>Back</Button><Button onClick={run} loading={busy} disabled={!chosen.length}>Add {chosen.length || ''} transaction{chosen.length === 1 ? '' : 's'}</Button></> : <Button onClick={read} disabled={!text.trim()}>Read messages</Button>}>
      {!rows ? (
        <div className="space-y-3">
          <textarea data-autofocus className="input" rows={7} aria-label="Pasted SMS text" placeholder={'Paste one or more messages, e.g.\nRs.250 debited from A/c XX1234 to VPA swiggy@icici on 05-03-26'} value={text} onChange={(e) => setText(e.target.value)} />
          <p className="text-2 flex gap-2 text-xs leading-relaxed"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--good)' }} /> Spendora only reads what you paste, here in your browser, and shows a preview first. OTP messages are skipped. Paste only transaction messages.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {rows.map((r) => r.ok ? (
            <li key={r.i} className="card-flat space-y-2 p-3">
              <label className="flex items-center gap-3"><input type="checkbox" className="h-4 w-4 accent-[var(--accent)]" checked={r.include} onChange={(e) => upd(r.i, { include: e.target.checked })} aria-label={`Include ${r.description}`} />
                <span className="num font-bold" style={{ color: r.type === 'income' ? 'var(--good)' : 'var(--text)' }}>{r.type === 'income' ? '+' : '−'}{fmt(r.amount)}</span><span className="text-3 text-xs">{r.date}</span>{r.dup && <span className="badge badge-warn">May already exist</span>}</label>
              <div className="grid gap-2 sm:grid-cols-2"><input className="input" aria-label="Description" value={r.description} maxLength={120} onChange={(e) => upd(r.i, { description: e.target.value })} />
                {r.type === 'expense' && <select className="input" aria-label="Category" value={r.category_id} onChange={(e) => upd(r.i, { category_id: e.target.value })}><option value="">No category</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}</div>
            </li>
          ) : <li key={r.i} className="text-2 rounded-2xl px-3 py-2.5 text-sm" style={{ background: 'var(--warn-soft)' }}><b>Skipped:</b> {r.reason}<br /><span className="text-3 text-xs">{r.raw.slice(0, 90)}{r.raw.length > 90 ? '…' : ''}</span></li>)}
        </ul>
      )}
    </Modal>
  );
}
