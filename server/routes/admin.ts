import { Router } from 'express';
import {
  createEvent,
  deleteEventById,
  deleteRegistrationById,
  getAdminAuthRecord,
  getAllEvents,
  getEventById,
  getFestSettings,
  getRegistrationsByEventId,
  getStoredSmtpConfig,
  listRegistrations,
  saveInitialAdminAuth,
  updateEventById,
  updateFestSettings,
  updateStoredSmtpConfig,
} from '../database/db';
import {
  resolveSmtpConfig,
  sendEventParticipantsWishEmails,
  sendTestWishEmail,
} from '../services/mailer';
import {
  ADMIN_PANEL_ID,
  ADMIN_PANEL_PASSCODE,
  hashPasscode,
  requireAdmin,
  signAdminToken,
  timingSafeStringEqual,
  verifyPasscodeHash,
} from '../middleware/auth';
import {
  buildRegistrationsCsv,
  isSafeRegexPattern,
} from '../../src/utils/validation';

const router = Router();

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE ?? ADMIN_PANEL_PASSCODE).trim();
}

router.get('/status', (_req, res) => {
  const envPasscode = getEnvPasscode();
  const dbRecord = getAdminAuthRecord();
  res.json({
    adminId: ADMIN_PANEL_ID,
    configured: Boolean(envPasscode) || Boolean(dbRecord),
    envConfigured: Boolean(envPasscode),
  });
});

router.post('/bootstrap', (req, res) => {
  try {
    const envPasscode = getEnvPasscode();
    if (envPasscode) {
      res.status(409).json({
        error: 'Admin passcode is already managed via server configuration.',
      });
      return;
    }

    if (getAdminAuthRecord()) {
      res.status(409).json({
        error: 'Meesee2026 admin passcode has already been claimed.',
      });
      return;
    }

    const body = req.body as { adminId?: unknown; passcode?: unknown };
    const adminId = typeof body?.adminId === 'string' ? body.adminId.trim() : '';
    const passcode = typeof body?.passcode === 'string' ? body.passcode : '';

    if (adminId !== ADMIN_PANEL_ID) {
      res.status(400).json({
        error: `Admin panel identifier must be "${ADMIN_PANEL_ID}".`,
      });
      return;
    }

    if (passcode.trim().length < 6 || passcode.length > 128) {
      res.status(400).json({
        error: 'Choose a passcode with at least 6 characters.',
      });
      return;
    }

    const { hash, salt } = hashPasscode(passcode);
    saveInitialAdminAuth(ADMIN_PANEL_ID, hash, salt);

    const token = signAdminToken(ADMIN_PANEL_ID);
    res.status(201).json({
      token,
      adminId: ADMIN_PANEL_ID,
    });
  } catch (err) {
    console.error('Admin bootstrap error:', err);
    res.status(500).json({ error: 'Unable to initialize admin credentials.' });
  }
});

router.post('/login', (req, res) => {
  try {
    const body = req.body as { adminId?: unknown; passcode?: unknown };
    const adminId = typeof body?.adminId === 'string' ? body.adminId.trim() : '';
    const passcode = typeof body?.passcode === 'string' ? body.passcode : '';

    if (!adminId || !passcode) {
      res.status(400).json({ error: 'Admin ID and passcode are required.' });
      return;
    }

    if (adminId !== ADMIN_PANEL_ID) {
      res.status(401).json({ error: 'Invalid admin credentials.' });
      return;
    }

    const envPasscode = getEnvPasscode();
    if (envPasscode) {
      if (!timingSafeStringEqual(passcode, envPasscode)) {
        res.status(401).json({ error: 'Invalid admin credentials.' });
        return;
      }
      const token = signAdminToken(ADMIN_PANEL_ID);
      res.json({ token, adminId: ADMIN_PANEL_ID });
      return;
    }

    const dbRecord = getAdminAuthRecord();
    if (!dbRecord) {
      res.status(409).json({
        error: 'Admin passcode has not been configured yet. Set it up first.',
      });
      return;
    }

    if (!verifyPasscodeHash(passcode, dbRecord.passcodeHash, dbRecord.salt)) {
      res.status(401).json({ error: 'Invalid admin credentials.' });
      return;
    }

    const token = signAdminToken(ADMIN_PANEL_ID);
    res.json({ token, adminId: ADMIN_PANEL_ID });
  } catch (err) {
    console.error('Admin login error:', err);
    res.status(500).json({ error: 'Unable to verify credentials.' });
  }
});

// Protected routes below
router.use(requireAdmin);

router.get('/overview', (_req, res) => {
  const events = getAllEvents();
  const registrations = listRegistrations();
  const settings = getFestSettings();

  const totalSlots = events.reduce((sum, ev) => sum + ev.slotLimit, 0);
  const totalRegistrations = registrations.length;
  const openEventsCount = events.filter((ev) => ev.isOpen).length;

  res.json({
    events,
    registrations,
    settings,
    stats: {
      totalRegistrations,
      totalSlots,
      openEventsCount,
      totalEvents: events.length,
    },
  });
});

