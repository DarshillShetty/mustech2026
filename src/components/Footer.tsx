import type { SectionId } from './Navbar';

interface FooterProps {
  onNavigateSection: (section: SectionId) => void;
  onNavigateAdmin: () => void;
}

export function Footer({ onNavigateSection, onNavigateAdmin }: FooterProps) {
  return (
    <footer className="relative z-10 overflow-hidden border-t border-slate-800/80 bg-[#030610]/95 backdrop-blur-md">
      {/* Ambient Aurora Mesh Glow (echoing 00:13 video footer) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 aurora-footer-glow opacity-80"
      />

      {/* Architectural Vertical Column Hairlines */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 mx-auto flex max-w-6xl justify-between px-4 sm:px-6 lg:px-8"
      >
        <div className="h-full w-px bg-slate-200/[0.06]" />
        <div className="hidden md:block h-full w-px bg-slate-200/[0.05]" />
        <div className="hidden md:block h-full w-px bg-slate-200/[0.05]" />
        <div className="h-full w-px bg-slate-200/[0.06]" />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
          <div>
            <div className="flex items-center gap-4">
              {/* Geometric Monogram + Official Logo (00:13 aesthetic) */}
              <div className="relative flex h-12 w-12 items-center justify-center rounded-xl border border-cyan-400/35 bg-[#050918]/70">
                <svg
                  viewBox="0 0 48 48"
                  aria-hidden="true"
                  className="h-7 w-7 text-cyan-300"
                  fill="none"
                >
                  <polygon
                    points="24,6 42,38 6,38"
                    stroke="currentColor"
                    strokeWidth="2.2"
                  />
                  <polygon
                    points="24,18 33,34 15,34"
                    fill="rgba(34,211,238,0.22)"
                  />
                </svg>
              </div>
              <img
                src="/assets/aistudio/logo_290e6002.jpeg"
                alt="MUSTECH 2026 logo"
                referrerPolicy="no-referrer"
                className="h-11 w-11 rounded-full object-cover border border-cyan-400/40"
              />
              <div>
                <p className="font-display text-lg font-bold text-white">
                  MUSTECH 2026
                </p>
                <p className="text-xs tracking-wider text-cyan-300">
                  Style Meets Technology
                </p>
              </div>
            </div>
            <p className="mt-4 text-sm text-slate-300 max-w-md">
              Hosted by the Department of MCA and Meesee Gang (@meesee_gang_09).
            </p>
          </div>

          <div className="flex flex-wrap gap-8 sm:gap-12">
            <div>
              <p className="text-xs font-mono text-slate-400">Navigation</p>
              <ul className="mt-3 space-y-2 text-sm">
                {(['home', 'about', 'events', 'contact'] as SectionId[]).map(
                  (section) => (
                    <li key={section}>
                      <a
                        href={`#${section}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigateSection(section);
                        }}
                        className="capitalize text-slate-300 hover:text-cyan-300 transition-colors"
                      >
                        {section}
                      </a>
                    </li>
                  )
                )}
              </ul>
            </div>

            <div>
              <p className="text-xs font-mono text-slate-400">Organizers</p>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <a
                    href="https://www.instagram.com/meesee_gang_09/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-300 hover:text-cyan-300 transition-colors"
                  >
                    @meesee_gang_09
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onNavigateAdmin}
                    className="text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer"
                  >
                    Meesee2026 Admin
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-slate-800/80 pt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-slate-400">
          <p>© 2026 MUSTECH 2026. Department of MCA &amp; Meesee Gang.</p>
          <p className="font-mono">1 USN = 1 Event Participation Policy</p>
        </div>
      </div>
    </footer>
  );
}
