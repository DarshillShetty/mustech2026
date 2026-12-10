import nodemailer, { type Transporter } from 'nodemailer';
import type { EventItem, RegistrationRecord } from '../../src/types/fest';
import { getStoredSmtpConfig } from '../database/db';

export interface ResolvedSmtpConfig {
  source: 'env' | 'db' | 'none';
  configured: boolean;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  fromName: string;
  fromEmail: string;
}

export type EmailDeliveryStatus = 'sent' | 'not_configured' | 'failed';

export function resolveSmtpConfig(): ResolvedSmtpConfig {
  const envHost = (process.env.SMTP_HOST ?? '').trim();
  const envUser = (process.env.SMTP_USER ?? '').trim();
  const envPass = process.env.SMTP_PASS ?? '';

  if (envHost && envUser && envPass) {
    const rawPort = Number(process.env.SMTP_PORT ?? '465');
    const port = Number.isInteger(rawPort) && rawPort > 0 && rawPort <= 65535 ? rawPort : 465;
    const secure =
      process.env.SMTP_SECURE !== undefined
        ? process.env.SMTP_SECURE === 'true'
        : port === 465;

    return {
      source: 'env',
      configured: true,
      host: envHost,
      port,
      secure,
      user: envUser,
      pass: envPass,
      fromName: (process.env.SMTP_FROM_NAME ?? 'MUSTECH 2026').trim() || 'MUSTECH 2026',
      fromEmail: (process.env.SMTP_FROM_EMAIL ?? envUser).trim() || envUser,
    };
  }

  let stored = {
    host: '',
    port: 465,
    secure: true,
    user: '',
    pass: '',
    fromName: 'MUSTECH 2026',
    fromEmail: '',
  };
  try {
    stored = getStoredSmtpConfig();
  } catch {
    // Database may not be initialized in standalone unit tests
  }
  const configured = Boolean(stored.host && stored.user && stored.pass);

  return {
    source: configured ? 'db' : 'none',
    configured,
    host: stored.host,
    port: stored.port,
    secure: stored.secure,
    user: stored.user,
    pass: stored.pass,
    fromName: stored.fromName || 'MUSTECH 2026',
    fromEmail: stored.fromEmail || stored.user,
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildEventWishEmail(params: {
  participantName: string;
  usn: string;
  event: Pick<EventItem, 'title' | 'category' | 'scheduleNote' | 'venueNote'>;
}): { subject: string; text: string; html: string } {
  const { participantName, usn, event } = params;
  const subject = `Good Luck for ${event.title} — MUSTECH 2026`;

  const text = [
    `Hello ${participantName},`,
    '',
    `Thank you for registering for "${event.title}" (${event.category}) at MUSTECH 2026!`,
    `USN: ${usn}`,
    `Schedule: ${event.scheduleNote}`,
    `Venue: ${event.venueNote}`,
    '',
    `We are wishing you the very best of luck for ${event.title} — give it your best and have a nice day!`,
    '',
    'Warm regards,',
    'Department of MCA (Under the banner of Ankuram Association) & Meesee Gang',
    'MUSTECH 2026 — Style Meets Technology',
  ].join('\n');

  const safeName = escapeHtml(participantName);
  const safeUsn = escapeHtml(usn);
  const safeTitle = escapeHtml(event.title);
  const safeCategory = escapeHtml(event.category);
  const safeSchedule = escapeHtml(event.scheduleNote);
  const safeVenue = escapeHtml(event.venueNote);

  const html = `
<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background-color:#040712;color:#e2e8f0;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;margin:0 auto;background:#0a1124;border:1px solid #1e293b;border-radius:16px;overflow:hidden;">
      <tr>
        <td style="padding:24px 28px;background:linear-gradient(135deg,#082f49 0%,#1e1b4b 100%);border-bottom:1px solid #1e293b;">
          <p style="margin:0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#67e8f9;font-family:monospace;">MUSTECH 2026 · Style Meets Technology</p>
          <h1 style="margin:8px 0 0;font-size:22px;line-height:1.3;color:#ffffff;">You're Registered for ${safeTitle}</h1>
        </td>
      </tr>
      <tr>
        <td style="padding:26px 28px;font-size:14px;line-height:1.65;color:#cbd5e1;">
          <p style="margin:0 0 14px;">Hello <strong style="color:#ffffff;">${safeName}</strong>,</p>
          <p style="margin:0 0 18px;">
            Your registration for <strong style="color:#67e8f9;">${safeTitle}</strong> (${safeCategory}) at <strong>MUSTECH 2026</strong> is confirmed.
          </p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#050918;border:1px solid #1e293b;border-radius:12px;margin-bottom:18px;">
            <tr>
              <td style="padding:14px 16px;font-size:13px;line-height:1.6;">
                <div><span style="color:#94a3b8;">Participant:</span> <strong style="color:#ffffff;">${safeName}</strong></div>
                <div><span style="color:#94a3b8;">USN:</span> <strong style="color:#67e8f9;font-family:monospace;">${safeUsn}</strong></div>
                <div><span style="color:#94a3b8;">Schedule:</span> <span style="color:#e2e8f0;">${safeSchedule}</span></div>
                <div><span style="color:#94a3b8;">Venue:</span> <span style="color:#e2e8f0;">${safeVenue}</span></div>
              </td>
            </tr>
          </table>
          <p style="margin:0 0 18px;padding:14px 16px;border-left:3px solid #22d3ee;background:#071329;color:#e0f2fe;border-radius:8px;">
            <strong>Wishing you the very best of luck for ${safeTitle}</strong> — give it your best and <strong>have a nice day!</strong>
          </p>
          <p style="margin:0;font-size:12px;color:#94a3b8;">
            Hosted by the Department of MCA (Under the banner of Ankuram Association) &amp; Meesee Gang.
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`.trim();

  return { subject, text, html };
}

function createSmtpTransport(config: ResolvedSmtpConfig): Transporter {
  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.pass,
    },
    connectionTimeout: 7000,
    greetingTimeout: 7000,
    socketTimeout: 10000,
  });
}

