import { useEffect, useState } from 'react';
import { Activity, Mail, Smartphone, Download, KeyRound, LogOut, Moon, Palette, Plus, ShieldCheck, Sun, Tags, Trash2, User } from 'lucide-react';
import { Button, ConfirmModal, Field, PageHeader, Segmented } from '../components/ui';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { CURRENCIES, formatMoney } from '../lib/money';
import { parseAmount } from '../lib/validate';
import { downloadFile, transactionsCSV } from '../lib/csv';
import { supabase } from '../lib/supabase';
import { useInstall } from '../lib/useInstall';
import { friendlyError } from '../lib/errors';
import { useDocumentTitle, useSubmit } from '../lib/hooks';

const Section = ({ icon: Icon, title, children, id }) => (
  <section id={id} className="card p-5 sm:p-6"><h2 className="mb-4 flex items-center gap-2.5 text-lg font-bold"><span className="flex h-8 w-8 items-center justify-center rounded-xl" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}><Icon className="h-4 w-4" /></span>{title}</h2>{children}</section>
);
const Toggle = ({ checked, onChange, label, desc }) => (
  <label className="flex cursor-pointer items-center justify-between gap-4 py-2.5"><span><span className="block text-sm font-semibold">{label}</span>{desc && <span className="text-3 block text-xs">{desc}</span>}</span>
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className="relative h-7 w-12 shrink-0 rounded-full transition-colors" style={{ background: checked ? 'var(--accent)' : 'var(--border-strong)' }}><span className="absolute top-1 h-5 w-5 rounded-full bg-white transition-all" style={{ left: checked ? 24 : 4 }} /></button></label>
);

function Diagnostics() {
  const { user } = useAuth(); const [res, setRes] = useState(null);
  const [run, busy] = useSubmit(async () => {
    const out = []; const t0 = performance.now();
    try { const { error } = await supabase.from('profiles').select('id').limit(1); out.push(error ? ['Database', false, friendlyError(error)] : ['Database', true, `Connected and readable (${Math.round(performance.now() - t0)} ms)`]); } catch (e) { out.push(['Database', false, friendlyError(e)]); }
    try { const { error } = await supabase.from('transactions').select('id').limit(1); out.push(['Tables & security rules', !error, error ? friendlyError(error) : 'Transactions table reachable with your login']); } catch (e) { out.push(['Tables', false, friendlyError(e)]); }
    out.push(['Signed in as', true, user.email]);
    try { const r = await fetch('/api/health'); const ct = r.headers.get('content-type') || ''; if (!ct.includes('json')) throw new Error('no api'); const h = await r.json(); out.push(['Server API', true, 'Reachable']); out.push(['Supabase env on server', h.supabaseConfigured, h.supabaseConfigured ? 'Configured' : 'Missing SUPABASE_URL / key — Buddy will not work']); out.push(['Email reminders (server)', h.emailConfigured, h.emailConfigured ? 'Configured' : 'Not set up — bills still show in the app, but no emails are sent']); out.push(['AI key (Gemini)', h.aiConfigured, h.aiConfigured ? `Key present (model ${h.aiModel})` : 'No GEMINI_API_KEY — Buddy uses calculated facts + rule-based tips']);
      if (h.aiConfigured) { try { const { data: sess } = await supabase.auth.getSession(); const t = await fetch('/api/ai-test', { method: 'POST', headers: { Authorization: `Bearer ${sess.session.access_token}` } }); const j = await t.json(); out.push(['AI live test', j.ok, j.ok ? `Gemini answered using model ${j.model}${j.usedFallbackModel ? ` (your GEMINI_MODEL "${j.configuredModel}" was not available, so this one was chosen automatically — set GEMINI_MODEL to it)` : ''}` : j.error]); } catch { out.push(['AI live test', false, 'Could not run the test.']); } } } catch { out.push(['Server API', false, 'Not reachable. Locally use `npm run dev`; on Vercel make sure the /api folder deployed.']); }
    setRes(out);
  });
  return (<><p className="text-2 mb-3 text-sm">Checks the real connections. Nothing is changed.</p><Button variant="soft" onClick={run} loading={busy}><Activity className="h-4 w-4" /> Run connection test</Button>
    {res && <ul className="mt-4 space-y-2">{res.map(([n, ok, d]) => <li key={n} className="card-flat flex items-start gap-3 p-3 text-sm"><span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: ok ? 'var(--good)' : 'var(--bad)' }} /><span><b>{n}</b><br /><span className="text-2">{d}</span></span></li>)}</ul>}</>);
}

