import type { EventItem } from '../types/fest';

interface ProgressRailProps {
  events: EventItem[];
  activeEventId: string;
  onJumpToEvent: (eventId: string) => void;
}

export function ProgressRail({
  events,
  activeEventId,
  onJumpToEvent,
}: ProgressRailProps) {
  if (events.length === 0) return null;

  const activeIndex = Math.max(
    0,
    events.findIndex((ev) => ev.id === activeEventId)
  );
  const progressPercent =
    events.length > 1 ? (activeIndex / (events.length - 1)) * 100 : 100;

  return (
    <aside
      aria-label="Event Vertical Progress"
      className="hidden lg:block lg:w-56 shrink-0"
    >
      <div className="sticky top-24 cosmic-panel rounded-2xl p-5">
        <div className="flex items-center justify-between border-b border-slate-400/20 pb-3">
          <span className="text-xs font-mono text-cyan-300">Event Track</span>
          <span className="text-xs font-mono text-slate-300 tabular-nums">
            {String(activeIndex + 1).padStart(2, '0')} /{' '}
            {String(events.length).padStart(2, '0')}
          </span>
        </div>

        <div className="relative mt-4 pl-5">
          {/* Vertical rail track */}
          <div
            aria-hidden="true"
            className="absolute left-1.5 top-2 bottom-2 w-0.5 rounded-full bg-slate-500/30"
          />
          <div
            aria-hidden="true"
            style={{ height: `${progressPercent}%` }}
            className="absolute left-1.5 top-2 w-0.5 rounded-full bg-gradient-to-b from-cyan-400 to-violet-400 transition-all duration-300"
          />

          <ul className="space-y-3">
            {events.map((ev) => {
              const isCurrent = ev.id === activeEventId;
              const num = String(ev.orderIndex).padStart(2, '0');
              return (
                <li key={ev.id} className="relative">
                  <span
                    aria-hidden="true"
                    className={`absolute -left-[19px] top-2.5 h-2.5 w-2.5 rounded-full border transition-colors ${
                      isCurrent
                        ? 'border-cyan-300 bg-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.8)]'
                        : 'border-slate-500 bg-transparent'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => onJumpToEvent(ev.id)}
                    aria-current={isCurrent ? 'step' : undefined}
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                      isCurrent
                        ? 'border-cyan-400/50 bg-transparent text-white'
                        : 'border-transparent text-slate-300 hover:border-slate-400/25 hover:text-white'
                    }`}
                  >
                    <span className="block font-mono text-[11px] text-cyan-300 tabular-nums">
                      Event {num}
                    </span>
                    <span className="block truncate text-xs font-medium">
                      {ev.title}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </aside>
  );
}
