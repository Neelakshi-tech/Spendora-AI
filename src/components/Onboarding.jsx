import { useMemo, useState } from 'react';
import { Rocket } from 'lucide-react';
import { Buddy } from './Brand';
import { Button, Field } from './ui';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { daysBetween, monthEnd } from '../lib/calc';
import { parseAmount, validateAmount } from '../lib/validate';
import { useSubmit } from '../lib/hooks';

export const skipKey = (uid) => `spendora-skip-setup-${uid}`;

/** Three questions, then you have a budget and a daily limit. */
export default function Onboarding({ onSkip }) {
  const { actions, today, fmt, profile } = useData(); const toast = useToast();
  const [v, setV] = useState({ income: '', fixed: '', save: '' }); const [err, setErr] = useState({});
  const set = (k, x) => setV((p) => ({ ...p, [k]: x }));
  const num = (x) => { const n = parseAmount(x); return Number.isFinite(n) ? n : 0; };
  const calc = useMemo(() => {
    const spend = num(v.income) - num(v.fixed) - num(v.save);
    const days = daysBetween(today, monthEnd(today)) + 1;
    return { spend, perDay: spend > 0 ? spend / days : 0, days };
  }, [v, today]); // eslint-disable-line react-hooks/exhaustive-deps

  const [go, busy] = useSubmit(async () => {
    const e = {}; const a = validateAmount(v.income, { label: 'Monthly money' }); if (a) e.income = a;
    if (v.fixed.trim() && validateAmount(v.fixed, { label: 'Fixed costs' })) e.fixed = 'Enter a number, or leave it empty.';
    if (v.save.trim() && validateAmount(v.save, { label: 'Savings' })) e.save = 'Enter a number, or leave it empty.';
    if (!a && calc.spend <= 0) e.save = 'Fixed costs plus savings must be less than your monthly money.';
    setErr(e); if (Object.keys(e).length) return;
    try {
      await actions.addTransaction({ type: 'income', amount: num(v.income), description: 'Monthly money', category_id: null, transaction_date: today, payment_method: 'UPI', notes: 'Added during setup' });
      await actions.addBudget({ name: 'Monthly budget', period: 'monthly', category_id: null, amount: Math.round(calc.spend * 100) / 100, alert_threshold: 80, start_date: null, end_date: null });
      if (num(v.save) > 0) await actions.addGoal({ title: 'Savings', description: 'Monthly savings target', target_amount: num(v.save) * 12, target_date: null, initial: 0 });
      toast.success('All set! Here is your daily limit.');
    } catch (x) { toast.error(x.message); }
  });

  return (
    <div className="card mx-auto max-w-xl p-6 sm:p-8">
      <div className="flex items-center gap-4"><Buddy size="md" /><div><h1 className="text-2xl font-extrabold">Hi{profile?.display_name ? `, ${profile.display_name.split(' ')[0]}` : ''}! Let’s set you up</h1><p className="text-2 text-sm">Three numbers, about 30 seconds.</p></div></div>
      <form className="mt-6 space-y-4" onSubmit={(e) => { e.preventDefault(); go(); }} noValidate>
        <Field label="How much money do you get each month?" error={err.income} hint="Allowance, salary, pocket money — all together.">{(p) => <input {...p} data-autofocus className="input num text-lg font-bold" inputMode="decimal" placeholder="e.g. 8000" value={v.income} onChange={(e) => set('income', e.target.value)} />}</Field>
        <Field label="Fixed costs you must pay (rent, mess, recharge)" error={err.fixed} hint="Optional. Total per month.">{(p) => <input {...p} className="input num" inputMode="decimal" placeholder="e.g. 4500" value={v.fixed} onChange={(e) => set('fixed', e.target.value)} />}</Field>
        <Field label="How much do you want to save each month?" error={err.save} hint="Optional. Even a small amount counts.">{(p) => <input {...p} className="input num" inputMode="decimal" placeholder="e.g. 500" value={v.save} onChange={(e) => set('save', e.target.value)} />}</Field>
        <div className="card-flat p-4 text-sm" aria-live="polite">
          {calc.spend > 0 ? <>You can spend <b className="num">{fmt(calc.spend)}</b> this month — about <b className="num">{fmt(calc.perDay)}</b> a day for the {calc.days} days left.</> : <span className="text-2">Enter your monthly money to see your daily limit.</span>}
        </div>
        <Button type="submit" className="w-full" loading={busy}><Rocket className="h-4 w-4" /> Start tracking</Button>
        <button type="button" className="text-2 block w-full text-center text-sm font-semibold" onClick={onSkip}>Skip for now</button>
      </form>
    </div>
  );
}
