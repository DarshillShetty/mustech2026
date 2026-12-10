import { useState } from 'react';
import { motion } from 'motion/react';
import { Building2, Check, Copy, ExternalLink, Mail, Sparkles } from 'lucide-react';
import type { FestSettings } from '../types/fest';
import { BlockRevealText } from './BlockRevealText';

interface ContactProps {
  settings: FestSettings;
}

export function Contact({ settings }: ContactProps) {
  const [copiedHandle, setCopiedHandle] = useState(false);

  const handleCopyInstagram = async () => {
    try {
      await navigator.clipboard.writeText(settings.meeseeInstagram);
      setCopiedHandle(true);
      setTimeout(() => setCopiedHandle(false), 2000);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  return (
    <section
      id="contact"
      className="relative overflow-hidden py-20 sm:py-28 px-4 sm:px-6 lg:px-8 border-t border-slate-800/60"
    >
      {/* Luminous Starburst Flare Backdrop (echoing 00:12 video callout) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/4 -translate-x-1/2 -translate-y-1/2 h-[420px] w-[420px] sm:h-[580px] sm:w-[580px] starburst-flare opacity-65 blur-2xl"
      />

      <div className="relative z-10 mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <p className="text-xs font-mono tracking-wider text-cyan-300">
            04 // Contact Hub
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-white text-balance">
            <BlockRevealText
              lines={['Connect with the Organizers']}
              blockColorClass="bg-gradient-to-r from-cyan-300 via-sky-200 to-violet-400"
            />
          </h2>
          <p className="mt-3 text-base text-slate-300">
            Reach out to the Department of MCA or Meesee Gang for official fest queries and event updates.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Department of MCA */}
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="cosmic-panel cosmic-panel-hover rounded-2xl p-6 sm:p-8 flex flex-col justify-between"
          >
            <div>
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-transparent text-blue-300 border border-blue-400/35">
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="mt-5 text-xs font-mono text-slate-300">
                Academic Host
              </p>
              <h3 className="mt-1 font-display text-2xl font-bold text-white">
                {settings.mcaDepartmentName}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-200">
                {settings.mcaLocationNote}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                {settings.mcaPhoneNote}
              </p>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-400/20">
              {settings.mcaEmail ? (
                <a
                  href={`mailto:${settings.mcaEmail}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-400/30 bg-transparent px-4 py-2.5 text-sm font-medium text-cyan-200 hover:border-cyan-400/60 hover:text-white transition-colors"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  <span>{settings.mcaEmail}</span>
                </a>
              ) : (
                <p className="text-xs font-mono text-slate-300">
                  Official department email can be added via the Meesee2026 Admin Dashboard.
                </p>
              )}
            </div>
          </motion.div>

          {/* Meesee Gang */}
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="cosmic-panel cosmic-panel-hover rounded-2xl p-6 sm:p-8 flex flex-col justify-between"
          >
            <div>
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-transparent text-violet-300 border border-violet-400/35">
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="mt-5 text-xs font-mono text-slate-300">
                Student Organizing Collective
              </p>
              <h3 className="mt-1 font-display text-2xl font-bold text-white">
                {settings.meeseeName}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-200">
                {settings.meeseeNote}
              </p>
              <p className="mt-3 font-mono text-sm text-cyan-300">
                Instagram: {settings.meeseeInstagram}
              </p>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-400/20 flex flex-wrap items-center gap-3">
              <a
                href={`https://www.instagram.com/${settings.meeseeInstagram.replace(/^@/, '')}/`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:brightness-110 transition whitespace-nowrap shrink-0"
              >
                <span>Open Instagram</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={handleCopyInstagram}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-400/30 bg-transparent px-4 py-2.5 text-xs font-medium text-slate-100 hover:border-cyan-400/60 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedHandle ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    <span>Copied {settings.meeseeInstagram}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy Handle</span>
                  </>
                )}
              </button>

              {settings.meeseeEmail && (
                <a
                  href={`mailto:${settings.meeseeEmail}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-400/30 bg-transparent px-4 py-2.5 text-xs font-medium text-cyan-200 hover:border-cyan-400/60 transition-colors"
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{settings.meeseeEmail}</span>
                </a>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
