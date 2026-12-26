import { SetupCard } from '../components/SetupNeeded';
import { Logo } from '../components/Brand';

export default function NotConfigured() {
  return (
    <div className="app-bg flex min-h-screen flex-col items-center justify-center gap-8 px-4 py-10">
      <Logo />
      <SetupCard title="Connect your Supabase project">
        <p>Spendora needs a Supabase project to store accounts and data. The app does not show any made-up data without one.</p>
        <ol className="ml-5 list-decimal space-y-1.5">
          <li>Create a free project at <b>supabase.com</b>.</li>
          <li>Run <code>supabase/migrations/001_init.sql</code> in the SQL Editor.</li>
          <li>Copy <code>.env.example</code> to <code>.env</code> and fill in <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>.</li>
          <li>Restart <code>npm run dev</code>. On Vercel, add the same two variables under Project → Settings → Environment Variables, then redeploy.</li>
        </ol>
        <p className="text-3">Full beginner steps are in README.md.</p>
      </SetupCard>
    </div>
  );
}
