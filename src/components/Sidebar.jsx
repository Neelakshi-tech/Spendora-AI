import { NavLink } from 'react-router-dom';
import {
  ArrowLeftRight,
  LayoutDashboard,
  Settings,
  Sparkles,
  Target,
  CalendarDays,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import RobotMascot from './RobotMascot';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/transactions', label: 'My spending', icon: ArrowLeftRight },
  { to: '/budgets', label: 'My plan', icon: Target },
  { to: '/assistant', label: 'AI Coach', icon: Sparkles },
  { to: '/student-life', label: 'Bills & lists', icon: CalendarDays },
  { to: '/settings', label: 'Settings', icon: Settings },
];

function SidebarContent({ onNavigate }) {
  return (
    <div className="flex h-full flex-col justify-between px-4 py-6">
      <div>
        <NavLink
          to="/"
          onClick={onNavigate}
          className="mb-7 flex items-center gap-3 px-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-xl"
        >
          <img
            src="/assets/logo-icon.svg"
            alt="Spendora AI logo"
            className="h-9 w-9 shrink-0 rounded-xl"
            referrerPolicy="no-referrer"
          />
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-[#F5F4FF] whitespace-nowrap">
            Spend<span className="text-[#9567FF]">ora</span>{' '}
            <span className="bg-gradient-to-r from-[#50D9E8] to-[#9567FF] bg-clip-text text-transparent">
              AI
            </span>
          </span>
        </NavLink>

        <nav aria-label="Main navigation" className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150 whitespace-nowrap ${
                    isActive
                      ? 'bg-gradient-to-r from-[#9567FF] to-[#548CFF] text-white shadow-lg shadow-[#9567FF]/25'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-[#A3A9C4] dark:hover:bg-white/5 dark:hover:text-white'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`h-[18px] w-[18px] shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                        isActive
                          ? 'text-white'
                          : 'text-slate-400 dark:text-[#7B82A1] group-hover:text-[#9567FF]'
                      }`}
                    />
                    <span>{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Minimal Robot Companion Link */}
      <NavLink
        to="/assistant"
        onClick={onNavigate}
        className="group mt-6 flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/90 px-3.5 py-3 transition-colors hover:border-[#9567FF]/40 dark:border-[#9567FF]/20 dark:bg-[#171D35]/85"
      >
        <RobotMascot size="sm" showRings={false} />
        <div className="min-w-0">
          <p className="font-display text-xs font-bold text-slate-900 dark:text-[#F5F4FF]">
            Ask AI Coach
          </p>
          <p className="text-[11px] text-slate-500 dark:text-[#A3A9C4]">
            Spending &amp; limits
          </p>
        </div>
      </NavLink>
    </div>
  );
}

export default function Sidebar({ mobileOpen, onClose }) {
  return (
    <>
      <aside className="sw-sidebar hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col">
        <SidebarContent />
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={onClose}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="sw-sidebar relative z-10 flex h-full w-72 max-w-[82vw] flex-col"
            >
              <button
                type="button"
                onClick={onClose}
                aria-label="Close navigation menu"
                className="absolute right-3 top-4 flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
              <SidebarContent onNavigate={onClose} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
