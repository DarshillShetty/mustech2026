import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Activity,
  ArrowLeft,
  CalendarCog,
  Download,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { CosmicBackdrop } from '../components/CosmicBackdrop';
import {
  ApiError,
  bootstrapAdminPasscode,
  createAdminEvent,
  deleteAdminEvent,
  deleteAdminRegistration,
  downloadRegistrationsCsv,
  fetchAdminEmailConfig,
  fetchAdminOverview,
  fetchAdminStatus,
  loginAdmin,
  sendAdminEventWishes,
  sendTestAdminEmail,
  updateAdminEmailConfig,
  updateAdminEvent,
  updateAdminSettings,
} from '../services/api';
import type {
  EmailConfigView,
  EventItem,
  FestSettings,
  RegistrationRecord,
} from '../types/fest';

interface AdminProps {
  onBackHome: () => void;
}

type AdminTab = 'overview' | 'registrations' | 'events' | 'settings';

export function Admin({ onBackHome }: AdminProps) {
  const [statusLoading, setStatusLoading] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [adminIdLabel, setAdminIdLabel] = useState('Meesee2026');
  const [token, setToken] = useState<string | null>(null);

  // Auth form state
  const [adminIdInput, setAdminIdInput] = useState('Meesee2026');
  const [passcodeInput, setPasscodeInput] = useState('');
  const [confirmPasscodeInput, setConfirmPasscodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Dashboard data state
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [dataLoading, setDataLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState<string | null>(null);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [registrations, setRegistrations] = useState<RegistrationRecord[]>([]);
  const [settings, setSettings] = useState<FestSettings | null>(null);

  // Registration search & filters
  const [searchQuery, setSearchQuery] = useState('');
  const [eventFilter, setEventFilter] = useState('all');
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);

  // Live monitoring controls
  const [liveMonitor, setLiveMonitor] = useState(true);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Event editor state
  const [selectedEventId, setSelectedEventId] = useState<string>('event-01');
  const [isCreatingEvent, setIsCreatingEvent] = useState(false);
  const [confirmDeleteEventId, setConfirmDeleteEventId] = useState<string | null>(null);
  const [eventDeleting, setEventDeleting] = useState(false);
  const [eventForm, setEventForm] = useState<{
    title: string;
    category: string;
    description: string;
    rules: string[];
    slotLimit: number;
    isOpen: boolean;
    scheduleNote: string;
    venueNote: string;
    feeNote: string;
    prizeNote: string;
  } | null>(null);
  const eventFormInitializedRef = useRef(false);
  const selectedEventIdRef = useRef(selectedEventId);
  selectedEventIdRef.current = selectedEventId;
  const isCreatingEventRef = useRef(isCreatingEvent);
  isCreatingEventRef.current = isCreatingEvent;

  const [eventSaving, setEventSaving] = useState(false);
  const [eventNotice, setEventNotice] = useState<string | null>(null);

  // Settings editor state
  const [settingsForm, setSettingsForm] = useState<FestSettings | null>(null);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsNotice, setSettingsNotice] = useState<string | null>(null);

  // Email / SMTP configuration & event wish blast state
  const [emailConfig, setEmailConfig] = useState<EmailConfigView | null>(null);
  const [smtpForm, setSmtpForm] = useState({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    user: '',
    pass: '',
    fromName: 'MUSTECH 2026',
    fromEmail: '',
  });
  const [smtpSaving, setSmtpSaving] = useState(false);
  const [smtpNotice, setSmtpNotice] = useState<string | null>(null);
  const [testEmailTo, setTestEmailTo] = useState('');
  const [testEmailSending, setTestEmailSending] = useState(false);
  const [wishSending, setWishSending] = useState(false);
  const [wishNotice, setWishNotice] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    fetchAdminStatus()
      .then((res) => {
        if (!mounted) return;
        setConfigured(res.configured);
        setAdminIdLabel(res.adminId);
        setAdminIdInput(res.adminId);
      })
      .catch(() => {
        if (!mounted) return;
        setAuthError('Unable to reach server admin status.');
      })
      .finally(() => {
        if (mounted) setStatusLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const populateEventForm = useCallback((ev: EventItem) => {
    setEventForm({
      title: ev.title,
      category: ev.category,
      description: ev.description,
      rules: ev.rules.length > 0 ? [...ev.rules] : [''],
      slotLimit: ev.slotLimit,
      isOpen: ev.isOpen,
      scheduleNote: ev.scheduleNote,
      venueNote: ev.venueNote,
      feeNote: ev.feeNote,
      prizeNote: ev.prizeNote,
    });
  }, []);

  const loadOverview = useCallback(
    async (authToken: string, options?: { syncEventForm?: boolean }) => {
      setDataLoading(true);
      setDashboardError(null);
      try {
        const data = await fetchAdminOverview(authToken);
        setEvents(data.events);
        setRegistrations(data.registrations);
        setSettings(data.settings);
        setSettingsForm((prev) => prev ?? data.settings);

        if (
          !isCreatingEventRef.current &&
          data.events.length > 0 &&
          (!eventFormInitializedRef.current || options?.syncEventForm)
        ) {
          const target =
            data.events.find((e) => e.id === selectedEventIdRef.current) ??
            data.events[0];
          setSelectedEventId(target.id);
          populateEventForm(target);
          eventFormInitializedRef.current = true;
        } else if (data.events.length === 0 && !isCreatingEventRef.current) {
          setEventForm(null);
        }
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          setToken(null);
          setAuthError('Session expired. Please sign in again.');
        } else {
          setDashboardError(
            err instanceof Error ? err.message : 'Unable to load dashboard data.'
          );
        }
      } finally {
        setDataLoading(false);
        setIsRefreshing(false);
        setLastSyncedAt(new Date().toLocaleTimeString());
      }
    },
    [populateEventForm]
  );

  useEffect(() => {
    if (token) {
      eventFormInitializedRef.current = false;
      void loadOverview(token, { syncEventForm: true });
      fetchAdminEmailConfig(token)
        .then((cfg) => {
          setEmailConfig(cfg);
          setSmtpForm((prev) => ({
            ...prev,
            host: cfg.host || 'smtp.gmail.com',
            port: cfg.port || 465,
            secure: cfg.secure,
            user: cfg.user || '',
            pass: '',
            fromName: cfg.fromName || 'MUSTECH 2026',
            fromEmail: cfg.fromEmail || cfg.user || '',
          }));
        })
        .catch(() => {
          // Ignore optional email config load errors until user opens Settings
        });
    }
  }, [token, loadOverview]);

  useEffect(() => {
    if (!token || !liveMonitor) return;
    const intervalId = window.setInterval(() => {
      void loadOverview(token);
    }, 10000);
    return () => window.clearInterval(intervalId);
  }, [token, liveMonitor, loadOverview]);

  const handleSelectEventToEdit = (evId: string) => {
    setIsCreatingEvent(false);
    setConfirmDeleteEventId(null);
    setSelectedEventId(evId);
    setEventNotice(null);
    setDashboardError(null);
    const ev = events.find((item) => item.id === evId);
    if (ev) {
      populateEventForm(ev);
      eventFormInitializedRef.current = true;
    }
  };

  const handleStartNewEvent = () => {
    const nextNum = String(events.length + 1).padStart(2, '0');
    setIsCreatingEvent(true);
    setConfirmDeleteEventId(null);
    setEventNotice(null);
    setDashboardError(null);
    setEventForm({
      title: `Event ${nextNum} — `,
      category: 'To be announced',
      description: '',
      rules: [
        'Each participant USN is limited to one event (1 USN = 1 Event).',
      ],
      slotLimit: 50,
      isOpen: true,
      scheduleNote: 'Date & timing to be announced',
      venueNote: 'Venue to be announced',
      feeNote: 'Fee details to be announced',
      prizeNote: 'Prizes to be announced',
    });
  };

  const handleBootstrap = async (e: FormEvent) => {
    e.preventDefault();
    if (authSubmitting) return;
    setAuthError(null);

    if (passcodeInput.trim().length < 6) {
      setAuthError('Choose a passcode with at least 6 characters.');
      return;
    }
    if (passcodeInput !== confirmPasscodeInput) {
      setAuthError('Passcodes do not match.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = await bootstrapAdminPasscode(adminIdInput.trim(), passcodeInput);
      setConfigured(true);
      setToken(res.token);
      setPasscodeInput('');
      setConfirmPasscodeInput('');
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to save admin passcode.'
      );
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (authSubmitting) return;
    setAuthError(null);

    if (!adminIdInput.trim() || !passcodeInput) {
      setAuthError('Enter your admin ID and passcode.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = await loginAdmin(adminIdInput.trim(), passcodeInput);
      setToken(res.token);
      setPasscodeInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleDeleteRegistration = async (id: number) => {
    if (!token || deletingId !== null) return;
    setDeletingId(id);
    try {
      await deleteAdminRegistration(token, id);
      setConfirmDeleteId(null);
      await loadOverview(token);
    } catch (err) {
      setDashboardError(
        err instanceof Error ? err.message : 'Failed to remove registration.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleExportCsv = async () => {
    if (!token || exporting) return;
    setExporting(true);
    try {
      await downloadRegistrationsCsv(token, {
        search: searchQuery,
        eventId: eventFilter,
      });
    } catch (err) {
      setDashboardError(
        err instanceof Error ? err.message : 'Failed to export CSV.'
      );
    } finally {
      setExporting(false);
    }
  };

  const handleSaveEvent = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !eventForm || eventSaving) return;
    setEventNotice(null);
    setDashboardError(null);

    const rules = eventForm.rules
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    if (rules.length === 0) {
      setDashboardError('Add at least one non-empty event rule.');
      return;
    }

    const payload = {
      title: eventForm.title.trim(),
      category: eventForm.category.trim(),
      description: eventForm.description.trim(),
      rules,
      slotLimit: Number(eventForm.slotLimit),
      isOpen: eventForm.isOpen,
      scheduleNote: eventForm.scheduleNote.trim(),
      venueNote: eventForm.venueNote.trim(),
      feeNote: eventForm.feeNote.trim(),
      prizeNote: eventForm.prizeNote.trim(),
    };

    setEventSaving(true);
    try {
      if (isCreatingEvent) {
        const res = await createAdminEvent(token, payload);
        setIsCreatingEvent(false);
        setSelectedEventId(res.event.id);
        selectedEventIdRef.current = res.event.id;
        isCreatingEventRef.current = false;
        await loadOverview(token, { syncEventForm: true });
        setEventNotice(`Created "${res.event.title}" and published it to MUSTECH 2026.`);
      } else {
        await updateAdminEvent(token, selectedEventId, payload);
        await loadOverview(token, { syncEventForm: true });
        setEventNotice('Event and rules updated and synced to the public fest site.');
      }
    } catch (err) {
      setDashboardError(
        err instanceof Error ? err.message : 'Unable to save event changes.'
      );
    } finally {
      setEventSaving(false);
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    if (!token || eventDeleting) return;
    setEventDeleting(true);
    setEventNotice(null);
    setDashboardError(null);
    try {
      await deleteAdminEvent(token, eventId);
      setConfirmDeleteEventId(null);
      const remaining = events.filter((ev) => ev.id !== eventId);
      if (remaining.length > 0) {
        setSelectedEventId(remaining[0].id);
        selectedEventIdRef.current = remaining[0].id;
      } else {
        setSelectedEventId('');
        selectedEventIdRef.current = '';
        setEventForm(null);
      }
      await loadOverview(token, { syncEventForm: true });
      setEventNotice('Event deleted from the fest catalog.');
    } catch (err) {
      setDashboardError(
        err instanceof Error ? err.message : 'Unable to delete event.'
      );
    } finally {
      setEventDeleting(false);
    }
  };

  const handleAlterRule = (index: number, value: string) => {
    setEventForm((prev) => {
      if (!prev) return prev;
      const nextRules = [...prev.rules];
      nextRules[index] = value;
      return { ...prev, rules: nextRules };
    });
  };

  const handleAddRuleRow = () => {
    setEventForm((prev) =>
      prev ? { ...prev, rules: [...prev.rules, ''] } : prev
    );
  };

  const handleDeleteRuleRow = (index: number) => {
    setEventForm((prev) => {
      if (!prev) return prev;
      const nextRules = prev.rules.filter((_, idx) => idx !== index);
      return { ...prev, rules: nextRules };
    });
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !settingsForm || settingsSaving) return;
    setSettingsNotice(null);
    setDashboardError(null);
    setSettingsSaving(true);
    try {
      const res = await updateAdminSettings(token, settingsForm);
      setSettings(res.settings);
      setSettingsForm(res.settings);
      setSettingsNotice('Registration & contact settings updated.');
    } catch (err) {
      setDashboardError(
        err instanceof Error ? err.message : 'Unable to update settings.'
      );
    } finally {
      setSettingsSaving(false);
    }
  };

  const handleSaveSmtpConfig = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || smtpSaving) return;
    setSmtpNotice(null);
    setDashboardError(null);
    setSmtpSaving(true);
    try {
      const updated = await updateAdminEmailConfig(token, {
        host: smtpForm.host.trim(),
        port: Number(smtpForm.port) || 465,
        secure: smtpForm.secure,
        user: smtpForm.user.trim(),
        pass: smtpForm.pass || undefined,
        fromName: smtpForm.fromName.trim() || 'MUSTECH 2026',
        fromEmail: smtpForm.fromEmail.trim() || smtpForm.user.trim(),
      });
      setEmailConfig(updated);
      setSmtpForm((prev) => ({ ...prev, pass: '' }));
      setSmtpNotice(
        updated.configured
          ? 'SMTP settings saved. Participant good-luck emails are enabled.'
          : 'SMTP settings saved. Enter an SMTP password/app password to activate delivery.'
      );
    } catch (err) {
      setDashboardError(
        err instanceof Error ? err.message : 'Unable to save SMTP settings.'
      );
    } finally {
      setSmtpSaving(false);
    }
  };

  const handleSendTestEmail = async () => {
    if (!token || testEmailSending) return;
    setSmtpNotice(null);
    setDashboardError(null);
    setTestEmailSending(true);
    try {
      const res = await sendTestAdminEmail(token, testEmailTo.trim());
      setSmtpNotice(res.message);
    } catch (err) {
      setDashboardError(
        err instanceof Error ? err.message : 'Test email delivery failed.'
      );
    } finally {
      setTestEmailSending(false);
    }
  };

  const handleSendEventWishes = async () => {
    if (!token || eventFilter === 'all' || wishSending) return;
    setWishNotice(null);
    setDashboardError(null);
    setWishSending(true);
    try {
      const res = await sendAdminEventWishes(token, eventFilter);
      setWishNotice(res.message);
    } catch (err) {
      setDashboardError(
        err instanceof Error
          ? err.message
          : 'Failed to send good-luck wishes to event participants.'
      );
    } finally {
      setWishSending(false);
    }
  };

  const filteredRegistrations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return registrations.filter((rec) => {
      if (eventFilter !== 'all' && rec.eventId !== eventFilter) return false;
      if (!q) return true;
      return (
        rec.fullName.toLowerCase().includes(q) ||
        rec.usn.toLowerCase().includes(q) ||
        rec.email.toLowerCase().includes(q) ||
        rec.eventTitle.toLowerCase().includes(q)
      );
    });
  }, [registrations, searchQuery, eventFilter]);

  const totalSlots = events.reduce((acc, ev) => acc + ev.slotLimit, 0);
  const openEvents = events.filter((ev) => ev.isOpen).length;

  // Unauthenticated view (First-run setup or Sign In)
  if (!token) {
    return (
      <div className="relative min-h-screen bg-[#040712] text-slate-100 flex flex-col justify-center px-4 py-12">
        <CosmicBackdrop />

        <div className="relative z-10 mx-auto w-full max-w-md">
          <button
            type="button"
            onClick={onBackHome}
            className="mb-6 inline-flex items-center gap-2 text-sm text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to MUSTECH 2026</span>
          </button>

          <div className="cosmic-panel rounded-2xl p-6 sm:p-8">
            <div className="flex items-center gap-3 border-b border-slate-800/80 pb-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300 border border-cyan-400/25">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-mono text-cyan-300">{adminIdLabel}</p>
                <h1 className="font-display text-xl font-bold text-white">
                  {configured
                    ? 'Organizer Admin Sign In'
                    : 'Set Up Meesee2026 Admin'}
                </h1>
              </div>
            </div>

            {statusLoading ? (
              <div className="py-10 flex items-center justify-center gap-2 text-sm text-slate-300">
                <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
                <span>Checking admin configuration...</span>
              </div>
            ) : !configured ? (
              <form onSubmit={handleBootstrap} className="mt-5 space-y-4">
                <p className="text-sm text-slate-300">
                  No admin passcode is configured yet. Create the organizer passcode for{' '}
                  <strong className="text-white">{adminIdLabel}</strong> to unlock the dashboard.
                </p>

                {authError && (
                  <p
                    role="alert"
                    className="rounded-lg border border-rose-500/40 bg-rose-950/50 px-3.5 py-2.5 text-xs text-rose-200"
                  >
                    {authError}
                  </p>
                )}

                <div>
                  <label
                    htmlFor="bootstrap-admin-id"
                    className="block text-xs font-medium text-slate-200"
                  >
                    Admin Panel ID
                  </label>
                  <input
                    id="bootstrap-admin-id"
                    type="text"
                    readOnly
                    value={adminIdInput}
                    className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950/60 px-3.5 py-2.5 font-mono text-sm text-slate-300"
                  />
                </div>

                <div>
                  <label
                    htmlFor="bootstrap-passcode"
                    className="block text-xs font-medium text-slate-200"
                  >
                    Create Admin Passcode
                  </label>
                  <input
                    id="bootstrap-passcode"
                    type="password"
                    required
                    minLength={6}
                    value={passcodeInput}
                    onChange={(e) => setPasscodeInput(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="bootstrap-confirm"
                    className="block text-xs font-medium text-slate-200"
                  >
                    Confirm Passcode
                  </label>
                  <input
                    id="bootstrap-confirm"
                    type="password"
                    required
                    minLength={6}
                    value={confirmPasscodeInput}
                    onChange={(e) => setConfirmPasscodeInput(e.target.value)}
                    placeholder="Re-enter passcode"
                    className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:brightness-110 transition disabled:opacity-60 cursor-pointer"
                >
                  {authSubmitting ? 'Saving Passcode...' : 'Claim Meesee2026 Admin'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="mt-5 space-y-4">
                {authError && (
                  <p
                    role="alert"
                    className="rounded-lg border border-rose-500/40 bg-rose-950/50 px-3.5 py-2.5 text-xs text-rose-200"
                  >
                    {authError}
                  </p>
                )}

                <div>
                  <label
                    htmlFor="login-admin-id"
                    className="block text-xs font-medium text-slate-200"
                  >
                    Admin Panel ID
                  </label>
                  <input
                    id="login-admin-id"
                    type="text"
                    required
                    value={adminIdInput}
                    onChange={(e) => setAdminIdInput(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2.5 font-mono text-sm text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-passcode"
                    className="block text-xs font-medium text-slate-200"
                  >
                    Passcode
                  </label>
                  <input
                    id="login-passcode"
                    type="password"
                    required
                    value={passcodeInput}
                    onChange={(e) => setPasscodeInput(e.target.value)}
                    placeholder="Enter organizer passcode"
                    className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:brightness-110 transition disabled:opacity-60 cursor-pointer"
                >
                  {authSubmitting ? 'Signing In...' : 'Sign In to Dashboard'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Authenticated Dashboard
  return (
    <div className="relative min-h-screen bg-[#040712] text-slate-100 flex flex-col lg:flex-row">
      <CosmicBackdrop />

      {/* Sidebar Navigation */}
      <aside className="relative z-10 w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-800/80 bg-[#050918]/90 backdrop-blur-xl p-5 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between lg:block">
            <div>
              <p className="font-mono text-xs text-cyan-300">Meesee2026</p>
              <h1 className="font-display text-lg font-bold text-white">
                MUSTECH Admin
              </h1>
            </div>
            <button
              type="button"
              onClick={onBackHome}
              className="lg:hidden rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-200 cursor-pointer"
            >
              Public Site
            </button>
          </div>

          <nav
            aria-label="Admin Navigation"
            className="mt-6 flex flex-wrap gap-2 lg:flex-col"
          >
            {(
              [
                { id: 'overview', label: 'Overview', icon: LayoutDashboard },
                { id: 'registrations', label: 'Registrations', icon: Users },
                { id: 'events', label: 'Manage Events', icon: CalendarCog },
                { id: 'settings', label: 'Rules & Contact', icon: Settings },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-400/30'
                      : 'text-slate-300 hover:bg-slate-800/60 hover:text-white border border-transparent'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-6 hidden lg:flex flex-col gap-2 pt-5 border-t border-slate-800/80">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/50 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>View Public Site</span>
          </button>
          <button
            type="button"
            onClick={() => setToken(null)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-800 px-3.5 py-2 text-xs font-medium text-slate-400 hover:text-rose-300 transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="relative z-10 flex-1 p-5 sm:p-8 lg:p-10 min-w-0">
        <div className="mx-auto max-w-5xl">
          {/* Top Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
            <div>
              <p className="text-xs font-mono text-slate-400">
                Meesee2026 /{' '}
                <span className="capitalize text-cyan-300">{activeTab}</span>
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">
                {activeTab === 'overview' && 'Fest Overview'}
                {activeTab === 'registrations' && 'Participant Registrations'}
                {activeTab === 'events' && 'Event Catalog Editor'}
                {activeTab === 'settings' && 'USN Rule & Contact Settings'}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {lastSyncedAt && (
                <span className="hidden sm:inline text-xs font-mono text-slate-400 tabular-nums">
                  Synced {lastSyncedAt}
                </span>
              )}
              <button
                type="button"
                onClick={() => setLiveMonitor((prev) => !prev)}
                aria-pressed={liveMonitor}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition whitespace-nowrap shrink-0 cursor-pointer ${
                  liveMonitor
                    ? 'border-cyan-400/50 bg-cyan-500/10 text-cyan-200'
                    : 'border-slate-700 text-slate-300 hover:text-white'
                }`}
              >
                <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{liveMonitor ? 'Live Monitor On' : 'Live Monitor Off'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!token) return;
                  setIsRefreshing(true);
                  void loadOverview(token);
                }}
                disabled={isRefreshing}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/50 hover:text-white transition whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={exporting}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:brightness-110 transition whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{exporting ? 'Exporting...' : 'Export CSV'}</span>
              </button>
              <button
                type="button"
                onClick={() => setToken(null)}
                className="lg:hidden rounded-xl border border-slate-700 px-3 py-2 text-xs text-slate-300 cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>

          {dashboardError && (
            <div
              role="alert"
              className="mt-6 rounded-xl border border-rose-500/40 bg-rose-950/50 px-4 py-3 text-sm text-rose-200"
            >
              {dashboardError}
            </div>
          )}

          {dataLoading && events.length === 0 ? (
            <div className="py-16 flex items-center justify-center gap-3 text-slate-300">
              <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
              <span className="text-sm">Loading Meesee2026 dashboard...</span>
            </div>
          ) : (
            <>
              {/* OVERVIEW TAB */}
              {activeTab === 'overview' && (
                <div className="mt-8 space-y-8">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="cosmic-panel rounded-2xl p-5">
                      <p className="text-xs font-mono text-slate-400">
                        Total Registrations
                      </p>
                      <p className="mt-2 font-display text-3xl font-bold text-white tabular-nums">
                        {registrations.length}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Unique USNs enforced (1 USN = 1 Event)
                      </p>
                    </div>

                    <div className="cosmic-panel rounded-2xl p-5">
                      <p className="text-xs font-mono text-slate-400">
                        Total Event Capacity
                      </p>
                      <p className="mt-2 font-display text-3xl font-bold text-cyan-300 tabular-nums">
                        {totalSlots}
                      </p>
                      <p className="mt-1 text-xs text-slate-400 tabular-nums">
                        {Math.max(0, totalSlots - registrations.length)} slots remaining
                      </p>
                    </div>

                    <div className="cosmic-panel rounded-2xl p-5">
                      <p className="text-xs font-mono text-slate-400">
                        Active Event Tracks
                      </p>
                      <p className="mt-2 font-display text-3xl font-bold text-white tabular-nums">
                        {openEvents} / {events.length}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Open for registration
                      </p>
                    </div>
                  </div>

                  {/* Event-wise breakdown */}
                  <div className="cosmic-panel rounded-2xl p-6">
                    <h3 className="font-display text-lg font-bold text-white">
                      Event-Wise Registration Breakdown
                    </h3>
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b border-slate-800/80 text-xs font-mono text-slate-400">
                            <th className="py-2.5 pr-4">Event</th>
                            <th className="py-2.5 px-4">Category</th>
                            <th className="py-2.5 px-4">Status</th>
                            <th className="py-2.5 px-4">Capacity</th>
                            <th className="py-2.5 pl-4 text-right">
                              Registered / Limit
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/60">
                          {events.map((ev) => {
                            const fillPct = Math.min(
                              100,
                              Math.round((ev.registeredCount / Math.max(1, ev.slotLimit)) * 100)
                            );
                            return (
                              <tr key={ev.id} className="hover:bg-slate-800/30">
                                <td className="py-3 pr-4 font-medium text-white">
                                  {ev.title}
                                </td>
                                <td className="py-3 px-4 text-slate-300">
                                  {ev.category}
                                </td>
                                <td className="py-3 px-4 font-mono text-xs">
                                  <span
                                    className={
                                      ev.isOpen
                                        ? 'text-cyan-300'
                                        : 'text-slate-400'
                                    }
                                  >
                                    {ev.isOpen ? 'Open' : 'Closed'}
                                  </span>
                                </td>
                                <td className="py-3 px-4 w-36">
                                  <div className="flex items-center gap-2">
                                    <div className="h-1.5 flex-1 rounded-full bg-slate-800 overflow-hidden">
                                      <div
                                        style={{ width: `${fillPct}%` }}
                                        className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500"
                                      />
                                    </div>
                                    <span className="font-mono text-xs text-slate-400 tabular-nums">
                                      {fillPct}%
                                    </span>
                                  </div>
                                </td>
                                <td className="py-3 pl-4 text-right font-mono tabular-nums text-slate-200">
                                  {ev.registeredCount} / {ev.slotLimit}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* REGISTRATIONS TAB */}
              {activeTab === 'registrations' && (
                <div className="mt-8 space-y-6">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="relative flex-1 max-w-md">
                      <Search
                        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search by name, USN, email, or event..."
                        aria-label="Search participant registrations"
                        className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center gap-3">
                      <label htmlFor="admin-event-filter" className="sr-only">
                        Filter by Event
                      </label>
                      <select
                        id="admin-event-filter"
                        value={eventFilter}
                        onChange={(e) => {
                          setEventFilter(e.target.value);
                          setWishNotice(null);
                        }}
                        className="rounded-xl border border-slate-700/80 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                      >
                        <option value="all">All Events</option>
                        {events.map((ev) => (
                          <option key={ev.id} value={ev.id}>
                            {ev.title}
                          </option>
                        ))}
                      </select>

                      {eventFilter !== 'all' && (
                        <button
                          type="button"
                          onClick={handleSendEventWishes}
                          disabled={wishSending}
                          className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/50 bg-cyan-500/15 px-3.5 py-2.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 transition whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
                        >
                          {wishSending ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <Send className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>
                            {wishSending
                              ? 'Sending Wishes...'
                              : 'Email Good Luck Wishes'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  {eventFilter === 'all' ? (
                    <div className="rounded-xl border border-slate-800/80 bg-slate-950/40 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                      <span>
                        Tip: Select a specific event in the dropdown to send a{' '}
                        <strong className="text-cyan-300">
                          Good Luck &amp; Have a Nice Day
                        </strong>{' '}
                        email to everyone registered for that event (auto-email also triggers on every new registration).
                      </span>
                      {emailConfig && !emailConfig.configured && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('settings')}
                          className="font-mono text-cyan-300 underline hover:text-cyan-200 cursor-pointer"
                        >
                          Configure SMTP
                        </button>
                      )}
                    </div>
                  ) : null}

                  {wishNotice && (
                    <p
                      role="status"
                      className="rounded-xl border border-emerald-400/40 bg-emerald-950/40 px-4 py-2.5 text-sm text-emerald-200"
                    >
                      {wishNotice}
                    </p>
                  )}

                  <div className="cosmic-panel rounded-2xl overflow-hidden">
                    {filteredRegistrations.length === 0 ? (
                      <div className="p-10 text-center text-sm text-slate-400">
                        {registrations.length === 0
                          ? 'No participant registrations recorded yet.'
                          : 'No registrations match the current search or event filter.'}
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead>
                            <tr className="border-b border-slate-800/80 bg-slate-950/50 text-xs font-mono text-slate-400">
                              <th className="py-3 px-4">ID</th>
                              <th className="py-3 px-4">Participant</th>
                              <th className="py-3 px-4">USN</th>
                              <th className="py-3 px-4">Email</th>
                              <th className="py-3 px-4">Selected Event</th>
                              <th className="py-3 px-4 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/60">
                            {filteredRegistrations.map((rec) => (
                              <tr key={rec.id} className="hover:bg-slate-800/30">
                                <td className="py-3 px-4 font-mono text-xs text-slate-400 tabular-nums">
                                  #{rec.id}
                                </td>
                                <td className="py-3 px-4 font-medium text-white">
                                  {rec.fullName}
                                </td>
                                <td className="py-3 px-4 font-mono text-xs text-cyan-300">
                                  {rec.usn}
                                </td>
                                <td className="py-3 px-4 text-slate-300">
                                  {rec.email}
                                </td>
                                <td className="py-3 px-4 text-slate-200">
                                  {rec.eventTitle}
                                </td>
                                <td className="py-3 px-4 text-right">
                                  {confirmDeleteId === rec.id ? (
                                    <div className="inline-flex items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleDeleteRegistration(rec.id)
                                        }
                                        disabled={deletingId === rec.id}
                                        className="rounded-lg bg-rose-500 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-400 cursor-pointer"
                                      >
                                        {deletingId === rec.id
                                          ? 'Removing...'
                                          : 'Confirm'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(null)}
                                        className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 cursor-pointer"
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(rec.id)}
                                      aria-label={`Remove registration for ${rec.fullName} (${rec.usn})`}
                                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 px-2.5 py-1 text-xs text-slate-300 hover:border-rose-500/50 hover:text-rose-300 transition-colors cursor-pointer"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                      <span>Remove</span>
                                    </button>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* EVENTS EDITOR TAB */}
              {activeTab === 'events' && (
                <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <div className="lg:col-span-4 space-y-2.5">
                    <button
                      type="button"
                      onClick={handleStartNewEvent}
                      className={`w-full inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors cursor-pointer ${
                        isCreatingEvent
                          ? 'border-cyan-400 bg-cyan-400 text-slate-950'
                          : 'border-cyan-400/50 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20'
                      }`}
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>Add New Event</span>
                    </button>

                    {events.length === 0 ? (
                      <div className="rounded-xl border border-slate-400/25 p-4 text-xs text-slate-400 text-center">
                        No events created yet. Use Add New Event above to publish one.
                      </div>
                    ) : (
                      events.map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => handleSelectEventToEdit(ev.id)}
                          className={`w-full rounded-xl border p-4 text-left transition-colors cursor-pointer backdrop-blur-sm ${
                            !isCreatingEvent && selectedEventId === ev.id
                              ? 'border-cyan-400/60 bg-cyan-500/10 text-white'
                              : 'border-slate-400/25 bg-transparent text-slate-200 hover:border-slate-300/50'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs font-mono">
                            <span className="text-cyan-300">
                              Event {String(ev.orderIndex).padStart(2, '0')}
                            </span>
                            <span className="tabular-nums text-slate-400">
                              {ev.registeredCount}/{ev.slotLimit}
                            </span>
                          </div>
                          <p className="mt-1 font-display text-sm font-bold truncate">
                            {ev.title}
                          </p>
                        </button>
                      ))
                    )}
                  </div>

                  {eventForm ? (
                    <form
                      onSubmit={handleSaveEvent}
                      className="lg:col-span-8 cosmic-panel rounded-2xl p-6 space-y-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
                        <div>
                          <p className="text-xs font-mono text-cyan-300">
                            {isCreatingEvent
                              ? 'New Event Draft'
                              : `Editing Event ${String(
                                  events.find((e) => e.id === selectedEventId)?.orderIndex ?? 1
                                ).padStart(2, '0')}`}
                          </p>
                          <h3 className="mt-0.5 font-display text-lg font-bold text-white">
                            {isCreatingEvent ? 'Create New Event' : eventForm.title || 'Edit Event'}
                          </h3>
                        </div>

                        {isCreatingEvent ? (
                          events.length > 0 && (
                            <button
                              type="button"
                              onClick={() => handleSelectEventToEdit(events[0].id)}
                              className="rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white transition cursor-pointer"
                            >
                              Cancel Draft
                            </button>
                          )
                        ) : confirmDeleteEventId === selectedEventId ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs text-rose-300">
                              Delete event & its registrations?
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleDeleteEvent(selectedEventId)}
                              disabled={eventDeleting}
                              className="rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-400 disabled:opacity-60 cursor-pointer"
                            >
                              {eventDeleting ? 'Deleting...' : 'Confirm Delete'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteEventId(null)}
                              className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:text-white cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteEventId(selectedEventId)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-200 hover:bg-rose-500/20 transition cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Delete Event</span>
                          </button>
                        )}
                      </div>

                      {eventNotice && (
                        <p
                          role="status"
                          className="rounded-xl border border-emerald-400/40 bg-emerald-950/40 px-4 py-2.5 text-sm text-emerald-200"
                        >
                          {eventNotice}
                        </p>
                      )}

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <label
                            htmlFor="edit-event-title"
                            className="block text-xs font-medium text-slate-200"
                          >
                            Event Title
                          </label>
                          <input
                            id="edit-event-title"
                            type="text"
                            required
                            value={eventForm.title}
                            onChange={(e) =>
                              setEventForm((prev) =>
                                prev ? { ...prev, title: e.target.value } : prev
                              )
                            }
                            placeholder="Enter event name"
                            className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="edit-event-category"
                            className="block text-xs font-medium text-slate-200"
                          >
                            Category
                          </label>
                          <input
                            id="edit-event-category"
                            type="text"
                            required
                            value={eventForm.category}
                            onChange={(e) =>
                              setEventForm((prev) =>
                                prev ? { ...prev, category: e.target.value } : prev
                              )
                            }
                            className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="edit-event-slots"
                            className="block text-xs font-medium text-slate-200"
                          >
                            Slot Limit
                          </label>
                          <input
                            id="edit-event-slots"
                            type="number"
                            min={1}
                            max={5000}
                            required
                            value={eventForm.slotLimit}
                            onChange={(e) =>
                              setEventForm((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      slotLimit: Number(e.target.value) || 1,
                                    }
                                  : prev
                              )
                            }
                            className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2 font-mono text-sm text-white focus:border-cyan-400 focus:outline-none"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label
                            htmlFor="edit-event-description"
                            className="block text-xs font-medium text-slate-200"
                          >
                            Short Description (optional)
                          </label>
                          <textarea
                            id="edit-event-description"
                            rows={2}
                            value={eventForm.description}
                            onChange={(e) =>
                              setEventForm((prev) =>
                                prev
                                  ? { ...prev, description: e.target.value }
                                  : prev
                              )
                            }
                            placeholder="Optional concise event summary"
                            className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                          />
                        </div>

                        {/* Interactive Rules List Editor (Alter, Add, Delete) */}
                        <div className="sm:col-span-2 space-y-2.5">
                          <div className="flex items-center justify-between gap-3">
                            <span className="block text-xs font-medium text-slate-200">
                              Event Rules ({eventForm.rules.length})
                            </span>
                            <button
                              type="button"
                              onClick={handleAddRuleRow}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/50 bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-500/20 transition cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Add Rule</span>
                            </button>
                          </div>

                          {eventForm.rules.length === 0 ? (
                            <div className="rounded-lg border border-amber-400/35 bg-amber-950/20 px-3.5 py-3 text-xs text-amber-200">
                              No rules added. Click Add Rule to include at least one event rule.
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {eventForm.rules.map((rule, idx) => (
                                <div key={idx} className="flex items-center gap-2">
                                  <span className="w-7 shrink-0 font-mono text-xs text-cyan-300 tabular-nums text-right">
                                    {String(idx + 1).padStart(2, '0')}.
                                  </span>
                                  <input
                                    type="text"
                                    value={rule}
                                    onChange={(e) => handleAlterRule(idx, e.target.value)}
                                    aria-label={`Rule ${idx + 1}`}
                                    placeholder={`Enter rule ${idx + 1}`}
                                    className="flex-1 rounded-lg border border-slate-700/80 bg-slate-950/70 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteRuleRow(idx)}
                                    aria-label={`Delete rule ${idx + 1}`}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 px-2.5 py-2 text-xs text-slate-300 hover:border-rose-500/50 hover:text-rose-300 transition cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span className="hidden sm:inline">Delete</span>
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="edit-event-schedule"
                            className="block text-xs font-medium text-slate-200"
                          >
                            Schedule Note
                          </label>
                          <input
                            id="edit-event-schedule"
                            type="text"
                            value={eventForm.scheduleNote}
                            onChange={(e) =>
                              setEventForm((prev) =>
                                prev
                                  ? { ...prev, scheduleNote: e.target.value }
                                  : prev
                              )
                            }
                            className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="edit-event-venue"
                            className="block text-xs font-medium text-slate-200"
                          >
                            Venue Note
                          </label>
                          <input
                            id="edit-event-venue"
                            type="text"
                            value={eventForm.venueNote}
                            onChange={(e) =>
                              setEventForm((prev) =>
                                prev
                                  ? { ...prev, venueNote: e.target.value }
                                  : prev
                              )
                            }
                            className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="edit-event-fee"
                            className="block text-xs font-medium text-slate-200"
                          >
                            Entry / Fee Note
                          </label>
                          <input
                            id="edit-event-fee"
                            type="text"
                            value={eventForm.feeNote}
                            onChange={(e) =>
                              setEventForm((prev) =>
                                prev ? { ...prev, feeNote: e.target.value } : prev
                              )
                            }
                            className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="edit-event-prize"
                            className="block text-xs font-medium text-slate-200"
                          >
                            Recognition / Prize Note
                          </label>
                          <input
                            id="edit-event-prize"
                            type="text"
                            value={eventForm.prizeNote}
                            onChange={(e) =>
                              setEventForm((prev) =>
                                prev
                                  ? { ...prev, prizeNote: e.target.value }
                                  : prev
                              )
                            }
                            className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                          />
                        </div>

                        <div className="sm:col-span-2 flex items-center gap-3 pt-1">
                          <input
                            id="edit-event-open"
                            type="checkbox"
                            checked={eventForm.isOpen}
                            onChange={(e) =>
                              setEventForm((prev) =>
                                prev
                                  ? { ...prev, isOpen: e.target.checked }
                                  : prev
                              )
                            }
                            className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-cyan-400 focus:ring-cyan-400"
                          />
                          <label
                            htmlFor="edit-event-open"
                            className="text-sm text-slate-200"
                          >
                            Accepting new registrations for this event
                          </label>
                        </div>
                      </div>

                      <div className="pt-2 flex justify-end">
                        <button
                          type="submit"
                          disabled={eventSaving}
                          className="rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:brightness-110 transition disabled:opacity-60 cursor-pointer"
                        >
                          {eventSaving
                            ? isCreatingEvent
                              ? 'Creating Event...'
                              : 'Saving Event...'
                            : isCreatingEvent
                            ? 'Create Event'
                            : 'Save Event Changes'}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="lg:col-span-8 cosmic-panel rounded-2xl p-8 flex flex-col items-center justify-center text-center gap-4">
                      <p className="text-sm text-slate-300">
                        No event selected. Add a new event to publish it on MUSTECH 2026.
                      </p>
                      <button
                        type="button"
                        onClick={handleStartNewEvent}
                        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 py-2.5 text-sm font-semibold text-slate-950 cursor-pointer"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>Add First Event</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* SETTINGS TAB */}
              {activeTab === 'settings' && settingsForm && (
                <div className="mt-8 space-y-8">
                <form
                  onSubmit={handleSaveSettings}
                  className="cosmic-panel rounded-2xl p-6 space-y-6"
                >
                  {settingsNotice && (
                    <p
                      role="status"
                      className="rounded-xl border border-emerald-400/40 bg-emerald-950/40 px-4 py-2.5 text-sm text-emerald-200"
                    >
                      {settingsNotice}
                    </p>
                  )}

                  <div>
                    <h3 className="font-display text-lg font-bold text-white">
                      Configurable USN Validation Rule
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      Customize the regex pattern and helper message used when validating participant USNs.
                    </p>

                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="setting-usn-pattern"
                          className="block text-xs font-medium text-slate-200"
                        >
                          USN Regex Pattern
                        </label>
                        <input
                          id="setting-usn-pattern"
                          type="text"
                          required
                          value={settingsForm.usnPattern}
                          onChange={(e) =>
                            setSettingsForm((prev) =>
                              prev
                                ? { ...prev, usnPattern: e.target.value }
                                : prev
                            )
                          }
                          className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2 font-mono text-sm text-white focus:border-cyan-400 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="setting-usn-hint"
                          className="block text-xs font-medium text-slate-200"
                        >
                          USN Helper / Error Hint
                        </label>
                        <input
                          id="setting-usn-hint"
                          type="text"
                          required
                          value={settingsForm.usnHint}
                          onChange={(e) =>
                            setSettingsForm((prev) =>
                              prev ? { ...prev, usnHint: e.target.value } : prev
                            )
                          }
                          className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-slate-800/80 pt-6">
                    <h3 className="font-display text-lg font-bold text-white">
                      Organizer Contact Hub Details
                    </h3>
                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="setting-mca-email"
                          className="block text-xs font-medium text-slate-200"
                        >
                          Department of MCA Email (optional)
                        </label>
                        <input
                          id="setting-mca-email"
                          type="email"
                          value={settingsForm.mcaEmail}
                          onChange={(e) =>
                            setSettingsForm((prev) =>
                              prev ? { ...prev, mcaEmail: e.target.value } : prev
                            )
                          }
                          placeholder="mca@example.edu"
                          className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="setting-mca-phone"
                          className="block text-xs font-medium text-slate-200"
                        >
                          Department Coordinator Note
                        </label>
                        <input
                          id="setting-mca-phone"
                          type="text"
                          value={settingsForm.mcaPhoneNote}
                          onChange={(e) =>
                            setSettingsForm((prev) =>
                              prev
                                ? { ...prev, mcaPhoneNote: e.target.value }
                                : prev
                            )
                          }
                          className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="setting-meesee-ig"
                          className="block text-xs font-medium text-slate-200"
                        >
                          Meesee Gang Instagram
                        </label>
                        <input
                          id="setting-meesee-ig"
                          type="text"
                          value={settingsForm.meeseeInstagram}
                          onChange={(e) =>
                            setSettingsForm((prev) =>
                              prev
                                ? { ...prev, meeseeInstagram: e.target.value }
                                : prev
                            )
                          }
                          className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2 font-mono text-sm text-white focus:border-cyan-400 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="setting-meesee-email"
                          className="block text-xs font-medium text-slate-200"
                        >
                          Meesee Gang Email (optional)
                        </label>
                        <input
                          id="setting-meesee-email"
                          type="email"
                          value={settingsForm.meeseeEmail}
                          onChange={(e) =>
                            setSettingsForm((prev) =>
                              prev
                                ? { ...prev, meeseeEmail: e.target.value }
                                : prev
                            )
                          }
                          placeholder="meesee@example.com"
                          className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={settingsSaving}
                      className="rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:brightness-110 transition disabled:opacity-60 cursor-pointer"
                    >
                      {settingsSaving ? 'Saving Settings...' : 'Save Settings'}
                    </button>
                  </div>
                </form>

                {/* EMAIL / SMTP SETTINGS FOR PARTICIPANT WISHES */}
                <form
                  onSubmit={handleSaveSmtpConfig}
                  className="cosmic-panel rounded-2xl p-6 space-y-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800/80 pb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                        <h3 className="font-display text-lg font-bold text-white">
                          Participant Email &amp; Good-Luck Wishes (SMTP)
                        </h3>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        Automatically emails participants upon event registration and powers per-event wishes (&ldquo;Good luck for the event &amp; have a nice day&rdquo;).
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-1 font-mono text-[11px] ${
                          emailConfig?.configured
                            ? 'border border-emerald-400/40 bg-emerald-500/10 text-emerald-300'
                            : 'border border-amber-400/40 bg-amber-500/10 text-amber-200'
                        }`}
                      >
                        {emailConfig?.configured
                          ? `Active (${emailConfig.source})`
                          : 'Not Configured'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setSmtpForm((prev) => ({
                            ...prev,
                            host: 'smtp.gmail.com',
                            port: 465,
                            secure: true,
                          }))
                        }
                        className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:border-cyan-400/50 hover:text-white cursor-pointer"
                      >
                        Gmail Preset
                      </button>
                    </div>
                  </div>

                  {smtpNotice && (
                    <p
                      role="status"
                      className="rounded-xl border border-emerald-400/40 bg-emerald-950/40 px-4 py-2.5 text-sm text-emerald-200"
                    >
                      {smtpNotice}
                    </p>
                  )}

                  {emailConfig?.envControlled && (
                    <p className="rounded-xl border border-cyan-400/35 bg-cyan-950/30 px-4 py-2.5 text-xs text-cyan-200">
                      SMTP settings are currently provided by server environment variables (.env). Saving here updates the database fallback.
                    </p>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="smtp-host"
                        className="block text-xs font-medium text-slate-200"
                      >
                        SMTP Host
                      </label>
                      <input
                        id="smtp-host"
                        type="text"
                        required
                        value={smtpForm.host}
                        onChange={(e) =>
                          setSmtpForm((prev) => ({ ...prev, host: e.target.value }))
                        }
                        placeholder="smtp.gmail.com"
                        className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2 font-mono text-sm text-white focus:border-cyan-400 focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="smtp-port"
                          className="block text-xs font-medium text-slate-200"
                        >
                          Port
                        </label>
                        <input
                          id="smtp-port"
                          type="number"
                          min={1}
                          max={65535}
                          required
                          value={smtpForm.port}
                          onChange={(e) =>
                            setSmtpForm((prev) => ({
                              ...prev,
                              port: Number(e.target.value) || 465,
                            }))
                          }
                          className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2 font-mono text-sm text-white focus:border-cyan-400 focus:outline-none"
                        />
                      </div>

                      <div className="flex items-end pb-2">
                        <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={smtpForm.secure}
                            onChange={(e) =>
                              setSmtpForm((prev) => ({
                                ...prev,
                                secure: e.target.checked,
                              }))
                            }
                            className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-cyan-400"
                          />
                          <span>SSL/TLS (465)</span>
                        </label>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="smtp-user"
                        className="block text-xs font-medium text-slate-200"
                      >
                        SMTP Username / Gmail Address
                      </label>
                      <input
                        id="smtp-user"
                        type="text"
                        required
                        value={smtpForm.user}
                        onChange={(e) =>
                          setSmtpForm((prev) => ({ ...prev, user: e.target.value }))
                        }
                        placeholder="you@gmail.com"
                        className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="smtp-pass"
                        className="block text-xs font-medium text-slate-200"
                      >
                        App Password / SMTP Password{' '}
                        {emailConfig?.hasStoredPass && (
                          <span className="text-slate-400 font-normal">(saved — leave blank to keep)</span>
                        )}
                      </label>
                      <input
                        id="smtp-pass"
                        type="password"
                        value={smtpForm.pass}
                        onChange={(e) =>
                          setSmtpForm((prev) => ({ ...prev, pass: e.target.value }))
                        }
                        placeholder={
                          emailConfig?.hasStoredPass
                            ? '••••••••••••'
                            : '16-char Gmail App Password'
                        }
                        className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="smtp-from-name"
                        className="block text-xs font-medium text-slate-200"
                      >
                        Sender Display Name
                      </label>
                      <input
                        id="smtp-from-name"
                        type="text"
                        value={smtpForm.fromName}
                        onChange={(e) =>
                          setSmtpForm((prev) => ({
                            ...prev,
                            fromName: e.target.value,
                          }))
                        }
                        className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="smtp-from-email"
                        className="block text-xs font-medium text-slate-200"
                      >
                        From Email (optional)
                      </label>
                      <input
                        id="smtp-from-email"
                        type="email"
                        value={smtpForm.fromEmail}
                        onChange={(e) =>
                          setSmtpForm((prev) => ({
                            ...prev,
                            fromEmail: e.target.value,
                          }))
                        }
                        placeholder="Defaults to SMTP username"
                        className="mt-1.5 w-full rounded-lg border border-slate-700/80 bg-slate-950/70 px-3.5 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="border-t border-slate-800/80 pt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="email"
                        value={testEmailTo}
                        onChange={(e) => setTestEmailTo(e.target.value)}
                        placeholder="Test recipient email..."
                        aria-label="Test recipient email address"
                        className="rounded-lg border border-slate-700/80 bg-slate-950/70 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleSendTestEmail}
                        disabled={testEmailSending || !testEmailTo.trim()}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/50 hover:text-white transition disabled:opacity-50 cursor-pointer"
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {testEmailSending ? 'Sending Test...' : 'Send Test Email'}
                        </span>
                      </button>
                    </div>

                    <button
                      type="submit"
                      disabled={smtpSaving}
                      className="rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:brightness-110 transition disabled:opacity-60 cursor-pointer"
                    >
                      {smtpSaving ? 'Saving SMTP...' : 'Save Email Settings'}
                    </button>
                  </div>
                </form>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