export default function Settings() {
  useDocumentTitle('Settings');
  const install = useInstall();
  const { profile, categories, transactions, actions, fmt } = useData(); const { user, signOut, updatePassword } = useAuth(); const { theme, setTheme } = useTheme(); const toast = useToast();
  const [name, setName] = useState(profile.display_name); const [budget, setBudget] = useState(profile.monthly_budget ? String(profile.monthly_budget) : '');
  const [pw, setPw] = useState(''); const [cat, setCat] = useState(''); const [dataDel, setDataDel] = useState(false); const [catDel, setCatDel] = useState(null); const [errs, setErrs] = useState({});
  useEffect(() => { setName(profile.display_name); setBudget(profile.monthly_budget ? String(profile.monthly_budget) : ''); }, [profile.display_name, profile.monthly_budget]);
  const prefs = profile.notification_prefs || {};
  const patch = async (p, msg) => { try { await actions.updateProfile(p); if (msg) toast.success(msg); } catch (e) { toast.error(e.message); } };

  const [saveProfile, savingP] = useSubmit(async () => {
    const e = {}; if (name.trim().length > 60) e.name = 'Keep it under 60 characters.';
    let mb = null; if (budget.trim()) { mb = parseAmount(budget); if (!Number.isFinite(mb) || mb < 0 || mb > 1e9) e.budget = 'Enter a valid amount.'; }
    setErrs(e); if (Object.keys(e).length) return; await patch({ display_name: name.trim(), monthly_budget: mb }, 'Profile saved');
  });
  const [changePw, savingPw] = useSubmit(async () => { if (pw.length < 8) { setErrs({ pw: 'Use at least 8 characters.' }); return; } setErrs({}); try { await updatePassword(pw); setPw(''); toast.success('Password changed'); } catch (e) { setErrs({ pw: friendlyError(e) }); } });
  const [addCat, addingCat] = useSubmit(async () => { const n = cat.trim(); if (!n) return; if (n.length > 40) { toast.error('Category names can be up to 40 characters.'); return; } if (categories.some((c) => c.name.toLowerCase() === n.toLowerCase())) { toast.error('You already have that category.'); return; } try { await actions.addCategory(n, ['#FF8A5B', '#34D399', '#F472B6', '#50D9E8', '#FBBF24', '#A78BFA'][categories.length % 6]); setCat(''); toast.success('Category added'); } catch (e) { toast.error(e.message); } });
  const [delCat, delingCat] = useSubmit(async () => { try { await actions.deleteCategory(catDel.id); toast.success('Category deleted'); setCatDel(null); } catch (e) { toast.error(e.message); } });
  const [wipe, wiping] = useSubmit(async () => { try { await actions.deleteAllData(); toast.success('All your data was deleted'); setDataDel(false); } catch (e) { toast.error(e.message); } });
  const pickTheme = (t) => { setTheme(t); patch({ theme: t }); };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader title="Settings" subtitle={user.email} />
      <Section icon={User} title="Profile & money preferences">
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); saveProfile(); }} noValidate>
          <Field label="Display name" error={errs.name}>{(p) => <input {...p} className="input" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />}</Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Currency" hint={`Example: ${formatMoney(1234.5, profile.currency)}`}>{(p) => <select {...p} className="input" value={profile.currency} onChange={(e) => patch({ currency: e.target.value }, 'Currency updated')}>{CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.symbol} {c.code} — {c.name}</option>)}</select>}</Field>
            <Field label="Monthly budget (optional)" error={errs.budget} hint="Used for your daily limit if you haven't made an overall budget.">{(p) => <input {...p} className="input num" inputMode="decimal" placeholder="e.g. 8000" value={budget} onChange={(e) => setBudget(e.target.value)} />}</Field>
          </div>
          <Button type="submit" loading={savingP}>Save profile</Button>
        </form>
      </Section>
      <Section icon={Smartphone} title="Install on your phone">
        {install.installed ? <p className="text-2 text-sm">Spendora is installed on this device. 🎉</p>
          : install.canPrompt ? <><p className="text-2 mb-3 text-sm">Add Spendora to your home screen to open it like a normal app.</p><Button onClick={install.prompt}><Smartphone className="h-4 w-4" /> Install app</Button></>
          : install.isIOS ? <p className="text-2 text-sm">On iPhone: tap the <b>Share</b> button in Safari, then <b>Add to Home Screen</b>.</p>
          : <p className="text-2 text-sm">On Android Chrome: open the ⋮ menu and tap <b>Install app</b> (or <b>Add to Home screen</b>). On desktop Chrome or Edge, use the install icon in the address bar.</p>}
      </Section>
      <Section icon={Palette} title="Appearance"><Segmented label="Theme" value={theme} onChange={pickTheme} options={[{ value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }]} /><p className="text-3 mt-2 flex items-center gap-1.5 text-xs">{theme === 'dark' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />} Saved to your account.</p></Section>
      <Section icon={Mail} title="Email reminders">
        {'email_reminders' in profile
          ? <><Toggle label="Email me about bills" desc="A short email when a bill is due in 2 days, today, or a day late. Sent to your login email." checked={Boolean(profile.email_reminders)} onChange={(v) => patch({ email_reminders: v }, v ? 'Email reminders on' : 'Email reminders off')} /><p className="text-3 mt-2 text-xs">Emails only work once the app owner has finished the email setup (see README). Check Diagnostics below.</p></>
          : <p className="text-2 text-sm">Needs a database update: run <code>supabase/migrations/002_auto_log_and_email.sql</code> in the Supabase SQL Editor, then refresh.</p>}
      </Section>
      <Section icon={Tags} title="Categories">
        <div className="mb-4 flex flex-wrap gap-2">{categories.map((c) => <span key={c.id} className="chip !cursor-default"><span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />{c.name}{!c.is_default && <button className="-mr-1 ml-1 opacity-70 hover:opacity-100" aria-label={`Delete category ${c.name}`} onClick={() => setCatDel(c)}><Trash2 className="h-3.5 w-3.5" /></button>}</span>)}</div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); addCat(); }}><input className="input" placeholder="New category, e.g. Gifts" aria-label="New category name" maxLength={40} value={cat} onChange={(e) => setCat(e.target.value)} /><Button type="submit" loading={addingCat}><Plus className="h-4 w-4" /> Add</Button></form>
      </Section>
      <Section icon={ShieldCheck} title="Privacy & data">
        <Toggle label="Let Spendora Buddy read my records" desc="When on, the AI Coach reads a summary of your own transactions, budgets, goals and bills to answer questions. Totals are calculated by the app; if an AI model is configured, a summary (not your login) is sent to it." checked={profile.ai_data_sharing} onChange={(v) => patch({ ai_data_sharing: v }, v ? 'Buddy can read your records' : 'Buddy access turned off')} />
        <div className="mt-3 flex flex-wrap gap-2"><Button variant="ghost" disabled={!transactions.length} onClick={() => downloadFile('spendora-my-transactions.csv', transactionsCSV(transactions, categories))}><Download className="h-4 w-4" /> Download my transactions</Button><Button variant="ghost" onClick={async () => { try { await actions.clearChat(); toast.success('Chat history cleared'); } catch (e) { toast.error(e.message); } }}>Clear chat history</Button><Button variant="danger-soft" onClick={() => setDataDel(true)}><Trash2 className="h-4 w-4" /> Delete all my data</Button></div>
        <p className="text-3 mt-3 text-xs">Spendora never reads your SMS, OTPs or bank logins. Fully deleting your login (not just your data) is not available in the app yet.</p>
      </Section>
      <Section icon={KeyRound} title="Account">
        <form className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-start" onSubmit={(e) => { e.preventDefault(); changePw(); }} noValidate><Field className="flex-1" error={errs.pw}>{(p) => <input {...p} type="password" autoComplete="new-password" className="input" placeholder="New password (8+ characters)" aria-label="New password" value={pw} onChange={(e) => setPw(e.target.value)} />}</Field><Button type="submit" variant="soft" loading={savingPw}>Change password</Button></form>
        <Button variant="ghost" onClick={() => signOut()}><LogOut className="h-4 w-4" /> Log out</Button>
      </Section>
      <Section icon={Activity} title="Diagnostics"><Diagnostics /></Section>
      <ConfirmModal open={dataDel} title="Delete all your data?" message={`This permanently deletes all ${transactions.length} transactions, budgets, goals, bills, notifications and chat history. Your login and categories stay. This cannot be undone.`} confirmLabel="Delete everything" onClose={() => setDataDel(false)} onConfirm={wipe} busy={wiping} />
      <ConfirmModal open={Boolean(catDel)} title={`Delete “${catDel?.name}”?`} message="Transactions in this category become “Uncategorized”. Budgets for this category are removed." onClose={() => setCatDel(null)} onConfirm={delCat} busy={delingCat} />
    </div>
  );
}
