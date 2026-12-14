import { motion } from 'framer-motion';

export default function AIOrb({ size = 'md', thinking = false }) {
  const dimensions =
    size === 'lg'
      ? 'h-14 w-14'
      : size === 'sm'
        ? 'h-7 w-7'
        : 'h-10 w-10';

  const coreSize =
    size === 'lg'
      ? 'h-9 w-9'
      : size === 'sm'
        ? 'h-4 w-4'
        : 'h-6 w-6';

  return (
    <div
      aria-hidden="true"
      className={`relative flex shrink-0 items-center justify-center ${dimensions}`}
    >
      {/* Outer rotating ring */}
      <motion.span
        animate={{ rotate: 360 }}
        transition={{
          repeat: Infinity,
          duration: thinking ? 2.4 : 9,
          ease: 'linear',
        }}
        className="absolute inset-0 rounded-full border border-dashed border-cyan-400/50 dark:border-cyan-300/45"
      />

      {/* Soft ambient glow */}
      <motion.span
        animate={
          thinking
            ? { scale: [1, 1.24, 1], opacity: [0.45, 0.85, 0.45] }
            : { scale: [1, 1.12, 1], opacity: [0.3, 0.55, 0.3] }
        }
        transition={{
          repeat: Infinity,
          duration: thinking ? 1.1 : 3.2,
          ease: 'easeInOut',
        }}
        className="absolute inset-1 rounded-full bg-gradient-to-tr from-violet-500/40 via-cyan-400/35 to-pink-400/35 blur-md"
      />

      {/* Core glowing sphere */}
      <motion.span
        animate={thinking ? { scale: [0.95, 1.08, 0.95] } : { scale: 1 }}
        transition={{ repeat: Infinity, duration: 1.2, ease: 'easeInOut' }}
        className={`relative flex items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 via-violet-500 to-fuchsia-500 shadow-lg shadow-violet-500/30 ${coreSize}`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-white/90" />
      </motion.span>
    </div>
  );
}
