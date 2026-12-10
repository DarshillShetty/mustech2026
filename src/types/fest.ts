export interface EventItem {
  id: string;
  orderIndex: number;
  title: string;
  category: string;
  description: string;
  rules: string[];
  slotLimit: number;
  registeredCount: number;
  isOpen: boolean;
  scheduleNote: string;
  venueNote: string;
  feeNote: string;
  prizeNote: string;
  updatedAt: string;
}

export interface RegistrationRecord {
  id: number;
  eventId: string;
  eventTitle: string;
  fullName: string;
  usn: string;
  email: string;
  createdAt: string;
}

export interface UsnRuleConfig {
  pattern: string;
  hint: string;
}

export interface OrganizerContactSettings {
  mcaDepartmentName: string;
  mcaLocationNote: string;
  mcaEmail: string;
  mcaPhoneNote: string;
  meeseeName: string;
  meeseeInstagram: string;
  meeseeEmail: string;
  meeseeNote: string;
}

export interface FestSettings extends OrganizerContactSettings {
  usnPattern: string;
  usnHint: string;
}

export interface RegistrationConfirmation {
  registration: RegistrationRecord;
  message: string;
  emailStatus?: 'sent' | 'not_configured' | 'failed';
  emailNotice?: string;
}

export interface EmailConfigView {
  source: 'env' | 'db' | 'none';
  configured: boolean;
  envControlled: boolean;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  fromName: string;
  fromEmail: string;
  hasStoredPass: boolean;
}

export interface SendWishesResult {
  status: 'sent' | 'not_configured' | 'failed';
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  failedEmails: string[];
  message: string;
}
