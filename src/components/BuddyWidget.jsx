import { X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { Buddy } from './Brand';
import ChatPanel from './ChatPanel';
import { useCoach } from '../context/CoachContext';

export default function BuddyWidget() {
  const { open, setOpen } = useCoach();
  const { pathname } = useLocation();
  if (pathname === '/coach') return null;
  return (
    <>
      {open && (
        <div className="sheet-in card fixed inset-x-0 bottom-0 top-14 z-[60] flex flex-col rounded-b-none p-4 sm:inset-x-auto sm:bottom-24 sm:right-6 sm:top-auto sm:h-[min(640px,calc(100vh-8rem))] sm:w-[400px] sm:rounded-b-[22px]" role="dialog" aria-label="Spendora Buddy chat">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2"><Buddy size="xs" bob={false} /><div><p className="text-sm font-bold leading-tight">Spendora Buddy</p><p className="text-3 text-xs">Your money coach</p></div></div>
            <button className="icon-btn" onClick={() => setOpen(false)} aria-label="Close chat"><X className="h-5 w-5" /></button>
          </div>
          <div className="min-h-0 flex-1"><ChatPanel compact /></div>
        </div>
      )}
      <button onClick={() => setOpen(!open)} aria-label={open ? 'Close Spendora Buddy' : 'Open Spendora Buddy'} aria-expanded={open}
        className={`fixed bottom-[88px] right-4 z-[61] flex h-14 w-14 items-center justify-center rounded-full transition-transform hover:scale-105 active:scale-95 lg:bottom-6 lg:right-6 lg:h-16 lg:w-16 ${open ? 'max-sm:hidden' : ''}`}
        style={{ background: 'linear-gradient(135deg, #2A1F66, #4B35B8)', boxShadow: '0 12px 30px -8px rgba(110,80,245,.75), 0 0 0 1px rgba(154,112,255,.5)' }}>
        <Buddy size="sm" bob={false} className="!h-11 !w-11 lg:!h-12 lg:!w-12" />
      </button>
    </>
  );
}
