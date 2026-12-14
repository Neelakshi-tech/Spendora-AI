import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BellRing, CalendarDays, Check, Plus, ShoppingBasket, Trash2, WalletCards, Sparkles } from 'lucide-react';
import RobotMascot from '../components/RobotMascot';

const REMINDERS_KEY = 'spendora_student_reminders_v1';
const LIST_KEY = 'spendora_student_list_v1';
const starterReminders = [
  { id: 'hostel', title: 'Hostel fee', type: 'Hostel', due: '', amount: '', done: false },
  { id: 'mess', title: 'Mess payment', type: 'Mess', due: '', amount: '', done: false },
  { id: 'recharge', title: 'Phone recharge', type: 'Recharge', due: '', amount: '', done: false },
];
const starterList = [
  { id: '1', name: 'Toiletries', checked: false },
  { id: '2', name: 'Laundry detergent', checked: false },
  { id: '3', name: 'Notebook / stationery', checked: false },
];

export default function StudentLife() {
  const [reminders, setReminders] = useState(() => JSON.parse(localStorage.getItem(REMINDERS_KEY) || 'null') || starterReminders);
  const [items, setItems] = useState(() => JSON.parse(localStorage.getItem(LIST_KEY) || 'null') || starterList);
  const [reminderForm, setReminderForm] = useState({ title: '', type: 'Bill', due: '', amount: '' });
  const [newItem, setNewItem] = useState('');

  useEffect(() => localStorage.setItem(REMINDERS_KEY, JSON.stringify(reminders)), [reminders]);
  useEffect(() => localStorage.setItem(LIST_KEY, JSON.stringify(items)), [items]);

  const pending = useMemo(() => reminders.filter((r) => !r.done).length, [reminders]);
  const addReminder = (e) => {
    e.preventDefault();
    if (!reminderForm.title.trim()) return;
    setReminders((prev) => [...prev, { ...reminderForm, id: crypto.randomUUID(), done: false }]);
    setReminderForm({ title: '', type: 'Bill', due: '', amount: '' });
  };
  const addItem = (e) => {
    e.preventDefault();
    if (!newItem.trim()) return;
    setItems((prev) => [...prev, { id: crypto.randomUUID(), name: newItem.trim(), checked: false }]);
    setNewItem('');
  };

  return (
    <div className="space-y-7">
      <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-3xl border border-[var(--sw-border)] bg-gradient-to-br from-[#7956D8] via-[#6254C8] to-[#278CA0] p-6 text-white shadow-xl sm:p-8">
        <div className="absolute -right-10 -top-16 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
        <div className="relative flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
          <div className="max-w-xl">
            <p className="mb-2 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold"><Sparkles size={14}/> Bills & everyday lists</p>
            <h1 className="font-display text-2xl font-bold sm:text-3xl">Remember what needs paying.</h1>
            <p className="mt-2 text-sm leading-6 text-white/80">Keep hostel, mess, recharge and travel payments in one simple place. Make a shopping list before you spend.</p>
            <p className="mt-4 text-sm font-semibold">{pending} reminder{pending === 1 ? '' : 's'} still need your attention</p>
          </div>
          <div className="self-center"><RobotMascot size="lg" thinking showRings /></div>
        </div>
      </motion.section>

      <div className="grid gap-6 xl:grid-cols-2">
        <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .06 }} className="sw-surface rounded-2xl p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between"><div><h2 className="font-display text-lg font-bold">Upcoming payments</h2><p className="mt-1 text-xs text-[var(--sw-text-muted)]">Bills and recurring student expenses</p></div><span className="rounded-xl bg-violet-500/10 p-2.5 text-violet-500"><BellRing size={19}/></span></div>
          <form onSubmit={addReminder} className="grid gap-2 sm:grid-cols-2">
            <input className="sw-input h-10 rounded-xl px-3 text-sm sm:col-span-2" placeholder="e.g. Hostel fee" value={reminderForm.title} onChange={(e) => setReminderForm({ ...reminderForm, title: e.target.value })}/>
            <select className="sw-input h-10 rounded-xl px-3 text-sm" value={reminderForm.type} onChange={(e) => setReminderForm({ ...reminderForm, type: e.target.value })}><option>Bill</option><option>Hostel</option><option>Mess</option><option>Recharge</option><option>Travel</option><option>Subscription</option><option>Other</option></select>
            <input type="date" className="sw-input h-10 rounded-xl px-3 text-sm" value={reminderForm.due} onChange={(e) => setReminderForm({ ...reminderForm, due: e.target.value })}/>
            <input type="number" min="0" className="sw-input h-10 rounded-xl px-3 text-sm" placeholder="Amount (optional ₹)" value={reminderForm.amount} onChange={(e) => setReminderForm({ ...reminderForm, amount: e.target.value })}/>
            <button className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#9567FF] to-[#548CFF] px-4 text-sm font-semibold text-white"><Plus size={16}/> Add reminder</button>
          </form>
          <div className="mt-5 space-y-2">
            <AnimatePresence initial={false}>{reminders.map((r) => <motion.div key={r.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 12 }} className="flex items-center gap-3 rounded-xl border border-[var(--sw-border)] bg-[var(--sw-card-elevated)]/60 p-3">
              <button onClick={() => setReminders((prev) => prev.map((x) => x.id === r.id ? { ...x, done: !x.done } : x))} aria-label="Toggle reminder" className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${r.done ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-[var(--sw-border-strong)] text-transparent'}`}><Check size={15}/></button>
              <div className="min-w-0 flex-1"><p className={`text-sm font-semibold ${r.done ? 'text-[var(--sw-text-muted)] line-through' : ''}`}>{r.title}</p><p className="mt-0.5 text-[11px] text-[var(--sw-text-muted)]">{r.type}{r.due ? ` · Due ${new Date(`${r.due}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}` : ' · No due date'}{r.amount ? ` · ₹${Number(r.amount).toLocaleString('en-IN')}` : ''}</p></div>
              <button onClick={() => setReminders((prev) => prev.filter((x) => x.id !== r.id))} aria-label="Delete reminder" className="rounded-lg p-2 text-[var(--sw-text-muted)] hover:bg-rose-500/10 hover:text-rose-500"><Trash2 size={15}/></button>
            </motion.div>)}</AnimatePresence>
            {reminders.length === 0 && <p className="rounded-xl border border-dashed border-[var(--sw-border-strong)] p-5 text-center text-sm text-[var(--sw-text-muted)]">No reminders yet. Add the next bill you need to pay.</p>}
          </div>
        </motion.section>

        <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .12 }} className="sw-surface rounded-2xl p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between"><div><h2 className="font-display text-lg font-bold">Shopping list</h2><p className="mt-1 text-xs text-[var(--sw-text-muted)]">Groceries, toiletries and college essentials</p></div><span className="rounded-xl bg-cyan-500/10 p-2.5 text-cyan-600"><ShoppingBasket size={19}/></span></div>
          <form onSubmit={addItem} className="flex gap-2"><input className="sw-input h-10 min-w-0 flex-1 rounded-xl px-3 text-sm" placeholder="Add groceries or things to buy..." value={newItem} onChange={(e) => setNewItem(e.target.value)}/><button className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#9567FF] to-[#548CFF] px-3 text-sm font-semibold text-white"><Plus size={16}/> Add</button></form>
          <div className="mt-4 flex items-center justify-between text-xs text-[var(--sw-text-muted)]"><span>{items.filter((i) => i.checked).length} of {items.length} completed</span><button onClick={() => setItems((prev) => prev.filter((i) => !i.checked))} className="hover:text-violet-500">Clear checked</button></div>
          <div className="my-2 h-1.5 overflow-hidden rounded-full bg-[var(--sw-card-elevated)]"><motion.div className="h-full rounded-full bg-gradient-to-r from-[#9567FF] to-[#50D9E8]" animate={{ width: `${items.length ? items.filter((i) => i.checked).length / items.length * 100 : 0}%` }}/></div>
          <div className="mt-4 space-y-2">{items.map((item) => <motion.div layout key={item.id} className="flex items-center gap-3 rounded-xl border border-[var(--sw-border)] p-3"><button onClick={() => setItems((prev) => prev.map((x) => x.id === item.id ? { ...x, checked: !x.checked } : x))} className={`flex h-6 w-6 items-center justify-center rounded-lg border ${item.checked ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-[var(--sw-border-strong)]'}`}><Check size={14}/></button><span className={`flex-1 text-sm ${item.checked ? 'text-[var(--sw-text-muted)] line-through' : ''}`}>{item.name}</span><button onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))} className="p-1.5 text-[var(--sw-text-muted)] hover:text-rose-500"><Trash2 size={14}/></button></motion.div>)}</div>
          <div className="mt-5 rounded-xl bg-violet-500/8 p-3 text-xs leading-5 text-[var(--sw-text-secondary)]"><div className="mb-1 flex items-center gap-2 font-semibold text-violet-500"><WalletCards size={14}/> Spendora tip</div>Set a rough budget before shopping. Your AI Coach can help prioritise essentials against your available allowance.</div>
        </motion.section>
      </div>
      <p className="flex items-start gap-2 text-xs leading-5 text-[var(--sw-text-muted)]"><CalendarDays size={15} className="mt-0.5 shrink-0"/> Reminders currently stay in this browser on this device. Browser notifications and cross-device syncing need a later account and notification service integration.</p>
    </div>
  );
}
