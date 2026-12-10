import type {
  EmailConfigView,
  EventItem,
  FestSettings,
  RegistrationConfirmation,
  RegistrationRecord,
  SendWishesResult,
} from '../types/fest';

export class ApiError extends Error {
  status: number;
  code?: string;
  fieldErrors?: Record<string, string>;

  constructor(
    message: string,
    status: number,
    code?: string,
    fieldErrors?: Record<string, string>
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    throw new ApiError(
      typeof data.error === 'string' ? data.error : 'Request failed.',
      res.status,
      typeof data.code === 'string' ? data.code : undefined,
      typeof data.fieldErrors === 'object' && data.fieldErrors !== null
        ? (data.fieldErrors as Record<string, string>)
        : undefined
    );
  }
  return data as T;
}

export async function fetchFestData(): Promise<{
  events: EventItem[];
  settings: FestSettings;
}> {
  const res = await fetch('/api/events');
  return parseJsonResponse(res);
}

export async function submitRegistration(payload: {
  eventId: string;
  fullName: string;
  usn: string;
  email: string;
}): Promise<RegistrationConfirmation> {
  const res = await fetch('/api/registrations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse(res);
}

export async function fetchAdminStatus(): Promise<{
  adminId: string;
  configured: boolean;
  envConfigured: boolean;
}> {
  const res = await fetch('/api/admin/status');
  return parseJsonResponse(res);
}

export async function bootstrapAdminPasscode(
  adminId: string,
  passcode: string
): Promise<{ token: string; adminId: string }> {
  const res = await fetch('/api/admin/bootstrap', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ adminId, passcode }),
  });
  return parseJsonResponse(res);
}

export async function loginAdmin(
  adminId: string,
  passcode: string
): Promise<{ token: string; adminId: string }> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ adminId, passcode }),
  });
  return parseJsonResponse(res);
}

export async function fetchAdminOverview(token: string): Promise<{
  events: EventItem[];
  registrations: RegistrationRecord[];
  settings: FestSettings;
  stats: {
    totalRegistrations: number;
    totalSlots: number;
    openEventsCount: number;
    totalEvents: number;
  };
}> {
  const res = await fetch('/api/admin/overview', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonResponse(res);
}

export async function deleteAdminRegistration(
  token: string,
  id: number
): Promise<{ ok: boolean; deletedId: number }> {
  const res = await fetch(`/api/admin/registrations/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonResponse(res);
}

export interface EventEditorPayload {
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

export async function createAdminEvent(
  token: string,
  payload: EventEditorPayload
): Promise<{ event: EventItem }> {
  const res = await fetch('/api/admin/events', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse(res);
}

export async function updateAdminEvent(
  token: string,
  eventId: string,
  payload: EventEditorPayload
): Promise<{ event: EventItem }> {
  const res = await fetch(`/api/admin/events/${encodeURIComponent(eventId)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse(res);
}

export async function deleteAdminEvent(
  token: string,
  eventId: string
): Promise<{ ok: boolean; deletedId: string }> {
  const res = await fetch(`/api/admin/events/${encodeURIComponent(eventId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonResponse(res);
}

export async function updateAdminSettings(
  token: string,
  settings: FestSettings
): Promise<{ settings: FestSettings }> {
  const res = await fetch('/api/admin/settings', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(settings),
  });
  return parseJsonResponse(res);
}

export async function downloadRegistrationsCsv(
  token: string,
  filters?: { search?: string; eventId?: string }
): Promise<void> {
  const params = new URLSearchParams();
  if (filters?.search) params.set('search', filters.search);
  if (filters?.eventId && filters.eventId !== 'all') {
    params.set('eventId', filters.eventId);
  }
  const qs = params.toString();
  const res = await fetch(
    `/api/admin/registrations/export${qs ? `?${qs}` : ''}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  if (!res.ok) {
    throw new ApiError('Failed to export CSV.', res.status);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'mustech-2026-registrations.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function fetchAdminEmailConfig(
  token: string
): Promise<EmailConfigView> {
  const res = await fetch('/api/admin/email-config', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonResponse(res);
}

export async function updateAdminEmailConfig(
  token: string,
  payload: {
    host: string;
    port: number;
    secure: boolean;
    user: string;
    pass?: string;
    fromName: string;
    fromEmail: string;
  }
): Promise<EmailConfigView> {
  const res = await fetch('/api/admin/email-config', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse(res);
}

export async function sendTestAdminEmail(
  token: string,
  toEmail: string
): Promise<{ ok: boolean; message: string }> {
  const res = await fetch('/api/admin/email-config/test', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ toEmail }),
  });
  return parseJsonResponse(res);
}

export async function sendAdminEventWishes(
  token: string,
  eventId: string
): Promise<SendWishesResult> {
  const res = await fetch(
    `/api/admin/events/${encodeURIComponent(eventId)}/send-wishes`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  return parseJsonResponse(res);
}
