import test from 'node:test';
import assert from 'node:assert/strict';
import nodemailer from 'nodemailer';
import {
  buildEventWishEmail,
  sendEventParticipantsWishEmails,
  sendRegistrationWishEmail,
} from './mailer';
import type { EventItem, RegistrationRecord } from '../../src/types/fest';

const SAMPLE_EVENT: EventItem = {
  id: 'event-01',
  orderIndex: 1,
  title: 'Code & Style Clash',
  category: 'Technical',
  description: 'Build fast and sleek.',
  rules: ['Rule 1'],
  slotLimit: 50,
  registeredCount: 2,
  isOpen: true,
  scheduleNote: '10:00 AM · Day 1',
  venueNote: 'MCA Seminar Hall',
  feeNote: 'Free',
  prizeNote: 'Trophy & Certificate',
  updatedAt: '2026-12-08T00:00:00.000Z',
};

const SAMPLE_RECORDS: RegistrationRecord[] = [
  {
    id: 1,
    eventId: 'event-01',
    eventTitle: 'Code & Style Clash',
    fullName: 'Aarav Rao',
    usn: '1MS26MC001',
    email: 'aarav@example.com',
    createdAt: '2026-12-08T10:00:00.000Z',
  },
  {
    id: 2,
    eventId: 'event-01',
    eventTitle: 'Code & Style Clash',
    fullName: 'Priya <Nair>',
    usn: '1MS26MC002',
    email: 'priya@example.com',
    createdAt: '2026-12-08T10:05:00.000Z',
  },
];

test('buildEventWishEmail personalizes event wishes and escapes HTML', () => {
  const email = buildEventWishEmail({
    participantName: 'Priya <Nair>',
    usn: '1MS26MC002',
    event: SAMPLE_EVENT,
  });

  assert.match(email.subject, /Good Luck for Code & Style Clash/);
  assert.match(email.text, /best of luck for Code & Style Clash/i);
  assert.match(email.text, /have a nice day/i);
  assert.match(email.text, /Ankuram Association/);
  assert.match(email.html, /Priya &lt;Nair&gt;/);
  assert.doesNotMatch(email.html, /Priya <Nair>/);
});

test('sendRegistrationWishEmail delivers personalized wish message via transporter', async () => {
  const transport = nodemailer.createTransport({ jsonTransport: true });
  const result = await sendRegistrationWishEmail(
    SAMPLE_RECORDS[0],
    SAMPLE_EVENT,
    transport
  );

  assert.equal(result.status, 'sent');
  assert.match(result.notice, /aarav@example\.com/);
});

test('sendEventParticipantsWishEmails dispatches wishes to all participants of that event', async () => {
  const sentMessages: Array<{ to: string; subject: string; text: string }> = [];
  const captureTransport = nodemailer.createTransport({
    name: 'capture',
    version: '1.0.0',
    send(mail, callback) {
      const data = mail.data;
      sentMessages.push({
        to: String(data.to),
        subject: String(data.subject),
        text: String(data.text),
      });
      callback(null, {
        envelope: mail.message.getEnvelope(),
        messageId: `<test-${sentMessages.length}@mustech2026.local>`,
      });
    },
  });

  const summary = await sendEventParticipantsWishEmails(
    SAMPLE_EVENT,
    SAMPLE_RECORDS,
    captureTransport
  );

  assert.equal(summary.status, 'sent');
  assert.equal(summary.totalRecipients, 2);
  assert.equal(summary.sentCount, 2);
  assert.equal(summary.failedCount, 0);
  assert.deepEqual(
    sentMessages.map((m) => m.to),
    ['aarav@example.com', 'priya@example.com']
  );
  for (const msg of sentMessages) {
    assert.match(msg.subject, /Code & Style Clash/);
    assert.match(msg.text, /best of luck for Code & Style Clash/i);
    assert.match(msg.text, /have a nice day/i);
  }
});