router.get('/registrations', (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search : '';
  const eventId = typeof req.query.eventId === 'string' ? req.query.eventId : 'all';
  const registrations = listRegistrations({ search, eventId });
  res.json({ registrations });
});

router.get('/registrations/export', (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search : '';
  const eventId = typeof req.query.eventId === 'string' ? req.query.eventId : 'all';
  const registrations = listRegistrations({ search, eventId });
  const csv = buildRegistrationsCsv(registrations);

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    'attachment; filename="mustech-2026-registrations.csv"'
  );
  res.send(csv);
});

router.delete('/registrations/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid registration ID.' });
    return;
  }

  const deleted = deleteRegistrationById(id);
  if (!deleted) {
    res.status(404).json({ error: 'Registration record not found.' });
    return;
  }

  res.json({ ok: true, deletedId: id });
});

interface ValidatedEventPayload {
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
}

function validateEventPayload(
  rawBody: unknown
): { ok: true; data: ValidatedEventPayload } | { ok: false; error: string } {
  const body = (rawBody ?? {}) as Record<string, unknown>;
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const category = typeof body.category === 'string' ? body.category.trim() : '';
  const description =
    typeof body.description === 'string' ? body.description.trim() : '';
  const scheduleNote =
    typeof body.scheduleNote === 'string' ? body.scheduleNote.trim() : '';
  const venueNote =
    typeof body.venueNote === 'string' ? body.venueNote.trim() : '';
  const feeNote = typeof body.feeNote === 'string' ? body.feeNote.trim() : '';
  const prizeNote =
    typeof body.prizeNote === 'string' ? body.prizeNote.trim() : '';
  const isOpen = body.isOpen === undefined ? true : Boolean(body.isOpen);
  const slotLimit = Number(body.slotLimit);

  const rules = Array.isArray(body.rules)
    ? body.rules
        .map((r) => (typeof r === 'string' ? r.trim() : ''))
        .filter((r) => r.length > 0)
    : [];

  if (!title || title.length > 120) {
    return { ok: false, error: 'Event title is required (max 120 characters).' };
  }
  if (!category || category.length > 60) {
    return { ok: false, error: 'Event category is required (max 60 characters).' };
  }
  if (description.length > 1000) {
    return { ok: false, error: 'Event description must be under 1000 characters.' };
  }
  if (rules.length === 0 || rules.length > 30) {
    return { ok: false, error: 'Include between 1 and 30 event rules.' };
  }
  if (rules.some((r) => r.length > 300)) {
    return { ok: false, error: 'Each event rule must be under 300 characters.' };
  }
  if (!Number.isInteger(slotLimit) || slotLimit < 1 || slotLimit > 5000) {
    return { ok: false, error: 'Slot limit must be an integer between 1 and 5000.' };
  }

  return {
    ok: true,
    data: {
      title,
      category,
      description,
      rules,
      slotLimit,
      isOpen,
      scheduleNote: (scheduleNote || 'Date & timing to be announced').slice(0, 160),
      venueNote: (venueNote || 'Venue to be announced').slice(0, 160),
      feeNote: (feeNote || 'Fee details to be announced').slice(0, 160),
      prizeNote: (prizeNote || 'Prizes to be announced').slice(0, 160),
    },
  };
}

router.post('/events', (req, res) => {
  const result = validateEventPayload(req.body);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }

  const created = createEvent(result.data);
  res.status(201).json({ event: created });
});

router.put('/events/:id', (req, res) => {
  const eventId = req.params.id;
  const result = validateEventPayload(req.body);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }

  const updated = updateEventById(eventId, result.data);
  if (!updated) {
    res.status(404).json({ error: 'Event not found.' });
    return;
  }

  res.json({ event: updated });
});

router.delete('/events/:id', (req, res) => {
  const eventId = req.params.id;
  if (!eventId || !eventId.trim()) {
    res.status(400).json({ error: 'Invalid event ID.' });
    return;
  }

  const deleted = deleteEventById(eventId);
  if (!deleted) {
    res.status(404).json({ error: 'Event not found.' });
    return;
  }

  res.json({ ok: true, deletedId: eventId });
});

