import { useSearchParams } from 'react-router-dom';
import { CalendarClock, PiggyBank, Wallet } from 'lucide-react';
import Budgets from './Budgets';
import Goals from './Goals';
import Bills from './Bills';

const TABS = [
  { key: 'budgets', label: 'Budget', icon: Wallet },
  { key: 'goals', label: 'Savings', icon: PiggyBank },
  { key: 'bills', label: 'Bills', icon: CalendarClock },
];

/** One place for everything you plan ahead: budget, savings goals and bills. */
export default function Plan() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.key === params.get('tab')) ? params.get('tab') : 'budgets';
  return (
    <div>
      <div className="mb-6 grid grid-cols-3 gap-2 rounded-2xl p-1.5" style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }} role="tablist" aria-label="Plan sections">
        {TABS.map((t) => (
          <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => setParams({ tab: t.key }, { replace: true })}
            className="flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition-colors"
            style={tab === t.key ? { background: 'var(--surface)', color: 'var(--accent)', boxShadow: '0 2px 10px -4px rgba(0,0,0,.35)' } : { color: 'var(--text-2)' }}>
            <t.icon className="h-4 w-4" />{t.label}
          </button>
        ))}
      </div>
      {tab === 'budgets' && <Budgets />}
      {tab === 'goals' && <Goals />}
      {tab === 'bills' && <Bills />}
    </div>
  );
}
