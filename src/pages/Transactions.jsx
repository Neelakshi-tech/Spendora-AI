import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Download, FileUp, Pencil, Plus, ReceiptText, Search, Trash2 } from 'lucide-react';
import { Button, ConfirmModal, EmptyState, Field, Modal, PageHeader } from '../components/ui';
import TransactionRow, { CategoryIcon } from '../components/TransactionRow';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { useQuickAdd } from '../context/QuickAddContext';
import { CSV_TEMPLATE, downloadFile, parseTransactionsCSV, transactionsCSV } from '../lib/csv';
import { PAYMENT_METHODS } from '../lib/validate';
import { fmtDate } from '../lib/dates';
import { useDocumentTitle, useSubmit } from '../lib/hooks';

function ImportModal({ open, onClose }) {
  const { categories, actions } = useData(); const toast = useToast();
  const [parsed, setParsed] = useState(null); const [name, setName] = useState(''); const [defType, setDefType] = useState('expense'); const [text, setText] = useState('');
  const reparse = (t, d) => setParsed(parseTransactionsCSV(t, { categories, defaultType: d }));
  const onFile = async (e) => { const f = e.target.files?.[0]; if (!f) return; if (f.size > 2e6) { toast.error('That file is over 2 MB.'); return; } const t = await f.text(); setName(f.name); setText(t); reparse(t, defType); };
  const good = parsed?.rows.filter((r) => r.ok) || []; const bad = parsed?.rows.filter((r) => !r.ok) || [];
  const [run, busy] = useSubmit(async () => {
    try { const n = await actions.importTransactions(good.map(({ data: { categoryName, ...d } }) => d)); toast.success(`Imported ${n} transaction${n === 1 ? '' : 's'}`); setParsed(null); setText(''); onClose(); } catch (e) { toast.error(e.message); }
  });
  return (
    <Modal open={open} onClose={onClose} title="Import from CSV" wide footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={run} loading={busy} disabled={!good.length}>Import {good.length || ''} row{good.length === 1 ? '' : 's'}</Button></>}>
      <div className="space-y-4">
        <p className="text-2 text-sm">Export a statement or sheet as CSV with columns like <b>Date, Description, Amount</b> (Type, Category and Payment method are optional). Dates like 25/12/2026 are read day-first. Nothing is uploaded until you press Import.</p>
        <div className="flex flex-wrap gap-2"><label className="btn btn-soft cursor-pointer"><FileUp className="h-4 w-4" /> Choose CSV file<input type="file" accept=".csv,text/csv" className="sr-only" onChange={onFile} /></label><Button variant="ghost" onClick={() => downloadFile('spendora-template.csv', CSV_TEMPLATE)}>Download template</Button>{name && <span className="text-2 self-center text-sm">{name}</span>}</div>
        {parsed?.missing.length > 0 && <p className="rounded-xl px-3 py-2 text-sm" style={{ background: 'var(--bad-soft)', color: 'var(--bad)' }} role="alert">Could not find these columns: {parsed.missing.join(', ')}.</p>}
        {parsed && !parsed.missing.length && (<>
          <Field label="Rows without a type (or debit/credit) are">{(p) => <select {...p} className="input" value={defType} onChange={(e) => { setDefType(e.target.value); reparse(text, e.target.value); }}><option value="expense">Expenses</option><option value="income">Income</option></select>}</Field>
          <p className="text-sm"><b style={{ color: 'var(--good)' }}>{good.length} ready</b>{bad.length > 0 && <> · <b style={{ color: 'var(--bad)' }}>{bad.length} will be skipped</b></>}</p>
          {bad.length > 0 && <ul className="text-2 max-h-28 overflow-y-auto text-xs">{bad.slice(0, 20).map((r) => <li key={r.line}>Line {r.line}: {r.error}</li>)}</ul>}
          <div className="card-flat max-h-52 overflow-y-auto p-2">{good.slice(0, 8).map((r) => <div key={r.line} className="flex justify-between gap-3 px-2 py-1.5 text-sm"><span className="truncate">{r.data.transaction_date} · {r.data.description}</span><span className="num shrink-0 font-semibold">{r.data.type === 'income' ? '+' : '−'}{r.data.amount}</span></div>)}{good.length > 8 && <p className="text-3 px-2 py-1 text-xs">…and {good.length - 8} more</p>}</div>
        </>)}
      </div>
    </Modal>
  );
}