export async function sendRegistrationWishEmail(
  registration: RegistrationRecord,
  event: EventItem,
  customTransporter?: Transporter
): Promise<{ status: EmailDeliveryStatus; notice: string }> {
  const config = resolveSmtpConfig();
  if (!customTransporter && !config.configured) {
    return {
      status: 'not_configured',
      notice:
        'Registration saved. Configure SMTP email settings in Admin or .env to send automatic confirmation emails.',
    };
  }

  try {
    const transporter = customTransporter ?? createSmtpTransport(config);
    const { subject, text, html } = buildEventWishEmail({
      participantName: registration.fullName,
      usn: registration.usn,
      event,
    });

    const fromHeader = config.fromEmail
      ? `"${config.fromName.replace(/"/g, '')}" <${config.fromEmail}>`
      : `"MUSTECH 2026" <noreply@mustech2026.local>`;

    await transporter.sendMail({
      from: fromHeader,
      to: registration.email,
      subject,
      text,
      html,
    });

    return {
      status: 'sent',
      notice: `Good luck confirmation email sent to ${registration.email}.`,
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'SMTP error';
    console.error('Failed to send registration wish email:', reason);
    return {
      status: 'failed',
      notice: `Registration saved, but email delivery failed (${reason}).`,
    };
  }
}

export async function sendEventParticipantsWishEmails(
  event: EventItem,
  participants: RegistrationRecord[],
  customTransporter?: Transporter
): Promise<{
  status: EmailDeliveryStatus;
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  failedEmails: string[];
  message: string;
}> {
  if (participants.length === 0) {
    return {
      status: 'sent',
      totalRecipients: 0,
      sentCount: 0,
      failedCount: 0,
      failedEmails: [],
      message: `No participants are registered for "${event.title}" yet.`,
    };
  }

  const config = resolveSmtpConfig();
  if (!customTransporter && !config.configured) {
    return {
      status: 'not_configured',
      totalRecipients: participants.length,
      sentCount: 0,
      failedCount: participants.length,
      failedEmails: participants.map((p) => p.email),
      message:
        'SMTP email is not configured yet. Add SMTP credentials in Admin Settings or .env first.',
    };
  }

  const transporter = customTransporter ?? createSmtpTransport(config);
  const fromHeader = config.fromEmail
    ? `"${config.fromName.replace(/"/g, '')}" <${config.fromEmail}>`
    : `"MUSTECH 2026" <noreply@mustech2026.local>`;

  let sentCount = 0;
  const failedEmails: string[] = [];

  for (const participant of participants) {
    try {
      const { subject, text, html } = buildEventWishEmail({
        participantName: participant.fullName,
        usn: participant.usn,
        event,
      });

      await transporter.sendMail({
        from: fromHeader,
        to: participant.email,
        subject,
        text,
        html,
      });
      sentCount += 1;
    } catch (err) {
      console.error(`Failed sending wish email to ${participant.email}:`, err);
      failedEmails.push(participant.email);
    }
  }

  const failedCount = failedEmails.length;
  const status: EmailDeliveryStatus =
    sentCount > 0 ? 'sent' : 'failed';

  return {
    status,
    totalRecipients: participants.length,
    sentCount,
    failedCount,
    failedEmails,
    message:
      failedCount === 0
        ? `Sent good-luck & have-a-nice-day emails to all ${sentCount} participant(s) in "${event.title}".`
        : `Sent to ${sentCount} participant(s), failed for ${failedCount} recipient(s).`,
  };
}

export async function sendTestWishEmail(
  toEmail: string,
  customTransporter?: Transporter
): Promise<{ ok: boolean; message: string }> {
  const config = resolveSmtpConfig();
  if (!customTransporter && !config.configured) {
    return {
      ok: false,
      message: 'Configure and save your SMTP host, username, and password/app password first.',
    };
  }

  try {
    const transporter = customTransporter ?? createSmtpTransport(config);
    const { subject, text, html } = buildEventWishEmail({
      participantName: 'MUSTECH Participant',
      usn: '1MS26MC000',
      event: {
        title: 'MUSTECH 2026 Showcase',
        category: 'Test Dispatch',
        scheduleNote: 'Fest Day · Main Schedule',
        venueNote: 'Department of MCA',
      },
    });

    const fromHeader = config.fromEmail
      ? `"${config.fromName.replace(/"/g, '')}" <${config.fromEmail}>`
      : `"MUSTECH 2026" <noreply@mustech2026.local>`;

    await transporter.sendMail({
      from: fromHeader,
      to: toEmail,
      subject: `[Test] ${subject}`,
      text,
      html,
    });

    return {
      ok: true,
      message: `Test good-luck email sent successfully to ${toEmail}.`,
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'SMTP connection failed';
    return {
      ok: false,
      message: `Test email failed: ${reason}`,
    };
  }
}
