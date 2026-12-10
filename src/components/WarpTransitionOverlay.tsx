import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

export interface WarpPulseState {
  key: number;
  label: string;
}

interface WarpTransitionOverlayProps {
  pulse: WarpPulseState | null;
}

export function WarpTransitionOverlay({ pulse }: WarpTransitionOverlayProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden select-none"
    >
      {/* Hidden SVG filter for genuine chromatic radial displacement */}
      <svg className="absolute h-0 w-0 overflow-hidden" focusable="false">
        <defs>
          <filter id="mustech-chromatic-lens" x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.014 0.045"
              numOctaves="2"
              seed="7"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="28"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      <AnimatePresence mode="wait">
        {pulse && (
          <motion.div
            key={pulse.key}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 1, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.56, times: [0, 0.18, 0.72, 1], ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 flex items-center justify-center"
          >
            {/* Subtle radial vignette lens burst */}
            <motion.div
              initial={{ scale: 0.25, opacity: 0.85 }}
              animate={{ scale: 2.6, opacity: 0 }}
              transition={{ duration: 0.56, ease: [0.16, 1, 0.3, 1] }}
              className="absolute h-80 w-80 rounded-full border-2 border-cyan-300/60 shadow-[0_0_90px_rgba(34,211,238,0.55),inset_0_0_50px_rgba(129,140,248,0.45)]"
            />

            {/* Secondary RGB-fringed shockwave ring */}
            <motion.div
              initial={{ scale: 0.18, opacity: 0.7 }}
              animate={{ scale: 3.1, opacity: 0 }}
              transition={{ duration: 0.54, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
              className="absolute h-72 w-72 rounded-full border border-fuchsia-400/50 shadow-[0_0_70px_rgba(244,63,94,0.35)]"
            />

            {/* Horizontal luminous curtain beam */}
            <motion.div
              initial={{ x: '-115%', opacity: 0.8 }}
              animate={{ x: '115%', opacity: [0.1, 0.95, 0.1] }}
              transition={{ duration: 0.52, ease: [0.65, 0, 0.35, 1] }}
              className="absolute inset-y-0 w-56 bg-gradient-to-r from-transparent via-cyan-300/20 to-transparent blur-xl"
            />

            {/* RGB Chromatic Split Kinetic Echo */}
            <div
              className="relative flex items-center justify-center"
              style={{ filter: 'url(#mustech-chromatic-lens)' }}
            >
              <motion.span
                initial={{ x: -24, scale: 0.88, opacity: 0 }}
                animate={{ x: [-26, -6, -18], scale: [0.88, 1.18, 1.38], opacity: [0, 0.72, 0] }}
                transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
                className="absolute font-display text-3xl sm:text-5xl font-extrabold tracking-[0.22em] text-rose-500/80 mix-blend-screen whitespace-nowrap"
              >
                {pulse.label}
              </motion.span>
              <motion.span
                initial={{ x: 24, scale: 0.88, opacity: 0 }}
                animate={{ x: [26, 6, 18], scale: [0.88, 1.18, 1.38], opacity: [0, 0.78, 0] }}
                transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
                className="absolute font-display text-3xl sm:text-5xl font-extrabold tracking-[0.22em] text-cyan-300/85 mix-blend-screen whitespace-nowrap"
              >
                {pulse.label}
              </motion.span>
              <motion.span
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: [0.9, 1.16, 1.34], opacity: [0, 0.9, 0] }}
                transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
                className="font-display text-3xl sm:text-5xl font-extrabold tracking-[0.22em] text-white whitespace-nowrap drop-shadow-[0_0_24px_rgba(34,211,238,0.85)]"
              >
                {pulse.label}
              </motion.span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
