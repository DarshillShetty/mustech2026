import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'motion/react';
import { ArrowDown, ArrowRight } from 'lucide-react';
import type { SectionId } from './Navbar';
import { PrismStage } from './PrismStage';

gsap.registerPlugin(ScrollTrigger);

interface HeroProps {
  onNavigateSection: (section: SectionId) => void;
}

export function Hero({ onNavigateSection }: HeroProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const topWatermarkRef = useRef<HTMLDivElement | null>(null);
  const bottomWatermarkRef = useRef<HTMLDivElement | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: el,
        start: 'top top',
        end: 'bottom top',
        scrub: true,
        onUpdate: (self) => {
          setScrollProgress(self.progress);
        },
      });

      if (topWatermarkRef.current) {
        gsap.to(topWatermarkRef.current, {
          xPercent: -12,
          opacity: 0.12,
          ease: 'none',
          scrollTrigger: {
            trigger: el,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.4,
          },
        });
      }

      if (bottomWatermarkRef.current) {
        gsap.to(bottomWatermarkRef.current, {
          xPercent: 12,
          opacity: 0.14,
          ease: 'none',
          scrollTrigger: {
            trigger: el,
            start: 'top top',
            end: 'bottom top',
            scrub: 0.4,
          },
        });
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="home"
      ref={sectionRef}
      className="relative flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center overflow-hidden px-4 py-16 sm:px-6 lg:px-8"
    >
      {/* Interactive 3D Refractive Glass Prism (WebGL2 shader + pointer/scroll reactivity) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center"
      >
        <PrismStage scrollProgress={scrollProgress} />
      </div>

      {/* Massive Kinetic Background Typography (scrubs laterally on scroll like ALCHE -> WORKS) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] flex flex-col items-center justify-center overflow-hidden select-none"
      >
        <div
          ref={topWatermarkRef}
          className="font-display text-[17vw] sm:text-[14vw] font-extrabold leading-none tracking-[0.06em] kinetic-outline-text whitespace-nowrap"
        >
          MUSTECH
        </div>
        <div
          ref={bottomWatermarkRef}
          className="-mt-2 sm:-mt-6 font-display text-[16vw] sm:text-[13vw] font-extrabold leading-none tracking-[0.14em] text-cyan-300/[0.045] whitespace-nowrap"
        >
          2026 // MCA
        </div>
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.88 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="mb-8"
        >
          <div className="relative mx-auto h-24 w-24 sm:h-28 sm:w-28 rounded-full p-1 bg-gradient-to-tr from-cyan-400/80 via-blue-500/50 to-violet-500/80 shadow-[0_0_50px_rgba(34,211,238,0.28)]">
            <img
              src="/assets/aistudio/logo_290e6002.jpeg"
              alt="MUSTECH 2026 official emblem"
              referrerPolicy="no-referrer"
              className="h-full w-full rounded-full object-cover bg-[#050918]"
            />
          </div>
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08 }}
          className="mb-4 text-xs sm:text-sm font-medium tracking-wider text-slate-300"
        >
          Department of MCA <span aria-hidden="true" className="mx-2 text-slate-500">·</span> Meesee Gang (@meesee_gang_09)
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 18, letterSpacing: '0.08em' }}
          animate={{ opacity: 1, y: 0, letterSpacing: '-0.02em' }}
          transition={{ duration: 0.65, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
          className="font-display text-balance max-w-full text-[2.35rem] leading-[1.08] sm:text-6xl lg:text-7xl font-extrabold tracking-tight metallic-text drop-shadow-[0_12px_36px_rgba(4,7,18,0.65)]"
        >
          MUSTECH 2026
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.22 }}
          className="mt-4 font-display text-lg sm:text-2xl font-semibold tracking-[0.18em] text-cyan-300"
        >
          STYLE MEETS TECHNOLOGY
        </motion.p>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mt-6 max-w-2xl text-base sm:text-lg leading-relaxed text-slate-200/95"
        >
          A celebration of creativity, innovation, technology, and talent organized by the Department of MCA and Meesee Gang.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.38 }}
          className="mt-10 flex flex-wrap items-center justify-center gap-4"
        >
          <button
            type="button"
            onClick={() => onNavigateSection('events')}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-blue-500 px-6 py-3 text-sm sm:text-base font-semibold text-slate-950 shadow-xl shadow-cyan-500/25 transition hover:brightness-110 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
          >
            <span>Explore Events</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onNavigateSection('about')}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-400/35 bg-[#040712]/35 px-6 py-3 text-sm sm:text-base font-medium text-slate-100 backdrop-blur-sm transition hover:border-cyan-400/60 hover:text-white active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
          >
            <span>About the Fest</span>
          </button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.55 }}
          className="mt-16"
        >
          <button
            type="button"
            onClick={() => onNavigateSection('about')}
            aria-label="Scroll down to About MUSTECH 2026"
            className="group inline-flex flex-col items-center gap-2 text-xs font-medium text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer"
          >
            <span>Scroll to explore</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-400/35 bg-transparent group-hover:border-cyan-400/60 transition-colors">
              <ArrowDown className="h-4 w-4 animate-bounce" aria-hidden="true" />
            </span>
          </button>
        </motion.div>
      </div>
    </section>
  );
}
