import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import initSqlJs, { type Database, type SqlValue } from 'sql.js';
import type {
  EventItem,
  FestSettings,
  RegistrationRecord,
} from '../../src/types/fest';

// DATA_DIR lets managed hosts mount a persistent volume (e.g. /var/data on
// Render/Fly/Railway). Falls back to ./data for local development.
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'mustech2026.sqlite');

let dbInstance: Database | null = null;

function persistDatabase(): void {
  if (!dbInstance) return;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const data = dbInstance.export();
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, Buffer.from(data));
  fs.renameSync(tmpPath, DB_PATH);
}

function queryAll<T = Record<string, SqlValue>>(
  db: Database,
  sql: string,
  params: SqlValue[] = []
): T[] {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows: T[] = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject() as T);
  }
  stmt.free();
  return rows;
}

function queryOne<T = Record<string, SqlValue>>(
  db: Database,
  sql: string,
  params: SqlValue[] = []
): T | null {
  const rows = queryAll<T>(db, sql, params);
  return rows.length > 0 ? rows[0] : null;
}

function seedInitialData(db: Database): void {
  const countRow = queryOne<{ count: number }>(
    db,
    'SELECT COUNT(*) as count FROM events'
  );

  if (!countRow || countRow.count === 0) {
    const now = new Date().toISOString();
    const defaultEvents = [
      {
        id: 'event-01',
        orderIndex: 1,
        title: 'Event 01 — Organizer Event Slot',
        category: 'To be announced',
        description: '',
        rules: [
          'Event rules can be updated anytime from the Admin Panel.',
          'Each participant USN is limited to one event (1 USN = 1 Event).',
        ],
        slotLimit: 50,
      },
      {
        id: 'event-02',
        orderIndex: 2,
        title: 'Event 02 — Organizer Event Slot',
        category: 'To be announced',
        description: '',
        rules: [
          'Event rules can be updated anytime from the Admin Panel.',
          'Each participant USN is limited to one event (1 USN = 1 Event).',
        ],
        slotLimit: 50,
      },
      {
        id: 'event-03',
        orderIndex: 3,
        title: 'Event 03 — Organizer Event Slot',
        category: 'To be announced',
        description: '',
        rules: [
          'Event rules can be updated anytime from the Admin Panel.',
          'Each participant USN is limited to one event (1 USN = 1 Event).',
        ],
        slotLimit: 50,
      },
      {
        id: 'event-04',
        orderIndex: 4,
        title: 'Event 04 — Organizer Event Slot',
        category: 'To be announced',
        description: '',
        rules: [
          'Event rules can be updated anytime from the Admin Panel.',
          'Each participant USN is limited to one event (1 USN = 1 Event).',
        ],
        slotLimit: 50,
      },
      {
        id: 'event-05',
        orderIndex: 5,
        title: 'Event 05 — Organizer Event Slot',
        category: 'To be announced',
        description: '',
        rules: [
          'Event rules can be updated anytime from the Admin Panel.',
          'Each participant USN is limited to one event (1 USN = 1 Event).',
        ],
        slotLimit: 50,
      },
    ];

    for (const ev of defaultEvents) {
      db.run(
        `INSERT INTO events (
          id, order_index, title, category, description, rules_json,
          slot_limit, is_open, schedule_note, venue_note, fee_note, prize_note, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?)`,
        [
          ev.id,
          ev.orderIndex,
          ev.title,
          ev.category,
          ev.description,
          JSON.stringify(ev.rules),
          ev.slotLimit,
          'Date & timing to be announced',
          'Venue to be announced',
          'Fee details to be announced',
          'Prizes to be announced',
          now,
        ]
      );
    }
  }

  const defaultSettings: Record<string, string> = {
    usn_pattern: '^[A-Z0-9]{4,20}$',
    usn_hint: 'Enter your University Seat Number (4–20 alphanumeric characters).',
    mca_department_name: 'Department of MCA',
    mca_location_note: 'Department contact address & desk details can be added by organizers.',
    mca_email: '',
    mca_phone_note: 'Official department coordinator contact pending announcement.',
    meesee_name: 'Meesee Gang',
    meesee_instagram: '@meesee_gang_09',
    meesee_email: '',
    meesee_note: 'Student organizing collective for MUSTECH 2026.',
  };

  for (const [key, value] of Object.entries(defaultSettings)) {
    db.run(
      'INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)',
      [key, value]
    );
  }
}

