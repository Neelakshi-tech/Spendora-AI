import { useId } from 'react';

export function LogoMark({ size = 36 }) {
  const id = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
      <defs>
        <linearGradient id={`${id}a`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#7B52F5" /><stop offset=".6" stopColor="#9A70FF" /><stop offset="1" stopColor="#50D9E8" /></linearGradient>
      </defs>
      <rect width="64" height="64" rx="19" fill={`url(#${id}a)`} />
      {/* an S drawn as a coin-stack curve, with a spark */}
      <path d="M44 22.5c-3-3.2-7-4.8-12-4.8-7.6 0-12.4 3.7-12.4 9 0 5.6 4.6 7.6 11.6 9l3.2.7c4 .9 5.6 2 5.6 3.9 0 2.3-2.7 3.8-7 3.8-4.5 0-8.4-1.7-11.3-4.8" fill="none" stroke="#fff" strokeWidth="5.2" strokeLinecap="round" />
      <circle cx="46.5" cy="16.5" r="4.4" fill="#fff" /><circle cx="46.5" cy="16.5" r="1.7" fill="#7B52F5" />
    </svg>
  );
}

export function Logo({ size = 36, showText = true }) {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark size={size} />
      {showText && <span className="font-display text-[1.28rem] font-extrabold tracking-tight">Spendora<span style={{ color: 'var(--accent)' }}> AI</span></span>}
    </div>
  );
}

const SIZES = { xs: 'h-9 w-9', sm: 'h-12 w-12', md: 'h-20 w-20', lg: 'h-32 w-32', xl: 'h-44 w-44' };
/** Spendora Buddy — the same robot everywhere. */
export function Buddy({ size = 'md', bob = true, thinking = false, className = '' }) {
  const src = size === 'xs' || size === 'sm' ? '/assets/spendora-bot-sm.png' : size === 'md' ? '/assets/spendora-bot-md.png' : '/assets/spendora-bot.png';
  return (
    <div className={`relative shrink-0 ${SIZES[size]} ${className}`}>
      <div aria-hidden className="absolute inset-[12%] rounded-full opacity-60 blur-2xl" style={{ background: 'radial-gradient(circle, var(--accent), transparent 70%)' }} />
      <img src={src} alt="Spendora Buddy, the friendly money robot" className={`relative h-full w-full object-contain ${bob && !thinking ? 'buddy-bob' : ''} ${thinking ? 'animate-pulse' : ''}`} draggable="false" />
    </div>
  );
}
