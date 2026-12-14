import { useState } from 'react';
import { motion } from 'framer-motion';

const SIZE_CONFIG = {
  hero: {
    src: '/assets/spendora-bot.png',
    wrapper: 'h-40 w-40 sm:h-48 sm:w-48',
    ring1: 'inset-2',
    ring2: 'inset-6',
  },
  lg: {
    src: '/assets/spendora-bot.png',
    wrapper: 'h-32 w-32 sm:h-36 sm:w-36',
    ring1: 'inset-1',
    ring2: 'inset-4',
  },
  md: {
    src: '/assets/spendora-bot-md.png',
    wrapper: 'h-24 w-24',
    ring1: 'inset-1',
    ring2: 'inset-3',
  },
  sm: {
    src: '/assets/spendora-bot-sm.png',
    wrapper: 'h-14 w-14',
    ring1: 'inset-0',
    ring2: 'inset-1.5',
  },
  mini: {
    src: '/assets/spendora-bot-sm.png',
    wrapper: 'h-10 w-10',
    ring1: 'inset-0',
    ring2: 'inset-1',
  },
};

export default function RobotMascot({
  size = 'md',
  thinking = false,
  showRings = true,
  className = '',
  alt = 'Spendora AI companion robot mascot',
}) {
  const [imgError, setImgError] = useState(false);
  const cfg = SIZE_CONFIG[size] || SIZE_CONFIG.md;

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center select-none ${cfg.wrapper} ${className}`}
    >
      {/* Subtle purple-cyan ambient radial aura */}
      <motion.div
        aria-hidden="true"
        animate={
          thinking
            ? { scale: [0.95, 1.15, 0.95], opacity: [0.45, 0.85, 0.45] }
            : { scale: [0.96, 1.06, 0.96], opacity: [0.35, 0.6, 0.35] }
        }
        transition={{
          repeat: Infinity,
          duration: thinking ? 1.4 : 3.8,
          ease: 'easeInOut',
        }}
        className="pointer-events-none absolute inset-2 rounded-full bg-gradient-to-tr from-[#9567FF]/35 via-[#548CFF]/30 to-[#50D9E8]/35 blur-2xl"
      />

      {showRings && (
        <>
          <motion.span
            aria-hidden="true"
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: thinking ? 5 : 16, ease: 'linear' }}
            className={`pointer-events-none absolute rounded-full border border-dashed border-[#50D9E8]/35 ${cfg.ring1}`}
          />
          <motion.span
            aria-hidden="true"
            animate={{ rotate: -360 }}
            transition={{ repeat: Infinity, duration: thinking ? 7 : 22, ease: 'linear' }}
            className={`pointer-events-none absolute rounded-full border border-[#9567FF]/25 ${cfg.ring2}`}
          />
        </>
      )}

      {/* Floating + subtle breathing robot render */}
      <motion.div
        animate={{
          y: size === 'mini' ? [0, -3, 0] : [0, -7, 0],
          scale: thinking ? [1, 1.04, 1] : [1, 1.02, 1],
        }}
        transition={{
          repeat: Infinity,
          duration: thinking ? 1.8 : 4.2,
          ease: 'easeInOut',
        }}
        className="relative z-10 h-full w-full flex items-center justify-center"
      >
        {!imgError ? (
          <img
            src={cfg.src}
            alt={alt}
            onError={() => setImgError(true)}
            referrerPolicy="no-referrer"
            className="h-full w-full object-contain drop-shadow-[0_14px_24px_rgba(84,140,255,0.28)]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-[#9567FF] to-[#548CFF] text-xs font-bold text-white">
            AI
          </div>
        )}
      </motion.div>
    </div>
  );
}