export async function initDatabase(): Promise<Database> {
  if (dbInstance) return dbInstance;

  const SQL = await initSqlJs({
    locateFile: (file) =>
      path.resolve(process.cwd(), 'node_modules/sql.js/dist', file),
  });

  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    dbInstance = new SQL.Database(fileBuffer);
  } else {
    dbInstance = new SQL.Database();
  }

  dbInstance.run('PRAGMA foreign_keys = ON;');

  dbInstance.run(`
    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      order_index INTEGER NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      rules_json TEXT NOT NULL,
      slot_limit INTEGER NOT NULL,
      is_open INTEGER NOT NULL DEFAULT 1,
      schedule_note TEXT NOT NULL,
      venue_note TEXT NOT NULL,
      fee_note TEXT NOT NULL,
      prize_note TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  dbInstance.run(`
    CREATE TABLE IF NOT EXISTS registrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id TEXT NOT NULL,
      full_name TEXT NOT NULL,
      usn TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
    );
  `);

  dbInstance.run(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  dbInstance.run(`
    CREATE TABLE IF NOT EXISTS admin_auth (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      admin_id TEXT NOT NULL,
      passcode_hash TEXT NOT NULL,
      salt TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  seedInitialData(dbInstance);
  persistDatabase();

  return dbInstance;
}

export function getDb(): Database {
  if (!dbInstance) {
    throw new Error('Database has not been initialized yet.');
  }
  return dbInstance;
}

export function getAllEvents(): EventItem[] {
  const db = getDb();
  const rows = queryAll<{
    id: string;
    order_index: number;
    title: string;
    category: string;
    description: string;
    rules_json: string;
    slot_limit: number;
    registered_count: number;
    is_open: number;
    schedule_note: string;
    venue_note: string;
    fee_note: string;
    prize_note: string;
    updated_at: string;
  }>(
    db,
    `SELECT
      e.id,
      e.order_index,
      e.title,
      e.category,
      e.description,
      e.rules_json,
      e.slot_limit,
      COUNT(r.id) as registered_count,
      e.is_open,
      e.schedule_note,
      e.venue_note,
      e.fee_note,
      e.prize_note,
      e.updated_at
    FROM events e
    LEFT JOIN registrations r ON r.event_id = e.id
    GROUP BY e.id
    ORDER BY e.order_index ASC`
  );

  return rows.map((row) => {
    let rules: string[] = [];
    try {
      const parsed = JSON.parse(row.rules_json);
      if (Array.isArray(parsed)) {
        rules = parsed.map((item) => String(item));
      }
    } catch {
      rules = [];
    }

    return {
      id: row.id,
      orderIndex: Number(row.order_index),
      title: row.title,
      category: row.category,
      description: row.description,
      rules,
      slotLimit: Number(row.slot_limit),
      registeredCount: Number(row.registered_count),
      isOpen: Number(row.is_open) === 1,
      scheduleNote: row.schedule_note,
      venueNote: row.venue_note,
      feeNote: row.fee_note,
      prizeNote: row.prize_note,
      updatedAt: row.updated_at,
    };
  });
}

export function getEventById(eventId: string): EventItem | null {
  const events = getAllEvents();
  return events.find((ev) => ev.id === eventId) ?? null;
}

export function getFestSettings(): FestSettings {
  const db = getDb();
  const rows = queryAll<{ key: string; value: string }>(
    db,
    'SELECT key, value FROM settings'
  );
  const map = new Map(rows.map((r) => [r.key, r.value]));

  return {
    usnPattern: map.get('usn_pattern') ?? '^[A-Z0-9]{4,20}$',
    usnHint:
      map.get('usn_hint') ??
      'Enter your University Seat Number (4–20 alphanumeric characters).',
    mcaDepartmentName: map.get('mca_department_name') ?? 'Department of MCA',
    mcaLocationNote:
      map.get('mca_location_note') ??
      'Department contact address & desk details can be added by organizers.',
    mcaEmail: map.get('mca_email') ?? '',
    mcaPhoneNote:
      map.get('mca_phone_note') ??
      'Official department coordinator contact pending announcement.',
    meeseeName: map.get('meesee_name') ?? 'Meesee Gang',
    meeseeInstagram: map.get('meesee_instagram') ?? '@meesee_gang_09',
    meeseeEmail: map.get('meesee_email') ?? '',
    meeseeNote:
      map.get('meesee_note') ?? 'Student organizing collective for MUSTECH 2026.',
  };
}

