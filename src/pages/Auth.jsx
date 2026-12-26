import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, MailCheck, ShieldCheck, Sparkles, Target, Wallet } from 'lucide-react';
import { Buddy, Logo } from '../components/Brand';
import { Button, Field, Spinner } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { friendlyError } from '../lib/errors';
import { useDocumentTitle, useSubmit } from '../lib/hooks';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="app-bg grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden flex-col justify-between overflow-hidden p-12 lg:flex" style={{ background: 'linear-gradient(160deg, #1A1140 0%, #0A0C1A 55%, #0E2A3A 120%)', color: '#F3F2FF' }}>
        <Logo />
        <div className="relative z-10 max-w-md">
          <Buddy size="xl" />
          <h2 className="mt-4 text-4xl font-extrabold leading-[1.1]">Know where your money goes — before it's gone.</h2>
          <ul className="mt-8 space-y-4 text-[15px]" style={{ color: '#C9CCE6' }}>
            <li className="flex gap-3"><Wallet className="mt-0.5 h-5 w-5 shrink-0" style={{ color: '#50D9E8' }} /> Track pocket money, allowance or salary in seconds.</li>
            <li className="flex gap-3"><Target className="mt-0.5 h-5 w-5 shrink-0" style={{ color: '#9A70FF' }} /> Budgets, bills and savings goals that stay in sync.</li>
            <li className="flex gap-3"><Sparkles className="mt-0.5 h-5 w-5 shrink-0" style={{ color: '#FFB48A' }} /> A coach that answers from your own records, not guesses.</li>
          </ul>
        </div>
        <p className="flex items-center gap-2 text-xs" style={{ color: '#8E94B8' }}><ShieldCheck className="h-4 w-4" /> Your records are private to your account.</p>
      </section>
      <main className="flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden"><Logo /></div>
          <h1 className="text-3xl font-extrabold">{title}</h1>
          <p className="text-2 mt-2 text-sm">{subtitle}</p>
          <div className="mt-7">{children}</div>
          <div className="text-2 mt-6 text-center text-sm">{footer}</div>
        </div>
      </main>
    </div>
  );
}

function PasswordInput({ id, value, onChange, autoComplete, ...rest }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input id={id} {...rest} type={show ? 'text' : 'password'} autoComplete={autoComplete} className="input pr-11" value={value} onChange={onChange} />
      <button type="button" className="icon-btn absolute right-0.5 top-0.5 !h-10 !w-10" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
    </div>
  );
}

export function Login() {
  useDocumentTitle('Log in');
  const { signIn } = useAuth(); const toast = useToast(); const nav = useNavigate(); const loc = useLocation();
  const [f, setF] = useState({ email: '', password: '' }); const [err, setErr] = useState({});
  const [go, busy] = useSubmit(async () => {
    const e = {}; if (!EMAIL_RE.test(f.email.trim())) e.email = 'Enter a valid email address.'; if (!f.password) e.password = 'Enter your password.';
    setErr(e); if (Object.keys(e).length) return;
    try { await signIn({ email: f.email.trim(), password: f.password }); nav(loc.state?.from || '/dashboard', { replace: true }); } catch (x) { setErr({ form: friendlyError(x) }); toast.error(friendlyError(x)); }
  });
  return (
    <AuthLayout title="Welcome back" subtitle="Log in to see your spending, budgets and goals." footer={<>New here? <Link className="font-semibold" style={{ color: 'var(--accent)' }} to="/signup">Create an account</Link></>}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); go(); }} noValidate>
        {err.form && <p className="rounded-xl px-3 py-2 text-sm" style={{ background: 'var(--bad-soft)', color: 'var(--bad)' }} role="alert">{err.form}</p>}
        <Field label="Email" error={err.email}>{(p) => <input {...p} type="email" autoComplete="email" className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />}</Field>
        <Field label="Password" error={err.password}>{(p) => <PasswordInput {...p} autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />}</Field>
        <div className="text-right"><Link className="text-sm font-semibold" style={{ color: 'var(--accent)' }} to="/forgot-password">Forgot password?</Link></div>
        <Button type="submit" className="w-full" loading={busy}>Log in</Button>
      </form>
    </AuthLayout>
  );
}

