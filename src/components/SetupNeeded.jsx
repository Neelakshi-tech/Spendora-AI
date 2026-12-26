import { DatabaseZap } from 'lucide-react';
import { Button } from './ui';

export function SetupCard({ title, children }) {
  return (
    <div className="card mx-auto max-w-2xl p-6 sm:p-8">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl" style={{ background: 'var(--warn-soft)' }}><DatabaseZap className="h-6 w-6" style={{ color: 'var(--warn)' }} /></div>
      <h1 className="text-2xl font-extrabold">{title}</h1>
      <div className="text-2 mt-3 space-y-3 text-sm leading-relaxed">{children}</div>
    </div>
  );
}

/** Shown when the database tables have not been created yet. */
export default function SetupNeeded({ detail, onRetry }) {
  return (
    <SetupCard title="One more setup step: create the database tables">
      <p>{detail}</p>
      <ol className="ml-5 list-decimal space-y-1.5">
        <li>Open your Supabase project → <b>SQL Editor</b> → <b>New query</b>.</li>
        <li>Paste the full contents of <code>supabase/migrations/001_init.sql</code> from this project and press <b>Run</b>.</li>
        <li>Come back here and press the button below.</li>
      </ol>
      <Button onClick={onRetry}>I ran it — check again</Button>
    </SetupCard>
  );
}