export default function Transactions() {
  useDocumentTitle('Transactions');
  const { transactions, categories, categoryById, today, fmt, actions } = useData(); const toast = useToast(); const { openAdd, openEdit, openSms } = useQuickAdd();
  const [f, setF] = useState({ q: '', type: '', cat: '', pay: '', from: '', to: '' });
  const [limit, setLimit] = useState(40); const [detail, setDetail] = useState(null); const [del, setDel] = useState(null); const [imp, setImp] = useState(false);
  const set = (k, v) => { setF((p) => ({ ...p, [k]: v })); setLimit(40); };
  const list = useMemo(() => { const q = f.q.trim().toLowerCase(); return transactions.filter((t) => (!q || t.description.toLowerCase().includes(q) || (t.notes || '').toLowerCase().includes(q) || String(t.amount).includes(q)) && (!f.type || t.type === f.type) && (!f.cat || (f.cat === 'none' ? !t.category_id : t.category_id === f.cat)) && (!f.pay || t.payment_method === f.pay) && (!f.from || t.transaction_date >= f.from) && (!f.to || t.transaction_date <= f.to)); }, [transactions, f]);
  const active = Object.values(f).some(Boolean);
  const sums = useMemo(() => list.reduce((s, t) => { s[t.type] += Number(t.amount); return s; }, { income: 0, expense: 0 }), [list]);
  const [doDelete, deleting] = useSubmit(async () => { try { await actions.deleteTransaction(del.id); toast.success('Transaction deleted'); setDel(null); setDetail(null); } catch (e) { toast.error(e.message); } });
  const cat = detail && categoryById.get(detail.category_id);

  return (
    <div>
      <PageHeader title="Transactions" subtitle={`${transactions.length} recorded`} actions={<><Link to="/reports"><Button variant="ghost"><BarChart3 className="h-4 w-4" /> Reports</Button></Link><Button variant="ghost" onClick={openSms}>Paste SMS</Button><Button variant="ghost" onClick={() => setImp(true)}><FileUp className="h-4 w-4" /> Import CSV</Button><Button variant="ghost" disabled={!list.length} onClick={() => downloadFile(`spendora-transactions-${today}.csv`, transactionsCSV(list, categories))}><Download className="h-4 w-4" /> Export</Button><Button onClick={openAdd}><Plus className="h-4 w-4" /> Add</Button></>} />
      <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative sm:col-span-2"><Search className="text-3 pointer-events-none absolute left-3 top-3.5 h-4 w-4" /><input className="input pl-9" placeholder="Search description, notes or amount" aria-label="Search transactions" value={f.q} onChange={(e) => set('q', e.target.value)} /></div>
        <select className="input" aria-label="Filter by type" value={f.type} onChange={(e) => set('type', e.target.value)}><option value="">All types</option><option value="expense">Expenses</option><option value="income">Income</option></select>
        <select className="input" aria-label="Filter by category" value={f.cat} onChange={(e) => set('cat', e.target.value)}><option value="">All categories</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}<option value="none">Uncategorized</option></select>
        <select className="input" aria-label="Filter by payment method" value={f.pay} onChange={(e) => set('pay', e.target.value)}><option value="">All payment methods</option>{PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}</select>
        <div className="grid grid-cols-2 gap-2 sm:col-span-2 lg:col-span-3"><input type="date" className="input" aria-label="From date" value={f.from} max={f.to || undefined} onChange={(e) => set('from', e.target.value)} /><input type="date" className="input" aria-label="To date" value={f.to} min={f.from || undefined} onChange={(e) => set('to', e.target.value)} /></div>
        {active && <div className="flex items-center justify-between gap-3 sm:col-span-2 lg:col-span-3"><p className="text-2 num text-sm">{list.length} match · in {fmt(sums.income)} · out {fmt(sums.expense)}</p><button className="text-sm font-semibold" style={{ color: 'var(--accent)' }} onClick={() => { setF({ q: '', type: '', cat: '', pay: '', from: '', to: '' }); setLimit(40); }}>Clear filters</button></div>}
      </div>
      <div className="card p-2 sm:p-3">
        {!transactions.length ? <EmptyState icon={ReceiptText} title="No transactions yet" text="Add your first expense or import a CSV from your bank." action={<Button onClick={openAdd}>Add transaction</Button>} />
          : !list.length ? <EmptyState icon={Search} title="Nothing matches" text="Try a different search or clear the filters." />
          : <>{list.slice(0, limit).map((t) => <TransactionRow key={t.id} t={t} showMethod onClick={() => setDetail(t)} />)}{list.length > limit && <div className="p-3 text-center"><Button variant="soft" onClick={() => setLimit(limit + 40)}>Show more ({list.length - limit} left)</Button></div>}</>}
      </div>

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title="Transaction details" footer={detail && <><Button variant="danger-soft" onClick={() => setDel(detail)}><Trash2 className="h-4 w-4" /> Delete</Button><Button onClick={() => { const t = detail; setDetail(null); openEdit(t); }}><Pencil className="h-4 w-4" /> Edit</Button></>}>
        {detail && <div className="space-y-4"><div className="flex items-center gap-3"><CategoryIcon category={cat} size={48} /><div><p className="font-bold">{detail.description}</p><p className="text-3 text-sm">{detail.type === 'income' ? 'Income' : cat?.name || 'Uncategorized'}</p></div><p className="num ml-auto text-2xl font-extrabold" style={{ color: detail.type === 'income' ? 'var(--good)' : 'var(--text)' }}>{detail.type === 'income' ? '+' : '−'}{fmt(detail.amount)}</p></div>
          <dl className="card-flat grid grid-cols-2 gap-3 p-4 text-sm"><div><dt className="text-3 text-xs">Date</dt><dd className="font-semibold">{fmtDate(detail.transaction_date, today, { withYear: true })}</dd></div><div><dt className="text-3 text-xs">Paid with</dt><dd className="font-semibold">{detail.payment_method}</dd></div>{detail.notes && <div className="col-span-2"><dt className="text-3 text-xs">Notes</dt><dd>{detail.notes}</dd></div>}</dl></div>}
      </Modal>
      <ConfirmModal open={Boolean(del)} title="Delete this transaction?" message={del ? `“${del.description}” (${fmt(del.amount)}) will be removed permanently and your totals will update.` : ''} onClose={() => setDel(null)} onConfirm={doDelete} busy={deleting} />
      <ImportModal open={imp} onClose={() => setImp(false)} />
    </div>
  );
}
