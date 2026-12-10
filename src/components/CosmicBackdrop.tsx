import { useEffect, useRef } from 'react';

export function CosmicBackdrop() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const video = videoRef.current;
    if (!video) return;

    const syncPlayback = () => {
      if (mediaQuery.matches) {
        video.pause();
      } else {
        video.play().catch(() => {
          // Autoplay may be deferred on low-power devices; static poster/gradient remains visible
        });
      }
    };

    syncPlayback();
    mediaQuery.addEventListener('change', syncPlayback);
    return () => mediaQuery.removeEventListener('change', syncPlayback);
  }, []);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReducedMotion) return;

    let rafId = 0;
    const updateGrid = () => {
      rafId = 0;
      if (gridRef.current) {
        const yOffset = (window.scrollY * 0.22) % 64;
        gridRef.current.style.backgroundPosition = `0px ${yOffset}px`;
      }
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateGrid);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none"
      aria-hidden="true"
    >
      <video
        ref={videoRef}
        className="h-full w-full object-cover opacity-70"
        src="/assets/aistudio/bg_e138f949.mp4"
        autoPlay
        loop
        muted
        playsInline
        preload="metadata"
      />
      {/* Balanced contrast scrim so transparent cards keep text crisp and readable */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#040712]/62 via-[#060b1d]/54 to-[#040712]/78" />

      {/* 3D Perspective Cyber-Grid Floor echoing the studio showcase depth */}
      <div className="cyber-grid-perspective absolute inset-x-0 bottom-0 h-[58vh] overflow-hidden opacity-65">
        <div
          ref={gridRef}
          className="cyber-grid-plane absolute inset-x-[-25%] bottom-[-22%] h-[120%]"
        />
      </div>

      {/* Subtle cosmic light beams */}
      <div className="absolute -top-40 left-1/4 h-[520px] w-[520px] rounded-full bg-sky-500/14 blur-[140px]" />
      <div className="absolute top-1/3 right-1/5 h-[440px] w-[440px] rounded-full bg-violet-600/14 blur-[140px]" />
      <div className="absolute bottom-0 left-1/3 h-[360px] w-[560px] rounded-full bg-cyan-500/12 blur-[140px]" />
    </div>
  );
}