export function updateFestSettings(next: FestSettings): FestSettings {
  const db = getDb();
  const pairs: Array<[string, string]> = [
    ['usn_pattern', next.usnPattern],
    ['usn_hint', next.usnHint],
    ['mca_department_name', next.mcaDepartmentName],
    ['mca_location_note', next.mcaLocationNote],
    ['mca_email', next.mcaEmail],
    ['mca_phone_note', next.mcaPhoneNote],
    ['meesee_name', next.meeseeName],
    ['meesee_instagram', next.meeseeInstagram],
    ['meesee_email', next.meeseeEmail],
    ['meesee_note', next.meeseeNote],
  ];

  for (const [key, value] of pairs) {
    db.run(
      'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      [key, value]
    );
  }
  persistDatabase();
  return getFestSettings();
}

export function findRegistrationByUsn(
  usn: string
): (RegistrationRecord & { eventTitle: string }) | null {
  const db = getDb();
  const row = queryOne<{
    id: number;
    event_id: string;
    event_title: string;
    full_name: string;
    usn: string;
    email: string;
    created_at: string;
  }>(
    db,
    `SELECT
      r.id,
      r.event_id,
      e.title as event_title,
      r.full_name,
      r.usn,
      r.email,
      r.created_at
    FROM registrations r
    JOIN events e ON e.id = r.event_id
    WHERE r.usn = ?`,
    [usn]
  );

  if (!row) return null;
  return {
    id: Number(row.id),
    eventId: row.event_id,
    eventTitle: row.event_title,
    fullName: row.full_name,
    usn: row.usn,
    email: row.email,
    createdAt: row.created_at,
  };
}

export function createRegistration(input: {
  eventId: string;
  fullName: string;
  usn: string;
  email: string;
}): RegistrationRecord {
  const db = getDb();
  const now = new Date().toISOString();

  db.run(
    'INSERT INTO registrations (event_id, full_name, usn, email, created_at) VALUES (?, ?, ?, ?, ?)',
    [input.eventId, input.fullName, input.usn, input.email, now]
  );

  const inserted = findRegistrationByUsn(input.usn);
  persistDatabase();

  if (!inserted) {
    throw new Error('Failed to load newly inserted registration.');
  }
  return inserted;
}

