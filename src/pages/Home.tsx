import { useCallback, useEffect, useRef, useState } from 'react';
import { CosmicBackdrop } from '../components/CosmicBackdrop';
import { IntroSplash } from '../components/IntroSplash';
import { Navbar, type SectionId } from '../components/Navbar';
import { ViewportHud } from '../components/ViewportHud';
import {
  WarpTransitionOverlay,
  type WarpPulseState,
} from '../components/WarpTransitionOverlay';
import { ChromaticPortalDivider } from '../components/ChromaticPortalDivider';
import { Hero } from '../components/Hero';
import { About } from '../components/About';
import { Events } from '../components/Events';
import { Contact } from '../components/Contact';
import { Footer } from '../components/Footer';
import { fetchFestData } from '../services/api';
import type {
  EventItem,
  FestSettings,
  RegistrationConfirmation,
} from '../types/fest';

interface HomeProps {
  onNavigateAdmin: () => void;
}

const DEFAULT_SETTINGS: FestSettings = {
  usnPattern: '^[A-Z0-9]{4,20}$',
  usnHint: 'Enter your University Seat Number (4–20 alphanumeric characters).',
  mcaDepartmentName: 'Department of MCA',
  mcaLocationNote: 'Department contact address & desk details can be added by organizers.',
  mcaEmail: '',
  mcaPhoneNote: 'Official department coordinator contact pending announcement.',
  meeseeName: 'Meesee Gang',
  meeseeInstagram: '@meesee_gang_09',
  meeseeEmail: '',
  meeseeNote: 'Student organizing collective for MUSTECH 2026.',
};

const SECTION_WARP_LABELS: Record<SectionId, string> = {
  home: '01 // MUSTECH',
  about: '02 // ABOUT',
  events: '03 // EVENTS',
  contact: '04 // CONTACT',
};

export function Home({ onNavigateAdmin }: HomeProps) {
  const [activeSection, setActiveSection] = useState<SectionId>('home');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [settings, setSettings] = useState<FestSettings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [warpPulse, setWarpPulse] = useState<WarpPulseState | null>(null);
  const warpTimerRef = useRef<number | null>(null);

  const triggerWarp = useCallback((label: string) => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    if (warpTimerRef.current) {
      window.clearTimeout(warpTimerRef.current);
    }
    setWarpPulse({ key: Date.now(), label });
    warpTimerRef.current = window.setTimeout(() => {
      setWarpPulse(null);
      warpTimerRef.current = null;
    }, 580);
  }, []);

  useEffect(() => {
    return () => {
      if (warpTimerRef.current) {
        window.clearTimeout(warpTimerRef.current);
      }
    };
  }, []);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await fetchFestData();
      setEvents(data.events);
      setSettings(data.settings);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to load event catalog.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    const sections: SectionId[] = ['home', 'about', 'events', 'contact'];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id as SectionId);
          }
        }
      },
      { rootMargin: '-35% 0px -50% 0px', threshold: 0.01 }
    );

    for (const id of sections) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, []);

  const handleNavigateSection = (section: SectionId) => {
    setActiveSection(section);
    triggerWarp(SECTION_WARP_LABELS[section]);
    const el = document.getElementById(section);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleEventRegistered = (
    eventId: string,
    _confirmation: RegistrationConfirmation
  ) => {
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === eventId
          ? { ...ev, registeredCount: ev.registeredCount + 1 }
          : ev
      )
    );
  };

  return (
    <div className="relative min-h-screen bg-[#040712] text-slate-100">
      <IntroSplash />
      <CosmicBackdrop />
      <ViewportHud activeSection={activeSection} />
      <WarpTransitionOverlay pulse={warpPulse} />

      <div className="relative z-10 flex min-h-screen flex-col">
        <Navbar
          activeSection={activeSection}
          onNavigateSection={handleNavigateSection}
          onNavigateAdmin={onNavigateAdmin}
        />

        <main className="flex-1">
          <Hero onNavigateSection={handleNavigateSection} />
          <About />
          <ChromaticPortalDivider />
          <Events
            events={events}
            usnRule={{
              pattern: settings.usnPattern,
              hint: settings.usnHint,
            }}
            isLoading={isLoading}
            loadError={loadError}
            onRetryLoad={loadData}
            onEventRegistered={handleEventRegistered}
            onWarpJump={triggerWarp}
          />
          <Contact settings={settings} />
        </main>

        <Footer
          onNavigateSection={handleNavigateSection}
          onNavigateAdmin={onNavigateAdmin}
        />
      </div>
    </div>
  );
}
