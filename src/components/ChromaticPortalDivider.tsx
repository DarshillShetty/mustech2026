import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function ChromaticPortalDivider() {
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const redLayerRef = useRef<HTMLSpanElement | null>(null);
  const cyanLayerRef = useRef<HTMLSpanElement | null>(null);
  const coreLayerRef = useRef<HTMLSpanElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const beamRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = sectionRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: container,
          start: 'top 92%',
          end: 'bottom 10%',
          scrub: 0.45,
        },
      });

      if (coreLayerRef.current) {
        tl.fromTo(
          coreLayerRef.current,
          { scaleX: 0.92, scaleY: 0.96, letterSpacing: '0.08em', opacity: 0.35 },
          { scaleX: 1.24, scaleY: 0.88, letterSpacing: '0.26em', opacity: 0.95, duration: 0.5, ease: 'power2.inOut' },
          0
        ).to(
          coreLayerRef.current,
          { scaleX: 1, scaleY: 1, letterSpacing: '0.12em', opacity: 0.28, duration: 0.5, ease: 'power2.out' },
          0.5
        );
      }

      if (redLayerRef.current) {
        tl.fromTo(
          redLayerRef.current,
          { x: 0, skewX: 0, opacity: 0 },
          { x: -24, skewX: -10, opacity: 0.85, scaleX: 1.28, duration: 0.5, ease: 'power2.inOut' },
          0
        ).to(
          redLayerRef.current,
          { x: 0, skewX: 0, opacity: 0, scaleX: 1, duration: 0.5, ease: 'power2.out' },
          0.5
        );
      }

      if (cyanLayerRef.current) {
        tl.fromTo(
          cyanLayerRef.current,
          { x: 0, skewX: 0, opacity: 0 },
          { x: 24, skewX: 10, opacity: 0.88, scaleX: 1.28, duration: 0.5, ease: 'power2.inOut' },
          0
        ).to(
          cyanLayerRef.current,
          { x: 0, skewX: 0, opacity: 0, scaleX: 1, duration: 0.5, ease: 'power2.out' },
          0.5
        );
      }

      if (ringRef.current) {
        tl.fromTo(
          ringRef.current,
          { scale: 0.4, opacity: 0 },
          { scale: 1.45, opacity: 0.78, duration: 0.5, ease: 'power2.inOut' },
          0
        ).to(
          ringRef.current,
          { scale: 2.3, opacity: 0, duration: 0.5, ease: 'power2.out' },
          0.5
        );
      }

      if (beamRef.current) {
        tl.fromTo(
          beamRef.current,
          { scaleX: 0.15, opacity: 0.15 },
          { scaleX: 1, opacity: 0.9, duration: 0.5, ease: 'power2.inOut' },
          0
        ).to(
          beamRef.current,
          { scaleX: 0.25, opacity: 0.15, duration: 0.5, ease: 'power2.out' },
          0.5
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={sectionRef}
      aria-hidden="true"
      className="relative flex h-40 sm:h-52 items-center justify-center overflow-hidden border-t border-slate-800/50 select-none"
    >
      {/* Expanding radial barrel warp halo */}
      <div
        ref={ringRef}
        className="pointer-events-none absolute h-40 w-40 sm:h-56 sm:w-56 rounded-full border border-cyan-300/45 shadow-[0_0_70px_rgba(34,211,238,0.28),inset_0_0_40px_rgba(99,102,241,0.24)]"
      />

      {/* Luminous horizontal transition beam */}
      <div
        ref={beamRef}
        className="pointer-events-none absolute inset-x-0 h-px bg-gradient-to-r from-transparent via-cyan-300/75 to-transparent shadow-[0_0_24px_rgba(34,211,238,0.65)]"
      />

      {/* Kinetic RGB Chromatic Aberration Display Bridge */}
      <div className="relative flex items-center justify-center px-4">
        <span
          ref={redLayerRef}
          className="pointer-events-none absolute font-display text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-[0.12em] text-rose-500/80 mix-blend-screen whitespace-nowrap opacity-0"
        >
          EVENTS // 2026
        </span>
        <span
          ref={cyanLayerRef}
          className="pointer-events-none absolute font-display text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-[0.12em] text-cyan-300/85 mix-blend-screen whitespace-nowrap opacity-0"
        >
          EVENTS // 2026
        </span>
        <span
          ref={coreLayerRef}
          className="font-display text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-[0.12em] text-slate-100/75 whitespace-nowrap"
        >
          EVENTS // 2026
        </span>
      </div>
    </div>
  );
}
