import { useCallback, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ChevronDown, Home, LogOut, Moon, Plus, ReceiptText, Settings as Cog, Sparkles, Sun, Target } from 'lucide-react';
import { Logo } from './Brand';
import { Button, ErrorState, Skeleton } from './ui';
import TransactionModal from './TransactionModal';
import SmsImportModal from './SmsImportModal';
import BuddyWidget from './BuddyWidget';
import ErrorBoundary from './ErrorBoundary';
import SetupNeeded from './SetupNeeded';
import { QuickAddContext } from '../context/QuickAddContext';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useTheme } from '../context/ThemeContext';
import { useOutsideClick } from '../lib/hooks';
import { parseISO } from '../lib/calc';

// Four places to go. Everything else lives inside these or in the profile menu.
const TABS = [
  { to: '/dashboard', label: 'Home', icon: Home },
  { to: '/transactions', label: 'History', icon: ReceiptText },
  { to: '/plan', label: 'Plan', icon: Target },
  { to: '/coach', label: 'Buddy', icon: Sparkles },
];

function greeting() { const h = new Date().getHours(); return h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : h < 22 ? 'Good evening' : 'Good night'; }

function ProfileMenu() {
  const { profile } = useData(); const { user, signOut } = useAuth(); const { theme, toggle } = useTheme();
  const [open, setOpen] = useState(false); const ref = useRef(null);
  useOutsideClick(ref, () => setOpen(false), open);
  const name = profile?.display_name || user?.email?.split('@')[0] || 'You';
  return (
    <div className="relative" ref={ref}>
      <button className="flex items-center gap-2 rounded-2xl py-1 pl-1 pr-2 transition-colors hover:bg-[var(--accent-soft)]" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Profile menu">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold text-white" style={{ background: 'linear-gradient(135deg,#7B52F5,#50D9E8)' }}>{name.slice(0, 1).toUpperCase()}</span>
        <ChevronDown className="text-3 hidden h-4 w-4 sm:block" />
      </button>
      {open && (
        <div className="card fade-in absolute right-0 z-50 mt-2 w-60 p-2">
          <div className="px-3 py-2"><p className="truncate text-sm font-bold">{name}</p><p className="text-3 truncate text-xs">{user?.email}</p></div>
          <Link to="/settings" className="nav-item" onClick={() => setOpen(false)}><Cog className="h-4 w-4" /> Settings</Link>
          <button className="nav-item w-full" onClick={toggle}>{theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}{theme === 'dark' ? 'Light theme' : 'Dark theme'}</button>
          <button className="nav-item w-full" onClick={() => signOut()}><LogOut className="h-4 w-4" /> Log out</button>
        </div>
      )}
    </div>
  );
}

const tabClass = ({ isActive }) => `flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold ${isActive ? '' : 'text-3'}`;
const tabStyle = ({ isActive }) => (isActive ? { color: 'var(--accent)' } : undefined);

export default function AppShell() {
  const { status, loadError, reload, profile, today } = useData();
  const { pathname } = useLocation();
  const [tx, setTx] = useState({ open: false, editing: null });
  const openAdd = useCallback(() => setTx({ open: true, editing: null }), []);
  const openEdit = useCallback((t) => setTx({ open: true, editing: t }), []);
  const close = useCallback(() => setTx((s) => ({ ...s, open: false })), []);
  const [sms, setSms] = useState(false);
  const openSms = useCallback(() => { setTx((s) => ({ ...s, open: false })); setSms(true); }, []);
  const ctx = useMemo(() => ({ openAdd, openEdit, openSms }), [openAdd, openEdit, openSms]);
  const dateLabel = parseISO(today).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
  const name = (profile?.display_name || '').split(' ')[0];

  return (
    <QuickAddContext.Provider value={ctx}>
      <div className="app-bg min-h-screen">
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-[15rem] flex-col border-r px-4 py-6 lg:flex" style={{ background: 'var(--bg-2)', borderColor: 'var(--border)' }}>
          <Link to="/dashboard" className="mb-8 px-2" aria-label="Spendora AI home"><Logo /></Link>
          <nav className="flex flex-1 flex-col gap-1" aria-label="Main">
            {TABS.map((n) => <NavLink key={n.to} to={n.to} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}><n.icon className="h-[18px] w-[18px]" />{n.label}</NavLink>)}
          </nav>
          <NavLink to="/settings" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}><Cog className="h-[18px] w-[18px]" /> Settings</NavLink>
        </aside>

        <div className="lg:pl-[15rem]">
          <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-3 border-b px-4 backdrop-blur-xl sm:px-6 lg:px-8" style={{ background: 'color-mix(in srgb, var(--bg) 82%, transparent)', borderColor: 'var(--border)' }}>
            <div className="min-w-0 lg:hidden"><Logo size={32} /></div>
            <div className="hidden min-w-0 lg:block"><p className="font-display truncate text-lg font-bold leading-tight">{greeting()}{name ? `, ${name}` : ''}</p><p className="text-3 text-xs">{dateLabel}</p></div>
            <div className="flex items-center gap-2">
              <Button onClick={openAdd} className="hidden sm:inline-flex" disabled={status !== 'ready'}><Plus className="h-4 w-4" /> Add expense</Button>
              <ProfileMenu />
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1100px] px-4 pb-32 pt-6 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8">
            {status === 'loading' && <div className="space-y-4" aria-busy="true"><Skeleton className="h-10 w-64" /><Skeleton className="h-48" /><div className="grid gap-4 sm:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-28" />)}</div></div>}
            {status === 'setup' && <SetupNeeded detail={loadError} onRetry={reload} />}
            {status === 'error' && <ErrorState title="Could not load your data" message={loadError} onRetry={reload} />}
            {status === 'ready' && <ErrorBoundary resetKey={pathname}><Outlet /></ErrorBoundary>}
          </main>
        </div>

        {status === 'ready' && (<>
          <nav className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 items-end border-t px-2 pb-[max(.4rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-xl lg:hidden" style={{ background: 'color-mix(in srgb, var(--bg-2) 92%, transparent)', borderColor: 'var(--border)' }} aria-label="Primary">
            {TABS.slice(0, 2).map((n) => <NavLink key={n.to} to={n.to} className={tabClass} style={tabStyle}><n.icon className="h-5 w-5" />{n.label}</NavLink>)}
            <button onClick={openAdd} aria-label="Add expense" className="mx-auto -mt-5 flex h-14 w-14 items-center justify-center rounded-full text-white" style={{ background: 'linear-gradient(135deg,#7B52F5,#9A70FF)', boxShadow: '0 10px 24px -8px rgba(120,80,245,.9), 0 0 0 4px var(--bg)' }}><Plus className="h-6 w-6" /></button>
            {TABS.slice(2).map((n) => <NavLink key={n.to} to={n.to} className={tabClass} style={tabStyle}><n.icon className="h-5 w-5" />{n.label}</NavLink>)}
          </nav>
          <TransactionModal open={tx.open} onClose={close} editing={tx.editing} onSms={openSms} />
          <SmsImportModal open={sms} onClose={() => setSms(false)} />
          <BuddyWidget />
        </>)}
      </div>
    </QuickAddContext.Provider>
  );
}