export function listRegistrations(filters?: {
  search?: string;
  eventId?: string;
}): RegistrationRecord[] {
  const db = getDb();
  const clauses: string[] = [];
  const params: SqlValue[] = [];

  if (filters?.eventId && filters.eventId !== 'all') {
    clauses.push('r.event_id = ?');
    params.push(filters.eventId);
  }

  if (filters?.search && filters.search.trim()) {
    const like = `%${filters.search.trim().toLowerCase()}%`;
    clauses.push(
      '(LOWER(r.full_name) LIKE ? OR LOWER(r.usn) LIKE ? OR LOWER(r.email) LIKE ? OR LOWER(e.title) LIKE ?)'
    );
    params.push(like, like, like, like);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = queryAll<{
    id: number;
    event_id: string;
    event_title: string;
    full_name: string;
    usn: string;
    email: string;
    created_at: string;
  }>(
    db,
    `SELECT
      r.id,
      r.event_id,
      e.title as event_title,
      r.full_name,
      r.usn,
      r.email,
      r.created_at
    FROM registrations r
    JOIN events e ON e.id = r.event_id
    ${whereSql}
    ORDER BY r.created_at DESC, r.id DESC`,
    params
  );

  return rows.map((row) => ({
    id: Number(row.id),
    eventId: row.event_id,
    eventTitle: row.event_title,
    fullName: row.full_name,
    usn: row.usn,
    email: row.email,
    createdAt: row.created_at,
  }));
}

export function deleteRegistrationById(id: number): boolean {
  const db = getDb();
  const existing = queryOne<{ id: number }>(
    db,
    'SELECT id FROM registrations WHERE id = ?',
    [id]
  );
  if (!existing) return false;

  db.run('DELETE FROM registrations WHERE id = ?', [id]);
  persistDatabase();
  return true;
}

export function updateEventById(
  eventId: string,
  payload: {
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
): EventItem | null {
  const db = getDb();
  const existing = getEventById(eventId);
  if (!existing) return null;

  const now = new Date().toISOString();
  db.run(
    `UPDATE events
     SET title = ?,
         category = ?,
         description = ?,
         rules_json = ?,
         slot_limit = ?,
         is_open = ?,
         schedule_note = ?,
         venue_note = ?,
         fee_note = ?,
         prize_note = ?,
         updated_at = ?
     WHERE id = ?`,
    [
      payload.title,
      payload.category,
      payload.description,
      JSON.stringify(payload.rules),
      payload.slotLimit,
      payload.isOpen ? 1 : 0,
      payload.scheduleNote,
      payload.venueNote,
      payload.feeNote,
      payload.prizeNote,
      now,
      eventId,
    ]
  );
  persistDatabase();
  return getEventById(eventId);
}

export function createEvent(payload: {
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
}): EventItem {
  const db = getDb();
  const maxRow = queryOne<{ max_order: number | null }>(
    db,
    'SELECT MAX(order_index) as max_order FROM events'
  );
  const nextOrder = Number(maxRow?.max_order ?? 0) + 1;
  const eventId = `event-${randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();

  db.run(
    `INSERT INTO events (
      id, order_index, title, category, description, rules_json,
      slot_limit, is_open, schedule_note, venue_note, fee_note, prize_note, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      eventId,
      nextOrder,
      payload.title,
      payload.category,
      payload.description,
      JSON.stringify(payload.rules),
      payload.slotLimit,
      payload.isOpen ? 1 : 0,
      payload.scheduleNote,
      payload.venueNote,
      payload.feeNote,
      payload.prizeNote,
      now,
    ]
  );

  persistDatabase();
  const created = getEventById(eventId);
  if (!created) {
    throw new Error('Failed to load newly created event.');
  }
  return created;
}

export function deleteEventById(eventId: string): boolean {
  const db = getDb();
  const existing = getEventById(eventId);
  if (!existing) return false;

  db.run('DELETE FROM events WHERE id = ?', [eventId]);

  const remaining = queryAll<{ id: string }>(
    db,
    'SELECT id FROM events ORDER BY order_index ASC, updated_at ASC'
  );
  remaining.forEach((row, index) => {
    db.run('UPDATE events SET order_index = ? WHERE id = ?', [
      index + 1,
      row.id,
    ]);
  });

  persistDatabase();
  return true;
}

export function getAdminAuthRecord(): {
  adminId: string;
  passcodeHash: string;
  salt: string;
} | null {
  const db = getDb();
  const row = queryOne<{
    admin_id: string;
    passcode_hash: string;
    salt: string;
  }>(db, 'SELECT admin_id, passcode_hash, salt FROM admin_auth WHERE id = 1');

  if (!row) return null;
  return {
    adminId: row.admin_id,
    passcodeHash: row.passcode_hash,
    salt: row.salt,
  };
}

export function saveInitialAdminAuth(
  adminId: string,
  passcodeHash: string,
  salt: string
): void {
  const db = getDb();
  const existing = getAdminAuthRecord();
  if (existing) {
    throw new Error('Admin credentials are already configured.');
  }
  const now = new Date().toISOString();
  db.run(
    'INSERT INTO admin_auth (id, admin_id, passcode_hash, salt, updated_at) VALUES (1, ?, ?, ?, ?)',
    [adminId, passcodeHash, salt, now]
  );
  persistDatabase();
}

export interface StoredSmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  fromName: string;
  fromEmail: string;
}

export function getStoredSmtpConfig(): StoredSmtpConfig {
  const db = getDb();
  const rows = queryAll<{ key: string; value: string }>(
    db,
    "SELECT key, value FROM settings WHERE key LIKE 'smtp_%'"
  );
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const rawPort = Number(map.get('smtp_port') ?? '465');

  return {
    host: map.get('smtp_host') ?? '',
    port: Number.isInteger(rawPort) && rawPort > 0 && rawPort <= 65535 ? rawPort : 465,
    secure: (map.get('smtp_secure') ?? 'true') === 'true',
    user: map.get('smtp_user') ?? '',
    pass: map.get('smtp_pass') ?? '',
    fromName: map.get('smtp_from_name') ?? 'MUSTECH 2026',
    fromEmail: map.get('smtp_from_email') ?? '',
  };
}

export function updateStoredSmtpConfig(next: {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass?: string;
  fromName: string;
  fromEmail: string;
}): StoredSmtpConfig {
  const db = getDb();
  const existing = getStoredSmtpConfig();
  const effectivePass =
    typeof next.pass === 'string' && next.pass.length > 0 ? next.pass : existing.pass;

  const pairs: Array<[string, string]> = [
    ['smtp_host', next.host],
    ['smtp_port', String(next.port)],
    ['smtp_secure', next.secure ? 'true' : 'false'],
    ['smtp_user', next.user],
    ['smtp_pass', effectivePass],
    ['smtp_from_name', next.fromName],
    ['smtp_from_email', next.fromEmail],
  ];

  for (const [key, value] of pairs) {
    db.run(
      'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      [key, value]
    );
  }
  persistDatabase();
  return getStoredSmtpConfig();
}

export function getRegistrationsByEventId(eventId: string): RegistrationRecord[] {
  return listRegistrations({ eventId });
}
