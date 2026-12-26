import { useCallback, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bell, BookOpen, CalendarClock, ChartNoAxesColumn, ChevronDown, LayoutDashboard, LogOut, Menu, Moon, PiggyBank, Plus, ReceiptText, Settings as Cog, Sparkles, Sun, Target, Wallet, X } from 'lucide-react';
import { Logo } from './Brand';
import { Button, ErrorState, Modal, Skeleton } from './ui';
import TransactionModal from './TransactionModal';
import BuddyWidget from './BuddyWidget';
import ErrorBoundary from './ErrorBoundary';
import SetupNeeded from './SetupNeeded';
import { QuickAddContext } from '../context/QuickAddContext';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useTheme } from '../context/ThemeContext';
import { useOutsideClick } from '../lib/hooks';
import { parseISO } from '../lib/calc';

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/transactions', label: 'Transactions', icon: ReceiptText },
  { to: '/budgets', label: 'Budgets', icon: Wallet },
  { to: '/goals', label: 'Savings Goals', icon: PiggyBank },
  { to: '/bills', label: 'Bills & Reminders', icon: CalendarClock },
  { to: '/coach', label: 'AI Money Coach', icon: Sparkles },
  { to: '/reports', label: 'Reports', icon: ChartNoAxesColumn },
  { to: '/settings', label: 'Settings', icon: Cog },
];

function greeting() { const h = new Date().getHours(); return h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : h < 22 ? 'Good evening' : 'Good night'; }

function NotificationsMenu() {
  const { notifications, actions } = useData();
  const [open, setOpen] = useState(false);
  const ref = useRef(null); const nav = useNavigate();
  useOutsideClick(ref, () => setOpen(false), open);
  const unread = notifications.filter((n) => !n.read).length;
  return (
    <div className="relative" ref={ref}>
      <button className="icon-btn" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} aria-expanded={open} onClick={() => setOpen(!open)}>
        <Bell className="h-5 w-5" />{unread > 0 && <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white" style={{ background: 'var(--bad)' }}>{unread}</span>}
      </button>
      {open && (
        <div className="card fade-in absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] p-2">
          <div className="flex items-center justify-between px-3 py-2"><p className="text-sm font-bold">Notifications</p>{unread > 0 && <button className="text-xs font-semibold" style={{ color: 'var(--accent)' }} onClick={() => actions.markAllNotificationsRead().catch(() => {})}>Mark all read</button>}</div>
          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 && <p className="text-2 px-3 py-6 text-center text-sm">Nothing yet. Bill and budget alerts show up here when you open Spendora.</p>}
            {notifications.slice(0, 12).map((n) => (
              <button key={n.id} className="tx-row flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left" onClick={() => { actions.markNotificationRead(n.id).catch(() => {}); setOpen(false); if (n.link) nav(n.link); }}>
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: n.read ? 'transparent' : 'var(--accent)' }} />
                <span className="min-w-0"><span className={`block text-sm ${n.read ? '' : 'font-semibold'}`}>{n.title}</span>{n.body && <span className="text-2 block text-xs">{n.body}</span>}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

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
          <Link to="/settings" className="nav-item" onClick={() => setOpen(false)}><Cog className="h-4 w-4" /> Profile & settings</Link>
          <button className="nav-item w-full" onClick={toggle}>{theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}{theme === 'dark' ? 'Light theme' : 'Dark theme'}</button>
          <button className="nav-item w-full" onClick={() => signOut()}><LogOut className="h-4 w-4" /> Log out</button>
        </div>
      )}
    </div>
  );
}

function MoreSheet({ open, onClose }) {
  const items = [NAV[3], NAV[4], NAV[5], NAV[6], { to: '/learn', label: 'Learn the basics', icon: BookOpen }, NAV[7]];
  return (
    <Modal open={open} onClose={onClose} title="More">
      <nav className="grid grid-cols-2 gap-2">
        {items.map((n) => <NavLink key={n.to} to={n.to} onClick={onClose} className={({ isActive }) => `nav-item card-flat ${isActive ? 'active' : ''}`}><n.icon className="h-5 w-5" />{n.label}</NavLink>)}
      </nav>
    </Modal>
  );
}