router.put('/settings', (req, res) => {
  const current = getFestSettings();
  const body = req.body as Partial<typeof current>;

  const usnPattern =
    typeof body.usnPattern === 'string' ? body.usnPattern.trim() : current.usnPattern;
  if (!isSafeRegexPattern(usnPattern)) {
    res.status(400).json({
      error: 'The USN validation regex pattern is invalid or unsafe.',
    });
    return;
  }

  const next = updateFestSettings({
    usnPattern,
    usnHint:
      typeof body.usnHint === 'string' && body.usnHint.trim()
        ? body.usnHint.trim()
        : current.usnHint,
    mcaDepartmentName:
      typeof body.mcaDepartmentName === 'string' && body.mcaDepartmentName.trim()
        ? body.mcaDepartmentName.trim()
        : current.mcaDepartmentName,
    mcaLocationNote:
      typeof body.mcaLocationNote === 'string'
        ? body.mcaLocationNote.trim()
        : current.mcaLocationNote,
    mcaEmail: typeof body.mcaEmail === 'string' ? body.mcaEmail.trim() : current.mcaEmail,
    mcaPhoneNote:
      typeof body.mcaPhoneNote === 'string'
        ? body.mcaPhoneNote.trim()
        : current.mcaPhoneNote,
    meeseeName:
      typeof body.meeseeName === 'string' && body.meeseeName.trim()
        ? body.meeseeName.trim()
        : current.meeseeName,
    meeseeInstagram:
      typeof body.meeseeInstagram === 'string' && body.meeseeInstagram.trim()
        ? body.meeseeInstagram.trim()
        : current.meeseeInstagram,
    meeseeEmail:
      typeof body.meeseeEmail === 'string' ? body.meeseeEmail.trim() : current.meeseeEmail,
    meeseeNote:
      typeof body.meeseeNote === 'string' ? body.meeseeNote.trim() : current.meeseeNote,
  });

  res.json({ settings: next });
});

router.get('/email-config', (_req, res) => {
  const effective = resolveSmtpConfig();
  const stored = getStoredSmtpConfig();
  res.json({
    source: effective.source,
    configured: effective.configured,
    envControlled: effective.source === 'env',
    host: effective.host,
    port: effective.port,
    secure: effective.secure,
    user: effective.user,
    fromName: effective.fromName,
    fromEmail: effective.fromEmail,
    hasStoredPass: Boolean(stored.pass),
  });
});

router.put('/email-config', (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const host = typeof body.host === 'string' ? body.host.trim() : '';
  const port = Number(body.port ?? 465);
  const secure = body.secure === undefined ? port === 465 : Boolean(body.secure);
  const user = typeof body.user === 'string' ? body.user.trim() : '';
  const pass = typeof body.pass === 'string' ? body.pass : undefined;
  const fromName =
    typeof body.fromName === 'string' && body.fromName.trim()
      ? body.fromName.trim().slice(0, 100)
      : 'MUSTECH 2026';
  const fromEmail =
    typeof body.fromEmail === 'string' && body.fromEmail.trim()
      ? body.fromEmail.trim()
      : user;

  if (!host || host.length > 200) {
    res.status(400).json({ error: 'SMTP host is required.' });
    return;
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    res.status(400).json({ error: 'SMTP port must be between 1 and 65535.' });
    return;
  }
  if (!user || user.length > 200) {
    res.status(400).json({ error: 'SMTP username / email is required.' });
    return;
  }

  updateStoredSmtpConfig({
    host,
    port,
    secure,
    user,
    pass,
    fromName,
    fromEmail,
  });

  const effective = resolveSmtpConfig();
  const stored = getStoredSmtpConfig();
  res.json({
    source: effective.source,
    configured: effective.configured,
    envControlled: effective.source === 'env',
    host: effective.host,
    port: effective.port,
    secure: effective.secure,
    user: effective.user,
    fromName: effective.fromName,
    fromEmail: effective.fromEmail,
    hasStoredPass: Boolean(stored.pass),
  });
});

router.post('/email-config/test', async (req, res) => {
  const body = (req.body ?? {}) as { toEmail?: unknown };
  const toEmail = typeof body.toEmail === 'string' ? body.toEmail.trim() : '';
  if (!toEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(toEmail)) {
    res.status(400).json({ error: 'Enter a valid recipient email address for the test.' });
    return;
  }

  const result = await sendTestWishEmail(toEmail);
  if (!result.ok) {
    res.status(400).json({ error: result.message });
    return;
  }
  res.json({ ok: true, message: result.message });
});

router.post('/events/:id/send-wishes', async (req, res) => {
  const eventId = req.params.id;
  const event = getEventById(eventId);
  if (!event) {
    res.status(404).json({ error: 'Event not found.' });
    return;
  }

  const participants = getRegistrationsByEventId(event.id);
  const result = await sendEventParticipantsWishEmails(event, participants);

  if (result.status === 'not_configured') {
    res.status(400).json({ error: result.message, ...result });
    return;
  }
  if (result.status === 'failed' && result.sentCount === 0 && result.totalRecipients > 0) {
    res.status(502).json({ error: result.message, ...result });
    return;
  }

  res.json(result);
});

export default router;
