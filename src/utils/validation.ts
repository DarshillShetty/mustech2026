import type { RegistrationRecord, UsnRuleConfig } from '../types/fest';

export interface RegistrationInput {
  fullName: string;
  usn: string;
  email: string;
}

export interface RegistrationValidationResult {
  valid: boolean;
  errors: {
    fullName?: string;
    usn?: string;
    email?: string;
  };
  normalized: {
    fullName: string;
    usn: string;
    email: string;
  };
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeUsn(raw: string): string {
  return raw.trim().toUpperCase();
}

export function isSafeRegexPattern(pattern: string): boolean {
  if (!pattern || pattern.length > 160) {
    return false;
  }
  // Reject nested quantifiers that can cause catastrophic backtracking
  if (/(\+|\*|\{[^}]+\})\s*\)(\+|\*|\{)/.test(pattern)) {
    return false;
  }
  try {
    new RegExp(pattern);
    return true;
  } catch {
    return false;
  }
}

export function validateRegistrationInput(
  input: RegistrationInput,
  usnRule: UsnRuleConfig
): RegistrationValidationResult {
  const fullName = input.fullName.trim().replace(/\s+/g, ' ');
  const usn = normalizeUsn(input.usn);
  const email = input.email.trim().toLowerCase();

  const errors: RegistrationValidationResult['errors'] = {};

  if (!fullName) {
    errors.fullName = 'Full name is required.';
  } else if (fullName.length < 2 || fullName.length > 80) {
    errors.fullName = 'Full name must be between 2 and 80 characters.';
  }

  if (!usn) {
    errors.usn = 'USN number is required.';
  } else {
    let usnRegex: RegExp;
    if (isSafeRegexPattern(usnRule.pattern)) {
      usnRegex = new RegExp(usnRule.pattern, 'i');
    } else {
      usnRegex = /^[A-Z0-9]{4,20}$/;
    }

    if (!usnRegex.test(usn)) {
      errors.usn = usnRule.hint || 'Enter a valid USN matching the organizer rule.';
    }
  }

  if (!email) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_REGEX.test(email) || email.length > 120) {
    errors.email = 'Enter a valid email address.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    normalized: { fullName, usn, email },
  };
}

export function formatCsvField(value: string | number): string {
  const str = String(value ?? '');
  // Neutralize spreadsheet formula prefixes
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  const escaped = neutralized.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function buildRegistrationsCsv(records: RegistrationRecord[]): string {
  const headers = [
    'Registration ID',
    'Event ID',
    'Event Title',
    'Full Name',
    'USN',
    'Email Address',
    'Registered At',
  ];

  const rows = records.map((rec) =>
    [
      formatCsvField(rec.id),
      formatCsvField(rec.eventId),
      formatCsvField(rec.eventTitle),
      formatCsvField(rec.fullName),
      formatCsvField(rec.usn),
      formatCsvField(rec.email),
      formatCsvField(rec.createdAt),
    ].join(',')
  );

  return [headers.map(formatCsvField).join(','), ...rows].join('\r\n');
}
