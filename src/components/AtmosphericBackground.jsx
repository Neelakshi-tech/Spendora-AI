import { motion } from 'framer-motion';

const PARTICLES = [
  { id: 'p1', left: '12%', top: '18%', size: 4, color: '#9567FF', delay: 0, dur: 9 },
  { id: 'p2', left: '28%', top: '72%', size: 3, color: '#50D9E8', delay: 1.5, dur: 11 },
  { id: 'p3', left: '64%', top: '14%', size: 5, color: '#548CFF', delay: 0.8, dur: 10 },
  { id: 'p4', left: '82%', top: '38%', size: 3, color: '#E879D4', delay: 2.2, dur: 12 },
  { id: 'p5', left: '48%', top: '84%', size: 4, color: '#51D6A5', delay: 1.1, dur: 9.5 },
  { id: 'p6', left: '91%', top: '76%', size: 4, color: '#50D9E8', delay: 0.4, dur: 11.5 },
];

export default function AtmosphericBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Fine grid pattern */}
      <div className="sw-grid-overlay absolute inset-0 opacity-70 dark:opacity-100" />

      {/* Gradient wave accent near bottom */}
      <img
        src="/assets/backgrounds/ambient-waves.svg"
        alt=""
        referrerPolicy="no-referrer"
        className="absolute bottom-0 left-0 w-full max-h-[320px] object-cover opacity-65 dark:opacity-80"
      />

      {/* Soft ambient blurred light orbs */}
      <div className="absolute -left-24 top-10 h-80 w-80 rounded-full bg-[#9567FF]/10 blur-[110px] dark:bg-[#9567FF]/15" />
      <div className="absolute -right-20 top-1/4 h-96 w-96 rounded-full bg-[#548CFF]/10 blur-[120px] dark:bg-[#548CFF]/14" />
      <div className="absolute bottom-8 left-1/3 h-72 w-72 rounded-full bg-[#50D9E8]/10 blur-[110px]" />

      {/* Subtle floating particles */}
      {PARTICLES.map((p) => (
        <motion.span
          key={p.id}
          style={{
            left: p.left,
            top: p.top,
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
          }}
          animate={{
            y: [0, -18, 0],
            opacity: [0.2, 0.55, 0.2],
          }}
          transition={{
            repeat: Infinity,
            duration: p.dur,
            delay: p.delay,
            ease: 'easeInOut',
          }}
          className="absolute rounded-full blur-[0.5px]"
        />
      ))}
    </div>
  );
}
