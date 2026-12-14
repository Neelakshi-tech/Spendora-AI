import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Moon, Sun, ShieldCheck, Sparkles, Wallet, BellRing } from 'lucide-react';
import { useSpendWise } from '../context/SpendWiseContext';
import RobotMascot from '../components/RobotMascot';

const PROFILE_KEY = 'spendora_local_profile_v1';

export default function LandingPage() {
  const { settings, toggleTheme } = useSpendWise();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [allowance, setAllowance] = useState('');
  const [error, setError] = useState('');
  const createProfile = (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return setError('Enter your name and email to continue.');
    localStorage.setItem(PROFILE_KEY, JSON.stringify({ name: name.trim(), email: email.trim(), createdAt: new Date().toISOString() }));
    localStorage.setItem('spendwise_settings_v1', JSON.stringify({ ...settings, displayName: name.trim(), ...(Number(allowance) > 0 ? { monthlyBudget: Number(allowance) } : {}) }));
    navigate('/dashboard');
    window.location.reload();
  };
  return (
    <div className="sw-atmosphere min-h-screen text-[var(--sw-text-primary)]">
      <header className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8">
        <div className="flex items-center gap-3"><img src="/assets/logo-icon.svg" alt="Spendora logo" className="h-10 w-10"/><span className="font-display text-xl font-extrabold">Spendora <span className="text-violet-500">AI</span></span></div>
        <button onClick={toggleTheme} aria-label="Toggle theme" className="sw-surface flex h-10 w-10 items-center justify-center rounded-xl">{settings.theme === 'dark' ? <Sun size={18}/> : <Moon size={18}/>}</button>
      </header>
      <main className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-16 pt-8 sm:px-8 lg:grid-cols-[1.1fr_.9fr] lg:pt-16">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .5 }}>
          <span className="inline-flex items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1.5 text-xs font-semibold text-violet-500"><Sparkles size={14}/> Your student-life money companion</span>
          <h1 className="mt-6 max-w-2xl font-display text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-6xl">Make your pocket money <span className="bg-gradient-to-r from-violet-500 via-blue-500 to-cyan-500 bg-clip-text text-transparent">go further.</span></h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-[var(--sw-text-secondary)]">Know what you can spend, remember what you need to pay, and get practical money guidance that fits college life.</p>
          <div className="mt-8 grid max-w-xl gap-3 sm:grid-cols-3">{[{ icon: Wallet, title: 'Know your balance' }, { icon: BellRing, title: 'Never miss a bill' }, { icon: ShieldCheck, title: 'Private by design' }].map(({ icon: Icon, title }) => <div key={title} className="sw-surface flex items-center gap-2 rounded-xl p-3 text-xs font-semibold"><Icon size={17} className="text-violet-500"/>{title}</div>)}</div>
          <div className="mt-9 flex items-center gap-3"><RobotMascot size="md" thinking/><div><p className="font-display text-sm font-bold">Meet your Spendora AI buddy</p><p className="mt-1 text-xs text-[var(--sw-text-muted)]">Ask about spending, saving and everyday choices.</p><Link to="/assistant" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-violet-500">Explore AI Coach <ArrowRight size={13}/></Link></div></div>
        </motion.div>
        <motion.section initial={{ opacity: 0, y: 18, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: .5, delay: .1 }} className="sw-surface mx-auto w-full max-w-md rounded-3xl p-6 shadow-2xl sm:p-8">
          <div className="mb-6"><p className="text-xs font-bold uppercase tracking-[.18em] text-violet-500">Get started</p><h2 className="mt-2 font-display text-2xl font-extrabold">Create your profile</h2><p className="mt-1 text-sm text-[var(--sw-text-muted)]">A quick setup to personalise your money space.</p></div>
          <form onSubmit={createProfile} className="space-y-4">
            <label className="block text-xs font-semibold">Your name<input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Alex" className="sw-input mt-1.5 h-11 w-full rounded-xl px-3 text-sm"/></label>
            <label className="block text-xs font-semibold">Email address<input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="sw-input mt-1.5 h-11 w-full rounded-xl px-3 text-sm"/></label>
            <label className="block text-xs font-semibold">Monthly pocket money <span className="font-normal text-[var(--sw-text-muted)]">(optional)</span><div className="relative mt-1.5"><span className="absolute left-3 top-3 text-sm text-[var(--sw-text-muted)]">₹</span><input type="number" min="0" value={allowance} onChange={(e) => setAllowance(e.target.value)} placeholder="5000" className="sw-input h-11 w-full rounded-xl pl-8 pr-3 text-sm"/></div></label>
            {error && <p role="alert" className="text-xs text-rose-500">{error}</p>}
            <button className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#9567FF] to-[#548CFF] text-sm font-bold text-white shadow-lg shadow-violet-500/20 transition hover:-translate-y-0.5 hover:brightness-110">Create my Spendora space <ArrowRight size={16}/></button>
          </form>
          <p className="mt-4 text-center text-[11px] leading-5 text-[var(--sw-text-muted)]">Prototype setup: this profile is saved locally in this browser. It does not create a secure online account or sync across devices yet.</p>
        </motion.section>
      </main>
    </div>
  );
}
