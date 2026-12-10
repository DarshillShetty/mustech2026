import { useEffect, useState } from 'react';
import type { SectionId } from './Navbar';

interface ViewportHudProps {
  activeSection: SectionId;
}

const SECTION_LABELS: Record<SectionId, { index: string; code: string }> = {
  home: { index: '01', code: 'PORTAL // HERO' },
  about: { index: '02', code: 'VISION // ABOUT' },
  events: { index: '03', code: 'SHOWCASE // EVENTS' },
  contact: { index: '04', code: 'NETWORK // CONTACT' },
};

export function ViewportHud({ activeSection }: ViewportHudProps) {
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const pct = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      setScrollProgress(pct);
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const meta = SECTION_LABELS[activeSection];
  const progressPercent = Math.round(scrollProgress * 100);
  const rotationDeg = Math.round(scrollProgress * 360);
  const circumference = 2 * Math.PI * 26;
  const strokeOffset = circumference * (1 - scrollProgress);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[5] overflow-hidden select-none"
    >
      {/* Subtle Architectural Hairline Grid Columns */}
      <div className="mx-auto flex h-full max-w-7xl justify-between px-4 sm:px-6 lg:px-8">
        <div className="h-full w-px bg-gradient-to-b from-transparent via-slate-200/[0.06] to-transparent" />
        <div className="hidden md:block h-full w-px bg-gradient-to-b from-transparent via-cyan-300/[0.045] to-transparent" />
        <div className="hidden lg:block h-full w-px bg-gradient-to-b from-transparent via-slate-200/[0.04] to-transparent" />
        <div className="hidden md:block h-full w-px bg-gradient-to-b from-transparent via-cyan-300/[0.045] to-transparent" />
        <div className="h-full w-px bg-gradient-to-b from-transparent via-slate-200/[0.06] to-transparent" />
      </div>

      {/* Subtle Corner Reticle Crosshairs */}
      <div className="hidden sm:block fixed left-4 top-20 font-mono text-[10px] tracking-[0.22em] text-cyan-300/45">
        + SYS.MUSTECH.26
      </div>
      <div className="hidden sm:block fixed left-4 bottom-5 font-mono text-[10px] tracking-[0.22em] text-slate-400/50">
        [{meta.index}] {meta.code}
      </div>

      {/* Orbital Telemetry Dial (Right Edge on XL Screens, inspired by reference HUD) */}
      <div className="hidden xl:flex fixed right-6 top-1/2 -translate-y-1/2 flex-col items-center gap-3">
        <div className="relative flex h-16 w-16 items-center justify-center rounded-full border border-slate-300/15 bg-[#040712]/35 backdrop-blur-sm">
          <svg
            viewBox="0 0 64 64"
            className="h-full w-full -rotate-90"
            style={{ transform: `rotate(${rotationDeg - 90}deg)` }}
          >
            <circle
              cx="32"
              cy="32"
              r="26"
              fill="none"
              stroke="rgba(148, 163, 184, 0.16)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <circle
              cx="32"
              cy="32"
              r="26"
              fill="none"
              stroke="url(#hudDialGradient)"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeOffset}
            />
            <defs>
              <linearGradient id="hudDialGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#22d3ee" />
                <stop offset="100%" stopColor="#818cf8" />
              </linearGradient>
            </defs>
          </svg>
          <span className="absolute font-mono text-[10px] font-semibold tracking-wider text-cyan-200 tabular-nums">
            {String(progressPercent).padStart(2, '0')}%
          </span>
        </div>

        <div className="flex flex-col items-center gap-1 font-mono text-[9px] tracking-[0.2em] text-slate-400/75 uppercase">
          <span>{meta.index}</span>
          <span className="h-8 w-px bg-gradient-to-b from-cyan-400/50 to-transparent" />
        </div>
      </div>
    </div>
  );
}
