import { ArrowDownLeft } from 'lucide-react';
import { categoryIcon } from './icons';
import { useData } from '../context/DataContext';
import { fmtDate } from '../lib/dates';

export function CategoryIcon({ category, size = 40 }) {
  const Icon = categoryIcon(category?.icon);
  const color = category?.color || '#94A3B8';
  return <span className="flex shrink-0 items-center justify-center rounded-2xl" style={{ width: size, height: size, background: `color-mix(in srgb, ${color} 18%, transparent)`, color }}><Icon style={{ width: size * 0.48, height: size * 0.48 }} aria-hidden /></span>;
}

export default function TransactionRow({ t, onClick, showMethod }) {
  const { categoryById, fmt, today } = useData();
  const cat = categoryById.get(t.category_id);
  const income = t.type === 'income';
  const Wrapper = onClick ? 'button' : 'div';
  return (
    <Wrapper type={onClick ? 'button' : undefined} onClick={onClick} className="tx-row flex w-full items-center gap-3 rounded-2xl px-2.5 py-2.5 text-left transition-colors">
      {income ? <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl" style={{ background: 'var(--good-soft)', color: 'var(--good)' }}><ArrowDownLeft className="h-[18px] w-[18px]" aria-hidden /></span> : <CategoryIcon category={cat} />}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold">{t.description}</span>
        <span className="text-3 block truncate text-xs">{income ? 'Income' : cat?.name || 'Uncategorized'} · {fmtDate(t.transaction_date, today)}{showMethod ? ` · ${t.payment_method}` : ''}</span>
      </span>
      <span className="num shrink-0 text-[15px] font-bold" style={{ color: income ? 'var(--good)' : 'var(--text)' }}>{income ? '+' : '−'}{fmt(t.amount)}</span>
    </Wrapper>
  );
}
