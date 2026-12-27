import { Fragment, useEffect, useRef, useState } from 'react';
import { BookOpenCheck, Calculator, Lightbulb, PiggyBank, ReceiptText, RefreshCw, SendHorizonal, ShieldCheck, Sparkles, Trash2, TrendingUp } from 'lucide-react';
import { Buddy } from './Brand';
import { Button } from './ui';
import { useCoach } from '../context/CoachContext';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { COACH_ACTIONS, SUGGESTED_QUESTIONS } from '../lib/coachLogic';

const ACTION_ICONS = { analyze: TrendingUp, suggest_budget: Calculator, help_save: PiggyBank, explain_pattern: Lightbulb, review_bills: ReceiptText };

const inline = (s) => s.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith('**') && p.endsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong> : <Fragment key={i}>{p}</Fragment>));
function Rich({ text }) {
  const lines = String(text).split('\n').map((l) => l.trim()).filter(Boolean);
  const items = []; let list = [];
  const flush = () => { if (list.length) { items.push(<ul key={`u${items.length}`} className="ml-4 list-disc space-y-1">{list.map((l, i) => <li key={i}>{inline(l)}</li>)}</ul>); list = []; } };
  lines.forEach((l) => { if (/^[-*•]\s+/.test(l)) list.push(l.replace(/^[-*•]\s+/, '')); else { flush(); items.push(<p key={`p${items.length}`}>{inline(l)}</p>); } });
  flush();
  return <div className="space-y-2 text-sm leading-relaxed">{items}</div>;
}

function AiBubble({ m }) {
  const [open, setOpen] = useState(false);
  const sources = m.meta?.sources || [];
  return (
    <div className="flex max-w-[92%] gap-2.5">
      <Buddy size="xs" bob={false} className="mt-1" />
      <div className="min-w-0 space-y-1.5">
        <div className="rounded-2xl rounded-tl-md px-4 py-3" style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }}><Rich text={m.content} /></div>
        {m.meta?.verified && (
          <div className="px-1">
            <button className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--good)' }} onClick={() => setOpen(!open)} aria-expanded={open}><ShieldCheck className="h-3.5 w-3.5" /> Numbers checked against your records · {open ? 'hide' : 'what I looked at'}</button>
            {open && <ul className="text-2 mt-1.5 list-disc space-y-0.5 pl-6 text-xs">{sources.map((s) => <li key={s}>{s}</li>)}</ul>}
          </div>
        )}
        {m.meta?.notice && <p className="text-3 px-1 text-xs">{m.meta.notice}</p>}
      </div>
    </div>
  );
}

function AssistantBubble({ m }) {
  if (m.meta?.mode === 'ai') return <AiBubble m={m} />;
  const facts = m.meta?.facts || [];
  return (
    <div className="flex max-w-[92%] gap-2.5">
      <Buddy size="xs" bob={false} className="mt-1" />
      <div className="min-w-0 space-y-2">
        {facts.length > 0 && (
          <div className="rounded-2xl px-3.5 py-3" style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
            <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--good)' }}><Calculator className="h-3.5 w-3.5" /> Calculated from your records</p>
            <ul className="space-y-1.5 text-sm leading-relaxed">{facts.map((f, i) => <li key={i}>{f}</li>)}</ul>
          </div>
        )}
        <div className="rounded-2xl px-3.5 py-3" style={{ background: 'var(--accent-soft)' }}>
          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--accent)' }}><Sparkles className="h-3.5 w-3.5" /> {m.meta?.mode === 'ai' ? 'Suggestions from Buddy' : 'Suggestions'}</p>
          <Rich text={m.content} />
        </div>
        {m.meta?.notice && <p className="text-3 px-1 text-xs">{m.meta.notice}</p>}
      </div>
    </div>
  );
}

