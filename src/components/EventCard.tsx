import { useState, type MouseEvent } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  MapPin,
  Ticket,
  Trophy,
  UserPlus,
} from 'lucide-react';
import type {
  EventItem,
  RegistrationConfirmation,
  UsnRuleConfig,
} from '../types/fest';
import { RegistrationForm } from './RegistrationForm';

interface EventCardProps {
  event: EventItem;
  usnRule: UsnRuleConfig;
  confirmation?: RegistrationConfirmation | null;
  isActive: boolean;
  onRegistered: (eventId: string, confirmation: RegistrationConfirmation) => void;
}

const ACCENT_STYLES = [
  'from-cyan-400/15 via-blue-500/5 to-transparent',
  'from-violet-500/15 via-blue-500/5 to-transparent',
  'from-sky-400/15 via-indigo-500/5 to-transparent',
  'from-indigo-400/15 via-cyan-500/5 to-transparent',
  'from-blue-400/15 via-violet-500/5 to-transparent',
];

export function EventCard({
  event,
  usnRule,
  confirmation,
  isActive,
  onRegistered,
}: EventCardProps) {
  const [backMode, setBackMode] = useState<'rules' | 'register' | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const isFlipped = backMode !== null;
  const slotsRemaining = Math.max(0, event.slotLimit - event.registeredCount);
  const isFull = slotsRemaining <= 0;
  const canRegister = event.isOpen && !isFull;
  const paddedNumber = String(event.orderIndex).padStart(2, '0');
  const accentGradient =
    ACCENT_STYLES[(event.orderIndex - 1) % ACCENT_STYLES.length];

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (isFlipped) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-y * 2.5).toFixed(2)),
      ry: Number((x * 2.5).toFixed(2)),
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  const handleFlipToRules = () => {
    setTilt({ rx: 0, ry: 0 });
    setBackMode('rules');
  };

  const handleFlipToRegister = () => {
    setTilt({ rx: 0, ry: 0 });
    setBackMode('register');
  };

  const handleFlipBack = () => {
    setBackMode(null);
  };

  return (
    <article
      id={`event-card-${event.id}`}
      data-event-id={event.id}
      data-active={isActive ? 'true' : 'false'}
      data-testid={`event-card-${event.id}`}
      aria-labelledby={`event-title-${event.id}`}
      className="event-card-anchor scroll-mt-24"
    >
      <div
        className={`event-depth-frame ${
          isFlipped ? '!transform-none !opacity-100' : ''
        }`}
      >
        <div
          className="card-3d-stage"
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        >
          <div
            style={{
              transform: !isFlipped
                ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`
                : undefined,
            }}
            className="transition-transform duration-200 ease-out"
          >
            <div
              className={`card-3d-inner relative grid ${isFlipped ? 'is-flipped' : ''}`}
            >
              {/* FRONT FACE — Single Compact Transparent Card (2x2 Schedule Left + Title & Actions Right) */}
              <div
                aria-hidden={isFlipped}
                className={`card-3d-face cosmic-panel rounded-2xl p-4 sm:p-5 overflow-hidden transition-all duration-300 ${
                  isActive && !isFlipped
                    ? 'prism-rim-active prism-sheen-active border-cyan-400/50'
                    : ''
                } ${
                  isFlipped
                    ? 'absolute inset-0 pointer-events-none opacity-0 invisible'
                    : '[grid-area:1/1] relative pointer-events-auto opacity-100 visible z-10'
                }`}
              >
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b ${accentGradient}`}
                />

                <div className="relative z-10 grid grid-cols-1 gap-4 md:grid-cols-12 md:items-stretch">
                  {/* FIRST: Event Crest, Title, Register & View Rules */}
                  <div className="md:col-span-7 md:border-r md:border-slate-400/20 md:pr-4 flex flex-col justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div
                        aria-hidden="true"
                        className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-400/35 bg-transparent"
                      >
                        <svg
                          viewBox="0 0 64 64"
                          className="h-7 w-7 text-cyan-300/85"
                          fill="none"
                        >
                          <polygon
                            points="32,8 53,20 53,44 32,56 11,44 11,20"
                            stroke="currentColor"
                            strokeOpacity="0.6"
                            strokeWidth="1.75"
                          />
                        </svg>
                        <span className="absolute font-mono text-[11px] font-semibold text-white tabular-nums">
                          {paddedNumber}
                        </span>
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-slate-300">
                          <span className="text-cyan-300">Event {paddedNumber}</span>
                          <span aria-hidden="true">·</span>
                          <span>{event.category}</span>
                        </div>
                        <h3
                          id={`event-title-${event.id}`}
                          className="mt-0.5 font-display text-lg sm:text-xl font-bold tracking-tight text-white text-balance"
                        >
                          {event.title}
                        </h3>
                        {event.description.trim() && (
                          <p className="mt-1 text-xs leading-snug text-slate-200 line-clamp-1">
                            {event.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-slate-400/15">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleFlipToRegister}
                          disabled={!canRegister && !confirmation}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 ${
                            confirmation
                              ? 'border border-emerald-400/60 bg-transparent text-emerald-200 hover:border-emerald-300'
                              : canRegister
                              ? 'bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950 shadow-lg shadow-cyan-500/20 hover:brightness-110 active:scale-[0.98]'
                              : 'border border-slate-500/40 bg-transparent text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          {confirmation ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Registered</span>
                            </>
                          ) : (
                            <>
                              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>
                                {!event.isOpen
                                  ? 'Closed'
                                  : isFull
                                  ? 'Slots Full'
                                  : 'Register'}
                              </span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={handleFlipToRules}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-400/35 bg-transparent px-3.5 py-1.5 text-xs font-medium text-slate-100 hover:border-cyan-400/60 hover:text-cyan-200 transition whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
                        >
                          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>View Rules</span>
                        </button>
                      </div>

                      <span className="text-[11px] font-mono text-slate-300 tabular-nums">
                        {event.registeredCount} registered
                      </span>
                    </div>
                  </div>

                  {/* SECOND: Compact 2x2 Schedule, Venue, Entry, Recognition */}
                  <div className="md:col-span-5 flex flex-col justify-between gap-2.5 border-t border-slate-400/15 pt-3 md:border-t-0 md:pt-0">
                    <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                      <div className="flex items-start gap-1.5 text-slate-200 min-w-0">
                        <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300" aria-hidden="true" />
                        <div className="min-w-0">
                          <dt className="text-[10px] font-mono text-slate-400">Schedule</dt>
                          <dd className="text-[11px] sm:text-xs text-slate-100 leading-tight line-clamp-2">
                            {event.scheduleNote}
                          </dd>
                        </div>
                      </div>
                      <div className="flex items-start gap-1.5 text-slate-200 min-w-0">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300" aria-hidden="true" />
                        <div className="min-w-0">
                          <dt className="text-[10px] font-mono text-slate-400">Venue</dt>
                          <dd className="text-[11px] sm:text-xs text-slate-100 leading-tight line-clamp-2">
                            {event.venueNote}
                          </dd>
                        </div>
                      </div>
                      <div className="flex items-start gap-1.5 text-slate-200 min-w-0">
                        <Ticket className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300" aria-hidden="true" />
                        <div className="min-w-0">
                          <dt className="text-[10px] font-mono text-slate-400">Entry</dt>
                          <dd className="text-[11px] sm:text-xs text-slate-100 leading-tight line-clamp-2">
                            {event.feeNote}
                          </dd>
                        </div>
                      </div>
                      <div className="flex items-start gap-1.5 text-slate-200 min-w-0">
                        <Trophy className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300" aria-hidden="true" />
                        <div className="min-w-0">
                          <dt className="text-[10px] font-mono text-slate-400">Recognition</dt>
                          <dd className="text-[11px] sm:text-xs text-slate-100 leading-tight line-clamp-2">
                            {event.prizeNote}
                          </dd>
                        </div>
                      </div>
                    </dl>

                    <div className="pt-2 border-t border-slate-400/15 flex items-center justify-between text-[11px] font-mono tabular-nums">
                      <span
                        className={
                          !event.isOpen
                            ? 'text-slate-300'
                            : isFull
                            ? 'text-amber-300'
                            : 'text-cyan-300'
                        }
                      >
                        {!event.isOpen
                          ? 'Closed'
                          : isFull
                          ? 'Slots Full'
                          : 'Open'}
                      </span>
                      <span className="text-slate-300">
                        {slotsRemaining} / {event.slotLimit} left
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* BACK FACE (180 DEG — RULES OR REGISTRATION FORM) */}
              <div
                aria-hidden={!isFlipped}
                className={`card-3d-face card-3d-back cosmic-panel rounded-2xl p-5 sm:p-6 overflow-hidden flex flex-col justify-between transition-opacity duration-300 ${
                  isFlipped
                    ? '[grid-area:1/1] relative pointer-events-auto opacity-100 visible z-10 prism-rim-active border-cyan-400/50'
                    : 'absolute inset-0 pointer-events-none opacity-0 invisible'
                }`}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-violet-500/15 via-cyan-500/5 to-transparent"
                />

                {backMode === 'register' ? (
                  <RegistrationForm
                    event={event}
                    usnRule={usnRule}
                    existingConfirmation={confirmation}
                    onSuccess={(conf) => onRegistered(event.id, conf)}
                    onBack={handleFlipBack}
                    onSwitchToRules={() => setBackMode('rules')}
                  />
                ) : (
                  <>
                    <div className="relative z-10">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-400/20 pb-3">
                        <div>
                          <p className="text-xs font-mono text-cyan-300">
                            Event {paddedNumber} · Rules
                          </p>
                          <h4 className="mt-0.5 font-display text-lg sm:text-xl font-bold text-white">
                            {event.title}
                          </h4>
                        </div>

                        <button
                          type="button"
                          onClick={handleFlipBack}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-400/35 bg-transparent px-3.5 py-1.5 text-xs font-semibold text-slate-100 hover:border-cyan-400/60 hover:text-cyan-200 transition whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Back</span>
                        </button>
                      </div>

                      <ol className="mt-3.5 space-y-2">
                        {event.rules.map((rule, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2.5 rounded-xl border border-slate-400/20 bg-transparent px-3.5 py-2 text-xs sm:text-sm leading-relaxed text-slate-100"
                          >
                            <span className="font-mono text-xs font-semibold text-cyan-300 tabular-nums mt-0.5">
                              {String(idx + 1).padStart(2, '0')}.
                            </span>
                            <span>{rule}</span>
                          </li>
                        ))}
                      </ol>
                    </div>

                    <div className="relative z-10 mt-4 pt-3 border-t border-slate-400/20 flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs font-mono text-slate-300">
                        Policy: 1 USN = 1 Event
                      </span>
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={handleFlipBack}
                          className="rounded-xl border border-slate-400/30 bg-transparent px-3.5 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-300 hover:text-white transition cursor-pointer"
                        >
                          Return
                        </button>
                        {canRegister && !confirmation && (
                          <button
                            type="button"
                            onClick={handleFlipToRegister}
                            className="rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:brightness-110 transition cursor-pointer"
                          >
                            Register Now
                          </button>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