export function Signup() {
  useDocumentTitle('Sign up');
  const { signUp } = useAuth(); const toast = useToast(); const nav = useNavigate();
  const [f, setF] = useState({ name: '', email: '', password: '' }); const [err, setErr] = useState({}); const [sent, setSent] = useState(false);
  const [go, busy] = useSubmit(async () => {
    const e = {};
    if (!f.name.trim()) e.name = 'Tell us what to call you.'; else if (f.name.trim().length > 60) e.name = 'Please keep your name under 60 characters.';
    if (!EMAIL_RE.test(f.email.trim())) e.email = 'Enter a valid email address.';
    if (f.password.length < 8) e.password = 'Use at least 8 characters.';
    setErr(e); if (Object.keys(e).length) return;
    try { const r = await signUp({ email: f.email.trim(), password: f.password, name: f.name.trim() }); if (r.needsConfirmation) setSent(true); else { toast.success('Welcome to Spendora!'); nav('/dashboard', { replace: true }); } }
    catch (x) { setErr({ form: friendlyError(x) }); }
  });
  if (sent) return (
    <AuthLayout title="Check your email" subtitle={`We sent a confirmation link to ${f.email}. Open it, then come back and log in.`} footer={<Link className="font-semibold" style={{ color: 'var(--accent)' }} to="/login">Go to log in</Link>}>
      <div className="card flex items-center gap-4 p-5"><MailCheck className="h-8 w-8 shrink-0" style={{ color: 'var(--good)' }} /><p className="text-2 text-sm">Can't find it? Check spam, or sign up again with the correct address.</p></div>
    </AuthLayout>
  );
  return (
    <AuthLayout title="Create your account" subtitle="Free, and your records stay private to you." footer={<>Already have an account? <Link className="font-semibold" style={{ color: 'var(--accent)' }} to="/login">Log in</Link></>}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); go(); }} noValidate>
        {err.form && <p className="rounded-xl px-3 py-2 text-sm" style={{ background: 'var(--bad-soft)', color: 'var(--bad)' }} role="alert">{err.form}</p>}
        <Field label="Your name" error={err.name}>{(p) => <input {...p} autoComplete="given-name" className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />}</Field>
        <Field label="Email" error={err.email}>{(p) => <input {...p} type="email" autoComplete="email" className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />}</Field>
        <Field label="Password" error={err.password} hint="At least 8 characters.">{(p) => <PasswordInput {...p} autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />}</Field>
        <Button type="submit" className="w-full" loading={busy}>Create account</Button>
      </form>
    </AuthLayout>
  );
}

export function ForgotPassword() {
  useDocumentTitle('Reset password');
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState(''); const [err, setErr] = useState(''); const [done, setDone] = useState(false);
  const [go, busy] = useSubmit(async () => {
    if (!EMAIL_RE.test(email.trim())) { setErr('Enter a valid email address.'); return; }
    setErr('');
    try { await resetPassword(email.trim()); setDone(true); } catch (x) { setErr(friendlyError(x)); }
  });
  return (
    <AuthLayout title="Reset your password" subtitle="Enter your email and we'll send you a link to choose a new password." footer={<Link className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--accent)' }} to="/login"><ArrowLeft className="h-4 w-4" /> Back to log in</Link>}>
      {done ? <div className="card flex items-start gap-4 p-5"><MailCheck className="h-7 w-7 shrink-0" style={{ color: 'var(--good)' }} /><p className="text-sm">If an account exists for <b>{email}</b>, a reset link is on its way. It can take a minute.</p></div> : (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); go(); }} noValidate>
          <Field label="Email" error={err}>{(p) => <input {...p} type="email" autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />}</Field>
          <Button type="submit" className="w-full" loading={busy}>Send reset link</Button>
        </form>)}
    </AuthLayout>
  );
}

export function ResetPassword() {
  useDocumentTitle('New password');
  const { session, loading, updatePassword, signOut } = useAuth(); const toast = useToast(); const nav = useNavigate();
  const [pw, setPw] = useState(''); const [err, setErr] = useState('');
  const [go, busy] = useSubmit(async () => {
    if (pw.length < 8) { setErr('Use at least 8 characters.'); return; }
    setErr('');
    try { await updatePassword(pw); toast.success('Password updated'); nav('/dashboard', { replace: true }); } catch (x) { setErr(friendlyError(x)); }
  });
  if (loading) return <div className="app-bg flex min-h-screen items-center justify-center"><Spinner className="h-8 w-8" /></div>;
  if (!session) return (
    <AuthLayout title="This link has expired" subtitle="Reset links work once and expire after a while. Request a new one." footer={<Link className="font-semibold" style={{ color: 'var(--accent)' }} to="/forgot-password">Send a new link</Link>}><span /></AuthLayout>
  );
  return (
    <AuthLayout title="Choose a new password" subtitle="Pick something you don't use anywhere else." footer={<button className="font-semibold" style={{ color: 'var(--accent)' }} onClick={() => signOut().then(() => nav('/login'))}>Cancel</button>}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); go(); }} noValidate>
        <Field label="New password" error={err} hint="At least 8 characters.">{(p) => <PasswordInput {...p} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />}</Field>
        <Button type="submit" className="w-full" loading={busy}>Update password</Button>
      </form>
    </AuthLayout>
  );
}

export function PublicOnly({ children }) {
  const { session, loading, recovery } = useAuth();
  if (loading) return <div className="app-bg flex min-h-screen items-center justify-center"><Spinner className="h-8 w-8" /></div>;
  if (session && recovery) return <Navigate to="/reset-password" replace />;
  if (session) return <Navigate to="/dashboard" replace />;
  return children;
}