export default function ChatPanel({ compact = false }) {
  const { messages, send, sending, errors, clear } = useCoach();
  const { transactions } = useData();
  const toast = useToast();
  const [text, setText] = useState('');
  const endRef = useRef(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages.length, sending, errors.length]);

  const submit = (e) => { e?.preventDefault(); const t = text.trim(); if (!t || sending) return; setText(''); send(t); };
  const empty = messages.length === 0;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-1 py-2" aria-live="polite">
        {empty && (
          <div className="flex flex-col items-center px-2 pb-2 pt-4 text-center">
            <Buddy size={compact ? 'md' : 'lg'} />
            <h3 className="mt-2 text-lg font-bold">Hi, I'm Buddy</h3>
            <p className="text-2 mt-1 max-w-sm text-sm">{transactions.length ? 'Ask me about your own spending, budgets, goals or bills. I calculate from your records, then add suggestions.' : 'Add a few transactions and I can start answering questions about your money.'}</p>
          </div>
        )}
        {messages.map((m) => m.role === 'user'
          ? <div key={m.id} className="flex justify-end"><div className="max-w-[85%] rounded-2xl rounded-br-md px-4 py-2.5 text-sm text-white" style={{ background: 'linear-gradient(135deg,#7B52F5,#9A70FF)' }}>{m.content}</div></div>
          : <AssistantBubble key={m.id} m={m} />)}
        {sending && <div className="flex items-center gap-2.5"><Buddy size="xs" thinking /><div className="rounded-2xl px-4 py-3" style={{ background: 'var(--surface-2)' }} aria-label="Buddy is thinking"><span className="typing-dot" /> <span className="typing-dot" style={{ animationDelay: '.15s' }} /> <span className="typing-dot" style={{ animationDelay: '.3s' }} /></div></div>}
        {errors.map((er) => (
          <div key={er.id} className="rounded-2xl px-4 py-3 text-sm" style={{ background: 'var(--bad-soft)', color: 'var(--bad)' }} role="alert">
            <p>{er.message}</p>
            <Button size="sm" variant="ghost" className="mt-2" onClick={() => send(er.retry.text, er.retry.action)} disabled={sending}><RefreshCw className="h-3.5 w-3.5" /> Retry</Button>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <div className="space-y-2.5 pt-2">
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {Object.entries(COACH_ACTIONS).map(([k, a]) => { const Icon = ACTION_ICONS[k]; return <button key={k} className="chip shrink-0" disabled={sending} onClick={() => send(a.prompt, k)}><Icon className="h-3.5 w-3.5" />{a.label}</button>; })}
        </div>
        {empty && !compact && <div className="-mx-1 flex flex-wrap gap-2 px-1">{SUGGESTED_QUESTIONS.map((q) => <button key={q} className="chip" disabled={sending} onClick={() => send(q)}>{q}</button>)}</div>}
        {empty && compact && <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">{SUGGESTED_QUESTIONS.slice(0, 4).map((q) => <button key={q} className="chip shrink-0" disabled={sending} onClick={() => send(q)}>{q}</button>)}</div>}
        <form onSubmit={submit} className="flex items-center gap-2">
          <input className="input" placeholder="Ask about your money…" aria-label="Message to Spendora Buddy" value={text} maxLength={600} onChange={(e) => setText(e.target.value)} />
          <Button type="submit" className="!px-3.5" disabled={!text.trim() || sending} aria-label="Send"><SendHorizonal className="h-4 w-4" /></Button>
          {!empty && <button type="button" className="icon-btn shrink-0" title="Clear chat history" aria-label="Clear chat history" onClick={async () => { try { await clear(); toast.success('Chat cleared'); } catch (e) { toast.error(e.message); } }}><Trash2 className="h-4 w-4" /></button>}
        </form>
        <p className="text-3 flex items-center gap-1.5 text-[11px]"><BookOpenCheck className="h-3 w-3" /> Buddy only reads your own records. Suggestions are not financial advice or guarantees.</p>
      </div>
    </div>
  );
}
