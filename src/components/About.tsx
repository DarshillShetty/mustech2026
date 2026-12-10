import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'motion/react';
import { Code2, Cpu, Layers, Sparkles, Users } from 'lucide-react';
import { BlockRevealText } from './BlockRevealText';

gsap.registerPlugin(ScrollTrigger);

export function About() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const curtainRef = useRef<HTMLDivElement | null>(null);
  const wireframeRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      if (curtainRef.current) {
        gsap.fromTo(
          curtainRef.current,
          { scaleX: 0, opacity: 0.9, transformOrigin: 'left center' },
          {
            scaleX: 1,
            opacity: 0.35,
            duration: 1.05,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 84%',
              once: true,
            },
          }
        );
      }

      if (wireframeRef.current) {
        gsap.fromTo(
          wireframeRef.current,
          { rotate: -14, scale: 0.88, opacity: 0.14 },
          {
            rotate: 18,
            scale: 1.12,
            opacity: 0.32,
            ease: 'none',
            scrollTrigger: {
              trigger: el,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.5,
            },
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="about"
      ref={sectionRef}
      className="relative overflow-hidden py-20 sm:py-28 px-4 sm:px-6 lg:px-8 border-t border-slate-800/60"
    >
      {/* Luminous Horizontal Curtain Beam Sweep on Entry (00:07 reference wipe) */}
      <div
        ref={curtainRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-cyan-300 via-white to-violet-400 shadow-[0_0_28px_rgba(34,211,238,0.85)]"
      />

      {/* Subtle Rotating Geometric Wireframe Prism (00:08 reference backdrop) */}
      <svg
        ref={wireframeRef}
        aria-hidden="true"
        viewBox="0 0 360 360"
        className="pointer-events-none absolute right-[-4%] top-8 h-72 w-72 sm:h-96 sm:w-96 opacity-20"
      >
        <polygon
          points="180,28 326,286 34,286"
          fill="none"
          stroke="rgba(125,211,252,0.45)"
          strokeWidth="1"
        />
        <polygon
          points="180,74 282,256 78,256"
          fill="none"
          stroke="rgba(167,139,250,0.35)"
          strokeWidth="0.9"
          strokeDasharray="4 4"
        />
        <line
          x1="180"
          y1="28"
          x2="180"
          y2="286"
          stroke="rgba(148,163,184,0.22)"
          strokeWidth="0.8"
        />
      </svg>

      <div className="relative z-10 mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <p className="text-xs font-mono tracking-wider text-cyan-300">
            02 // About the Fest
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-white text-balance">
            <BlockRevealText
              lines={['Where Creative Expression', 'Meets Applied Technology']}
              blockColorClass="bg-gradient-to-r from-cyan-300 via-sky-200 to-indigo-400"
            />
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-300">
            MUSTECH 2026 brings students together for a focused showcase of technical skill, creative design, and collaborative problem solving.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Primary overview block */}
          <motion.div
            initial={{ opacity: 0, y: 26, scale: 0.96 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
            className="cosmic-panel cosmic-panel-hover rounded-2xl p-6 sm:p-8 lg:col-span-7 flex flex-col justify-between"
          >
            <div>
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-transparent text-cyan-300 border border-cyan-400/35">
                <Cpu className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-5 font-display text-xl sm:text-2xl font-bold text-white">
                01. About MUSTECH 2026
              </h3>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-200">
                Built around the theme Style Meets Technology, MUSTECH 2026 creates a shared stage for student builders, designers, and problem solvers. Every event challenges participants to pair clean engineering with expressive presentation.
              </p>
            </div>
            <div className="mt-6 pt-5 border-t border-slate-400/20 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-mono text-slate-300">
              <span>5 Curated Event Slots</span>
              <span aria-hidden="true">·</span>
              <span>Fair Participation Rule: 1 USN = 1 Event</span>
            </div>
          </motion.div>

          {/* Department of MCA */}
          <motion.div
            initial={{ opacity: 0, y: 26, scale: 0.96 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.52, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="cosmic-panel cosmic-panel-hover rounded-2xl p-6 sm:p-8 lg:col-span-5"
          >
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-transparent text-blue-300 border border-blue-400/35">
              <Code2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-5 font-display text-xl font-bold text-white">
              02. Department of MCA
            </h3>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-200">
              Hosted by the Department of MCA, Under the banner of Ankuram Association
            </p>
          </motion.div>

          {/* Meesee Gang */}
          <motion.div
            initial={{ opacity: 0, y: 26, scale: 0.96 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.52, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className="cosmic-panel cosmic-panel-hover rounded-2xl p-6 sm:p-8 lg:col-span-5"
          >
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-transparent text-violet-300 border border-violet-400/35">
              <Users className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-5 font-display text-xl font-bold text-white">
              03. Meesee Gang
            </h3>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-200">
              Co-organized with Meesee Gang (@meesee_gang_09), bringing visual direction, event curation, and student energy to every stage of the fest.
            </p>
          </motion.div>

          {/* Innovation & Participation */}
          <motion.div
            initial={{ opacity: 0, y: 26, scale: 0.96 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.52, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="cosmic-panel cosmic-panel-hover rounded-2xl p-6 sm:p-8 lg:col-span-7"
          >
            <div className="flex items-center gap-3">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-transparent text-cyan-300 border border-cyan-400/35">
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-transparent text-slate-200 border border-slate-400/30">
                <Layers className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>
            <h3 className="mt-5 font-display text-xl sm:text-2xl font-bold text-white">
              04. Creativity, Innovation &amp; Student Participation
            </h3>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-200">
              To ensure broad student participation and focused competition across all tracks, each student USN can register for one event. Explore the vertical event showcase below to read official guidelines and reserve your slot.
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
