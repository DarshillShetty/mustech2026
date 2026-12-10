import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Loader2, RefreshCw } from 'lucide-react';
import type {
  EventItem,
  RegistrationConfirmation,
  UsnRuleConfig,
} from '../types/fest';
import { BlockRevealText } from './BlockRevealText';
import { EventCard } from './EventCard';
import {
  FLOWER_TONE_CYCLE,
  FloralSpine,
  SpineFlower,
} from './FloralSpine';

gsap.registerPlugin(ScrollTrigger);

interface EventsProps {
  events: EventItem[];
  usnRule: UsnRuleConfig;
  isLoading: boolean;
  loadError: string | null;
  onRetryLoad: () => void;
  onEventRegistered: (
    eventId: string,
    confirmation: RegistrationConfirmation
  ) => void;
  onWarpJump?: (label: string) => void;
}

export function Events({
  events,
  usnRule,
  isLoading,
  loadError,
  onRetryLoad,
  onEventRegistered,
  onWarpJump,
}: EventsProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const watermarkRef = useRef<HTMLDivElement | null>(null);
  const [activeEventId, setActiveEventId] = useState<string>(
    events[0]?.id ?? 'event-01'
  );
  const [confirmations, setConfirmations] = useState<
    Record<string, RegistrationConfirmation>
  >({});

  useEffect(() => {
    if (events.length > 0 && !events.some((e) => e.id === activeEventId)) {
      setActiveEventId(events[0].id);
    }
  }, [events, activeEventId]);

  useEffect(() => {
    if (!containerRef.current || events.length === 0) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const ctx = gsap.context(() => {
      if (!prefersReducedMotion && watermarkRef.current) {
        gsap.fromTo(
          watermarkRef.current,
          { xPercent: 10 },
          {
            xPercent: -18,
            ease: 'none',
            scrollTrigger: {
              trigger: containerRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.6,
            },
          }
        );
      }

      const rows = gsap.utils.toArray<HTMLElement>('.spiral-row');

      rows.forEach((row) => {
        const eventId = row.dataset.eventId;

        ScrollTrigger.create({
          trigger: row,
          start: 'top 55%',
          end: 'bottom 45%',
          onEnter: () => {
            if (eventId) setActiveEventId(eventId);
          },
          onEnterBack: () => {
            if (eventId) setActiveEventId(eventId);
          },
        });
      });

      if (!prefersReducedMotion) {
        const mm = gsap.matchMedia();

        /* Desktop — cards swing out of the glass spine and spiral back in. */
        mm.add('(min-width: 1024px)', () => {
          rows.forEach((row) => {
            const slot = row.querySelector<HTMLElement>('.spiral-card-slot');
            if (!slot) return;

            const direction = row.dataset.side === 'right' ? 1 : -1;

            gsap.set(slot, {
              transformOrigin: direction === 1 ? 'left center' : 'right center',
            });

            const tl = gsap.timeline({
              scrollTrigger: {
                trigger: row,
                start: 'top 94%',
                end: 'bottom 6%',
                scrub: 0.55,
                invalidateOnRefresh: true,
              },
            });

            tl.fromTo(
              slot,
              {
                y: 150,
                z: -90,
                rotateY: -direction * 74,
                rotateZ: direction * 4,
                scale: 0.72,
                opacity: 0.08,
              },
              {
                y: 0,
                z: 0,
                rotateY: 0,
                rotateZ: 0,
                scale: 1,
                opacity: 1,
                duration: 0.42,
                ease: 'power2.out',
              }
            )
              .to(slot, {
                y: 0,
                z: 0,
                rotateY: 0,
                rotateZ: 0,
                scale: 1,
                opacity: 1,
                duration: 0.22,
                ease: 'none',
              })
              .to(slot, {
                y: -128,
                z: -70,
                rotateY: direction * 48,
                rotateZ: -direction * 3,
                scale: 0.85,
                opacity: 0.1,
                duration: 0.36,
                ease: 'power2.in',
              });
          });
        });

        /* Mobile — a gentle bloom-up instead of the full helix. */
        mm.add('(max-width: 1023px)', () => {
          rows.forEach((row) => {
            const slot = row.querySelector<HTMLElement>('.spiral-card-slot');
            if (!slot) return;

            const tl = gsap.timeline({
              scrollTrigger: {
                trigger: row,
                start: 'top 96%',
                end: 'bottom 4%',
                scrub: 0.5,
                invalidateOnRefresh: true,
              },
            });

            tl.fromTo(
              slot,
              { y: 44, scale: 0.95, rotateX: 8, opacity: 0.28 },
              {
                y: 0,
                scale: 1,
                rotateX: 0,
                opacity: 1,
                duration: 0.4,
                ease: 'power2.out',
              }
            )
              .to(slot, {
                y: 0,
                scale: 1,
                rotateX: 0,
                opacity: 1,
                duration: 0.3,
                ease: 'none',
              })
              .to(slot, {
                y: -26,
                scale: 0.96,
                rotateX: -6,
                opacity: 0.32,
                duration: 0.3,
                ease: 'power2.in',
              });
          });
        });
      }
    }, containerRef);

    const observer = new ResizeObserver(() => {
      ScrollTrigger.refresh();
    });
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      observer.disconnect();
      ctx.revert();
    };
  }, [events]);

  const handleJumpToEvent = (eventId: string) => {
    setActiveEventId(eventId);
    const target = events.find((e) => e.id === eventId);
    if (target) {
      const num = String(target.orderIndex).padStart(2, '0');
      onWarpJump?.(`EVENT ${num}`);
    }
    const el = document.getElementById(`event-card-${eventId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleRegistered = (
    eventId: string,
    confirmation: RegistrationConfirmation
  ) => {
    setConfirmations((prev) => ({ ...prev, [eventId]: confirmation }));
    onEventRegistered(eventId, confirmation);
  };

  return (
    <section
      id="events"
      ref={containerRef}
      className="relative overflow-hidden py-20 sm:py-28 px-4 sm:px-6 lg:px-8"
    >
      {/* Massive Lateral-Scrubbing Kinetic Watermark (00:02 -> 00:06 WORKS backdrop) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-24 z-0 overflow-hidden select-none"
      >
        <div
          ref={watermarkRef}
          className="font-display text-[19vw] sm:text-[14vw] font-extrabold leading-none tracking-[0.08em] kinetic-outline-text whitespace-nowrap opacity-60"
        >
          EVENTS // SHOWCASE // MUSTECH
        </div>
      </div>

      <div className="relative z-10 mx-auto max-w-7xl">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-mono tracking-wider text-cyan-300">
              03 // Events Showcase
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-white text-balance">
              <BlockRevealText
                lines={['Explore MUSTECH 2026 Events']}
                blockColorClass="bg-gradient-to-r from-cyan-300 via-sky-200 to-violet-400"
              />
            </h2>
            <p className="mt-3 text-base text-slate-300">
              Follow the glass bloom-spine: each event blossoms out of the central
              vine, spirals into focus and winds back down. Flip any card for the
              official rules, or tap a flower to jump straight to its track.
            </p>
          </div>

          {/* Quick-Jump Controls */}
          {events.length > 0 && (
            <nav
              aria-label="Quick jump to event"
              className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-400/25 bg-[#040712]/35 p-1.5 backdrop-blur-sm"
            >
              {events.map((ev) => {
                const isCurrent = ev.id === activeEventId;
                const num = String(ev.orderIndex).padStart(2, '0');
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => handleJumpToEvent(ev.id)}
                    aria-label={`Jump to Event ${num}: ${ev.title}`}
                    className={`rounded-lg px-3 py-1.5 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400 tabular-nums ${
                      isCurrent
                        ? 'bg-cyan-400 text-slate-950 font-semibold shadow-[0_0_20px_rgba(34,211,238,0.45)]'
                        : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                    }`}
                  >
                    Event {num}
                  </button>
                );
              })}
            </nav>
          )}
        </div>

        {/* Loading / Error / Vertical Event Cards */}
        {isLoading ? (
          <div className="mt-14 flex flex-col items-center justify-center gap-3 py-20 text-slate-300">
            <Loader2 className="h-7 w-7 animate-spin text-cyan-400" aria-hidden="true" />
            <p className="text-sm">Loading MUSTECH 2026 events...</p>
          </div>
        ) : loadError ? (
          <div className="mt-14 cosmic-panel rounded-2xl p-8 text-center">
            <p className="text-base font-medium text-rose-300">{loadError}</p>
            <button
              type="button"
              onClick={onRetryLoad}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        ) : events.length === 0 ? (
          <div className="mt-14 cosmic-panel rounded-2xl p-8 text-center text-slate-300">
            No events are published yet. Organizers can add or configure events in the Meesee2026 Admin Dashboard.
          </div>
        ) : (
          <div className="events-spiral-stage mt-16 lg:mt-20">
            {/* Continuous glass spine, covered in blossoms, through the middle */}
            <FloralSpine />

            {/* Alternating cards that spiral down around the spine on scroll */}
            <div className="relative z-10 flex flex-col gap-14 sm:gap-16 lg:gap-24">
              {events.map((event, index) => {
                const side = index % 2 === 0 ? 'left' : 'right';
                const tone =
                  FLOWER_TONE_CYCLE[index % FLOWER_TONE_CYCLE.length];
                const isCurrent = event.id === activeEventId;
                const num = String(event.orderIndex).padStart(2, '0');

                return (
                  <div
                    key={event.id}
                    className="spiral-row relative grid grid-cols-1 lg:grid-cols-2 lg:gap-x-24"
                    data-side={side}
                    data-event-id={event.id}
                  >
                    <div
                      className={`spiral-perspective min-w-0 ${
                        side === 'left'
                          ? 'lg:col-start-1 lg:row-start-1'
                          : 'lg:col-start-2 lg:row-start-1'
                      }`}
                    >
                      <div className="spiral-card-slot">
                        <EventCard
                          event={event}
                          usnRule={usnRule}
                          confirmation={confirmations[event.id]}
                          isActive={isCurrent}
                          onRegistered={handleRegistered}
                        />
                      </div>
                    </div>

                    {/* Stem linking the card back to the spine */}
                    <span
                      aria-hidden="true"
                      className="spiral-connector hidden lg:block"
                      data-side={side}
                    />

                    {/* Interactive blossom on the spine */}
                    <div className="pointer-events-none absolute left-1/2 top-1/2 z-20 hidden -translate-x-1/2 -translate-y-1/2 lg:block">
                      <button
                        type="button"
                        onClick={() => handleJumpToEvent(event.id)}
                        aria-label={`Jump to Event ${num}: ${event.title}`}
                        aria-current={isCurrent ? 'step' : undefined}
                        className={`spine-node pointer-events-auto ${
                          isCurrent ? 'is-active' : ''
                        }`}
                      >
                        <SpineFlower
                          size={isCurrent ? 56 : 42}
                          tone={tone}
                          active={isCurrent}
                        />
                        <span className="spine-node-index">{num}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