export default function AppShell() {
  const { status, loadError, reload, profile, today } = useData();
  const { theme, toggle } = useTheme();
  const { pathname } = useLocation();
  const [tx, setTx] = useState({ open: false, editing: null });
  const [more, setMore] = useState(false);
  const openAdd = useCallback(() => setTx({ open: true, editing: null }), []);
  const openEdit = useCallback((t) => setTx({ open: true, editing: t }), []);
  const close = useCallback(() => setTx((s) => ({ ...s, open: false })), []);
  const ctx = useMemo(() => ({ openAdd, openEdit }), [openAdd, openEdit]);
  const dateLabel = parseISO(today).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
  const name = (profile?.display_name || '').split(' ')[0];

  return (
    <QuickAddContext.Provider value={ctx}>
      <div className="app-bg min-h-screen">
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-[17rem] flex-col border-r px-4 py-6 lg:flex" style={{ background: 'var(--bg-2)', borderColor: 'var(--border)' }}>
          <Link to="/dashboard" className="mb-8 px-2" aria-label="Spendora AI home"><Logo /></Link>
          <nav className="flex flex-1 flex-col gap-1" aria-label="Main">
            {NAV.map((n) => <NavLink key={n.to} to={n.to} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}><n.icon className="h-[18px] w-[18px]" />{n.label}</NavLink>)}
          </nav>
          <NavLink to="/learn" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}><BookOpen className="h-[18px] w-[18px]" /> Learn the basics</NavLink>
        </aside>

        <div className="lg:pl-[17rem]">
          <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-3 border-b px-4 backdrop-blur-xl sm:px-6 lg:px-8" style={{ background: 'color-mix(in srgb, var(--bg) 82%, transparent)', borderColor: 'var(--border)' }}>
            <div className="min-w-0 lg:hidden"><Logo size={32} /></div>
            <div className="hidden min-w-0 lg:block"><p className="font-display truncate text-lg font-bold leading-tight">{greeting()}{name ? `, ${name}` : ''}</p><p className="text-3 text-xs">{dateLabel}</p></div>
            <div className="flex items-center gap-1 sm:gap-2">
              <Button onClick={openAdd} className="hidden sm:inline-flex" disabled={status !== 'ready'}><Plus className="h-4 w-4" /> Quick add expense</Button>
              <button className="icon-btn" onClick={toggle} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>{theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}</button>
              {status === 'ready' && <NotificationsMenu />}
              <ProfileMenu />
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1180px] px-4 pb-32 pt-6 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8">
            {status === 'loading' && <div className="space-y-4" aria-busy="true"><Skeleton className="h-10 w-64" /><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)}</div><Skeleton className="h-72" /></div>}
            {status === 'setup' && <SetupNeeded detail={loadError} onRetry={reload} />}
            {status === 'error' && <ErrorState title="Could not load your data" message={loadError} onRetry={reload} />}
            {status === 'ready' && <ErrorBoundary resetKey={pathname}><Outlet /></ErrorBoundary>}
          </main>
        </div>

        {status === 'ready' && (<>
          <nav className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 items-end border-t px-2 pb-[max(.4rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-xl lg:hidden" style={{ background: 'color-mix(in srgb, var(--bg-2) 92%, transparent)', borderColor: 'var(--border)' }} aria-label="Primary">
            <NavLink to="/dashboard" className={({ isActive }) => `flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold ${isActive ? '' : 'text-3'}`} style={({ isActive }) => (isActive ? { color: 'var(--accent)' } : undefined)}><LayoutDashboard className="h-5 w-5" />Home</NavLink>
            <NavLink to="/transactions" className={({ isActive }) => `flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold ${isActive ? '' : 'text-3'}`} style={({ isActive }) => (isActive ? { color: 'var(--accent)' } : undefined)}><ReceiptText className="h-5 w-5" />Spending</NavLink>
            <button onClick={openAdd} aria-label="Quick add expense" className="mx-auto -mt-5 flex h-14 w-14 items-center justify-center rounded-full text-white" style={{ background: 'linear-gradient(135deg,#7B52F5,#9A70FF)', boxShadow: '0 10px 24px -8px rgba(120,80,245,.9), 0 0 0 4px var(--bg)' }}><Plus className="h-6 w-6" /></button>
            <NavLink to="/budgets" className={({ isActive }) => `flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold ${isActive ? '' : 'text-3'}`} style={({ isActive }) => (isActive ? { color: 'var(--accent)' } : undefined)}><Wallet className="h-5 w-5" />Budgets</NavLink>
            <button onClick={() => setMore(true)} className="text-3 flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold"><Menu className="h-5 w-5" />More</button>
          </nav>
          <MoreSheet open={more} onClose={() => setMore(false)} />
          <TransactionModal open={tx.open} onClose={close} editing={tx.editing} />
          <BuddyWidget />
        </>)}
      </div>
    </QuickAddContext.Provider>
  );
}
