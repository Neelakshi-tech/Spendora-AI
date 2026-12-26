import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, CircleDollarSign, Lightbulb, PiggyBank, Repeat, Scale, ShieldPlus, ShoppingCart, Wallet } from 'lucide-react';
import { PageHeader } from '../components/ui';
import { useDocumentTitle } from '../lib/hooks';

const LESSONS = [
  { id: 'budget', icon: Wallet, title: 'Budgeting basics', mins: 2, summary: 'A budget is a plan for your money, not a punishment.', points: ['Start with what comes in each month (allowance, salary, gifts).', 'Subtract must-pays first: hostel, food, transport, bills.', 'What is left is yours to spend or save — give it a limit.'], example: 'Allowance ₹8,000 → must-pays ₹5,500 → ₹2,500 for fun and saving. A daily limit of ₹80 keeps you steady.', cta: ['/budgets', 'Create a budget'] },
  { id: 'saving', icon: PiggyBank, title: 'Saving habits', mins: 2, summary: 'Small and regular beats big and rare.', points: ['Save first, spend the rest — move money to a goal when it arrives.', 'Pick a tiny amount you will not miss, then raise it later.', 'Name your goal; saving for “Goa trip” feels better than “savings”.'], example: '₹300 a week is ₹1,200 a month — about ₹14,400 in a year.', cta: ['/goals', 'Start a goal'] },
  { id: 'needs', icon: Scale, title: 'Needs vs wants', mins: 2, summary: 'Needs keep life running; wants make it fun. Both are okay.', points: ['Need: rent, basic food, study material, commute, medicine.', 'Want: eating out, new gadgets, subscriptions, extra clothes.', 'Ask: “Would I be in trouble without it this month?”'], example: 'Mess meals are a need. Ordering in three nights a week is a want — a limit, not a ban, is enough.', cta: ['/transactions', 'See where you spend'] },
  { id: 'pocket', icon: CircleDollarSign, title: 'Managing pocket money', mins: 3, summary: 'Make one month of money last all month.', points: ['Divide the month’s money by days left to get a daily number.', 'Spend a little less on quiet days to afford busy ones.', 'Check in weekly, not just when you run out.'], example: '₹2,400 left with 12 days to go = ₹200 a day.', cta: ['/dashboard', 'Check today’s limit'] },
  { id: 'big', icon: ShoppingCart, title: 'Planning large purchases', mins: 3, summary: 'Big buys feel better when you planned them.', points: ['Write the price and the date you want it.', 'Divide by months left to find the monthly amount to set aside.', 'Wait a few days; if you still want it, go ahead.'], example: 'Laptop ₹48,000 in 8 months = ₹6,000 a month.', cta: ['/goals', 'Plan it as a goal'] },
  { id: 'recurring', icon: Repeat, title: 'Recurring expenses', mins: 2, summary: 'Small repeating costs add up quietly.', points: ['List subscriptions, recharges and memberships.', 'Add them to Bills & Reminders so nothing surprises you.', 'Review every few months and cancel what you don’t use.'], example: '₹199 a month ×12 = ₹2,388 a year.', cta: ['/bills', 'Add a reminder'] },
  { id: 'emergency', icon: ShieldPlus, title: 'Building an emergency fund', mins: 3, summary: 'A cushion for surprises, so one bad week isn’t a crisis.', points: ['First target: one month of must-pay costs.', 'Keep it separate from spending money.', 'Use it only for real emergencies, then top it up.'], example: 'Must-pays ₹5,500 → first goal ₹5,500.', cta: ['/goals', 'Create the fund'] },
];

export default function Learn() {
  useDocumentTitle('Learn');
  const [open, setOpen] = useState('budget');
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Learn the basics" subtitle="Seven short lessons. No jargon." />
      <div className="space-y-3">{LESSONS.map((l) => { const on = open === l.id; return (
        <section key={l.id} className="card overflow-hidden">
          <button className="flex w-full items-center gap-4 p-4 text-left sm:p-5" aria-expanded={on} onClick={() => setOpen(on ? '' : l.id)}>
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl" style={{ background: 'linear-gradient(135deg, var(--accent-soft), var(--peach))', color: 'var(--accent)' }}><l.icon className="h-6 w-6" /></span>
            <span className="min-w-0 flex-1"><span className="block text-base font-bold">{l.title}</span><span className="text-2 block text-sm">{l.summary}</span></span><span className="text-3 hidden text-xs sm:block">{l.mins} min</span><ChevronDown className={`text-3 h-5 w-5 transition-transform ${on ? 'rotate-180' : ''}`} />
          </button>
          {on && <div className="fade-in space-y-4 px-5 pb-5 sm:pl-[5.5rem]"><ul className="ml-4 list-disc space-y-1.5 text-sm leading-relaxed">{l.points.map((p) => <li key={p}>{p}</li>)}</ul><div className="flex gap-2.5 rounded-2xl p-3.5 text-sm" style={{ background: 'var(--peach)', color: 'var(--peach-ink)' }}><Lightbulb className="mt-0.5 h-4 w-4 shrink-0" /><span><b>Example:</b> {l.example}</span></div><Link to={l.cta[0]} className="inline-block text-sm font-semibold" style={{ color: 'var(--accent)' }}>{l.cta[1]} →</Link></div>}
        </section>); })}</div>
    </div>
  );
}
