import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface IntroSplashProps {
  onComplete?: () => void;
}

export function IntroSplash({ onComplete }: IntroSplashProps) {
  const [phase, setPhase] = useState<'portal' | 'burst' | 'done'>(() => {
    if (typeof window === 'undefined') return 'done';
    const params = new URLSearchParams(window.location.search);
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (params.get('autostart') === '1' || reducedMotion) {
      return 'done';
    }
    return 'portal';
  });

  useEffect(() => {
    if (phase === 'done') {
      onComplete?.();
      return;
    }

    if (phase === 'portal') {
      const burstTimer = window.setTimeout(() => {
        setPhase('burst');
      }, 780);
      return () => window.clearTimeout(burstTimer);
    }

    const doneTimer = window.setTimeout(() => {
      setPhase('done');
      onComplete?.();
    }, 680);

    return () => window.clearTimeout(doneTimer);
  }, [phase, onComplete]);

  return (
    <AnimatePresence>
      {phase !== 'done' && (
        <motion.div
          key="intro-splash"
          data-testid="intro-splash"
          initial={{ opacity: 1 }}
          animate={{ opacity: phase === 'burst' ? 0 : 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.66, ease: [0.22, 1, 0.36, 1] }}
          onClick={() => setPhase('done')}
          className={`fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#02040b] ${
            phase === 'burst' ? 'pointer-events-none' : 'cursor-pointer'
          }`}
          aria-label="MUSTECH 2026 intro"
        >
          {/* Expanding Luminous Vortex Core (00:00 -> 00:01 video opening) */}
          <motion.div
            aria-hidden="true"
            initial={{ scale: 0.35, opacity: 0.35 }}
            animate={
              phase === 'burst'
                ? { scale: 3.6, opacity: 0 }
                : { scale: [0.35, 1.05, 0.96], opacity: [0.35, 0.95, 0.85] }
            }
            transition={{
              duration: phase === 'burst' ? 0.66 : 0.78,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="absolute h-72 w-72 sm:h-96 sm:w-96 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.92)_0%,rgba(56,189,248,0.65)_28%,rgba(79,70,229,0.38)_54%,transparent_76%)] blur-2xl"
          />

          {/* Outer Chromatic Shockwave Rings */}
          <motion.div
            aria-hidden="true"
            initial={{ scale: 0.55, rotate: 0, opacity: 0.45 }}
            animate={
              phase === 'burst'
                ? { scale: 3.1, rotate: 45, opacity: 0 }
                : { scale: 1, rotate: 24, opacity: 0.85 }
            }
            transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
            className="absolute h-64 w-64 sm:h-80 sm:w-80 rounded-full border-2 border-cyan-300/75 shadow-[0_0_80px_rgba(34,211,238,0.55),-8px_0_30px_rgba(244,63,94,0.35),8px_0_30px_rgba(99,102,241,0.45)]"
          />

          {/* Rotating Triangular Prism Wireframe Aperture */}
          <motion.svg
            aria-hidden="true"
            viewBox="0 0 240 240"
            initial={{ scale: 0.6, rotate: -20, opacity: 0.25 }}
            animate={
              phase === 'burst'
                ? { scale: 2.9, rotate: 42, opacity: 0 }
                : { scale: 1.04, rotate: 0, opacity: 0.95 }
            }
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="absolute h-72 w-72 sm:h-96 sm:w-96"
          >
            <defs>
              <linearGradient id="splashPrismStroke" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="45%" stopColor="#22d3ee" />
                <stop offset="100%" stopColor="#818cf8" />
              </linearGradient>
            </defs>
            <polygon
              points="120,18 214,186 26,186"
              fill="rgba(34,211,238,0.06)"
              stroke="url(#splashPrismStroke)"
              strokeWidth="1.6"
            />
            <polygon
              points="120,44 190,170 50,170"
              fill="none"
              stroke="rgba(255,255,255,0.4)"
              strokeWidth="0.9"
            />
          </motion.svg>

          {/* Horizontal Light-Speed Portal Streak */}
          <motion.div
            aria-hidden="true"
            initial={{ scaleX: 0.1, opacity: 0.2 }}
            animate={
              phase === 'burst'
                ? { scaleX: 2.2, scaleY: 3.5, opacity: 0 }
                : { scaleX: 1, opacity: 0.9 }
            }
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="absolute h-0.5 w-full max-w-3xl bg-gradient-to-r from-transparent via-white to-transparent shadow-[0_0_40px_rgba(34,211,238,0.9)]"
          />

          {/* Central MUSTECH Emblem Morphing Into Hero */}
          <motion.div
            initial={{ scale: 0.88, opacity: 0.9 }}
            animate={
              phase === 'burst'
                ? { scale: 0.42, y: '-22vh', opacity: 0 }
                : { scale: 1, y: 0, opacity: 1 }
            }
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex flex-col items-center gap-4"
          >
            <div className="relative h-36 w-36 sm:h-48 sm:w-48 rounded-full p-1.5 bg-gradient-to-tr from-white via-cyan-400 to-violet-500 shadow-[0_0_95px_rgba(56,189,248,0.6)]">
              <img
                src="/assets/aistudio/logo_290e6002.jpeg"
                alt="MUSTECH 2026 Logo"
                referrerPolicy="no-referrer"
                className="h-full w-full rounded-full object-cover bg-[#040712]"
              />
            </div>
            <span className="font-mono text-[11px] tracking-[0.34em] text-cyan-200/85 uppercase">
              INITIALIZING MUSTECH 2026
            </span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
