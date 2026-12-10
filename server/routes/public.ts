import { Router } from 'express';
import {
  createRegistration,
  findRegistrationByUsn,
  getAllEvents,
  getEventById,
  getFestSettings,
} from '../database/db';
import { sendRegistrationWishEmail } from '../services/mailer';
import { validateRegistrationInput } from '../../src/utils/validation';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'mustech-2026' });
});

router.get('/events', (_req, res) => {
  try {
    const events = getAllEvents();
    const settings = getFestSettings();
    res.json({ events, settings });
  } catch (err) {
    console.error('Error loading events:', err);
    res.status(500).json({ error: 'Unable to load event catalog.' });
  }
});

router.post('/registrations', async (req, res) => {
  try {
    const body = req.body as {
      eventId?: unknown;
      fullName?: unknown;
      usn?: unknown;
      email?: unknown;
    };

    const eventId = typeof body?.eventId === 'string' ? body.eventId.trim() : '';
    const fullName = typeof body?.fullName === 'string' ? body.fullName : '';
    const usn = typeof body?.usn === 'string' ? body.usn : '';
    const email = typeof body?.email === 'string' ? body.email : '';

    if (!eventId) {
      res.status(400).json({ error: 'Please select an event to register.' });
      return;
    }

    const event = getEventById(eventId);
    if (!event) {
      res.status(404).json({ error: 'Selected event was not found.' });
      return;
    }

    const settings = getFestSettings();
    const validation = validateRegistrationInput(
      { fullName, usn, email },
      { pattern: settings.usnPattern, hint: settings.usnHint }
    );

    if (!validation.valid) {
      res.status(400).json({
        error:
          validation.errors.fullName ||
          validation.errors.usn ||
          validation.errors.email ||
          'Please check the registration fields.',
        fieldErrors: validation.errors,
      });
      return;
    }

    if (!event.isOpen) {
      res.status(400).json({
        error: `Registrations for "${event.title}" are currently closed.`,
      });
      return;
    }

    const existingUsn = findRegistrationByUsn(validation.normalized.usn);
    if (existingUsn) {
      res.status(409).json({
        error: `USN ${validation.normalized.usn} is already registered for "${existingUsn.eventTitle}". Policy: 1 USN = 1 Event.`,
        code: 'DUPLICATE_USN',
        existingEventTitle: existingUsn.eventTitle,
      });
      return;
    }

    if (event.registeredCount >= event.slotLimit) {
      res.status(409).json({
        error: `All ${event.slotLimit} slots for "${event.title}" are currently filled.`,
        code: 'EVENT_FULL',
      });
      return;
    }

    const registration = createRegistration({
      eventId: event.id,
      fullName: validation.normalized.fullName,
      usn: validation.normalized.usn,
      email: validation.normalized.email,
    });

    const emailResult = await sendRegistrationWishEmail(registration, event);

    res.status(201).json({
      registration,
      message: `Registration confirmed for ${event.title}.`,
      emailStatus: emailResult.status,
      emailNotice: emailResult.notice,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.includes('UNIQUE constraint failed')) {
      res.status(409).json({
        error: 'This USN is already registered for an event. Policy: 1 USN = 1 Event.',
        code: 'DUPLICATE_USN',
      });
      return;
    }
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Unable to save registration. Please try again.' });
  }
});

export default router;
