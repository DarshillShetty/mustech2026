import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRegistrationsCsv,
  formatCsvField,
  isSafeRegexPattern,
  normalizeUsn,
  validateRegistrationInput,
} from './validation';

const DEFAULT_RULE = {
  pattern: '^[A-Z0-9]{4,20}$',
  hint: 'USN must be 4 to 20 alphanumeric characters.',
};

test('normalizeUsn trims whitespace and uppercases characters', () => {
  assert.equal(normalizeUsn('  1ms26mc001 '), '1MS26MC001');
});

test('validateRegistrationInput rejects empty fields', () => {
  const result = validateRegistrationInput(
    { fullName: '  ', usn: '', email: '' },
    DEFAULT_RULE
  );
  assert.equal(result.valid, false);
  assert.ok(result.errors.fullName);
  assert.ok(result.errors.usn);
  assert.ok(result.errors.email);
});

test('validateRegistrationInput validates email and configurable USN rule', () => {
  const customRule = {
    pattern: '^[1-4][A-Z]{2}[0-9]{2}[A-Z]{2,3}[0-9]{3}$',
    hint: 'Use standard format like 1MS26MC001.',
  };

  const invalid = validateRegistrationInput(
    { fullName: 'Aarav Rao', usn: 'BAD!', email: 'not-an-email' },
    customRule
  );
  assert.equal(invalid.valid, false);
  assert.equal(invalid.errors.usn, customRule.hint);
  assert.ok(invalid.errors.email);

  const valid = validateRegistrationInput(
    { fullName: '  Aarav   Rao ', usn: ' 1ms26mc007 ', email: 'Aarav@Example.COM ' },
    customRule
  );
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.normalized, {
    fullName: 'Aarav Rao',
    usn: '1MS26MC007',
    email: 'aarav@example.com',
  });
});

test('isSafeRegexPattern rejects malformed or catastrophic regex patterns', () => {
  assert.equal(isSafeRegexPattern('^[A-Z0-9]{4,20}$'), true);
  assert.equal(isSafeRegexPattern('([a-z]+)+$'), false);
  assert.equal(isSafeRegexPattern('['), false);
});

test('formatCsvField escapes quotes and neutralizes formula prefixes', () => {
  assert.equal(formatCsvField('=CMD()'), `"'=CMD()"`);
  assert.equal(formatCsvField('Hello "World"'), `'"Hello ""World"""'`.slice(1, -1));
  assert.equal(formatCsvField('Hello "World"'), '"Hello ""World"""');
});

test('buildRegistrationsCsv formats header and rows cleanly', () => {
  const csv = buildRegistrationsCsv([
    {
      id: 1,
      eventId: 'event-01',
      eventTitle: 'Event 01',
      fullName: 'Priya Nair',
      usn: '1MS26MC012',
      email: 'priya@example.com',
      createdAt: '2026-12-06T10:00:00.000Z',
    },
  ]);

  const lines = csv.split('\r\n');
  assert.equal(lines.length, 2);
  assert.match(lines[0], /"Registration ID","Event ID","Event Title"/);
  assert.match(lines[1], /"1","event-01","Event 01","Priya Nair","1MS26MC012"/);
});
