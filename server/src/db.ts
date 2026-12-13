import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import BetterSqlite3 from 'better-sqlite3';

export type Database = BetterSqlite3.Database;

/** Runs `work` atomically: it commits on return and rolls back on throw. */
export type Transaction = <T>(work: () => T) => T;

export const transactionOn =
  (db: Database): Transaction =>
  (work) =>
    db.transaction(work).immediate();

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin'))
  );

  CREATE TABLE IF NOT EXISTS events (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    code            TEXT NOT NULL COLLATE NOCASE,
    name            TEXT NOT NULL,
    venue           TEXT NOT NULL,
    category        TEXT NOT NULL,
    starts_at       INTEGER NOT NULL,          -- epoch milliseconds, UTC
    price_minor     INTEGER NOT NULL CHECK (price_minor >= 0),  -- paise, avoids float maths
    seats_available INTEGER NOT NULL CHECK (seats_available >= 0),
    deleted_at      INTEGER                    -- soft delete keeps booking history intact
  );

  -- Codes are unique among live events; a deleted event releases its code.
  CREATE UNIQUE INDEX IF NOT EXISTS events_live_code ON events (code) WHERE deleted_at IS NULL;
  CREATE INDEX IF NOT EXISTS events_starts_at ON events (starts_at);

  CREATE TABLE IF NOT EXISTS bookings (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER NOT NULL REFERENCES users (id),
    event_id    INTEGER NOT NULL REFERENCES events (id),
    tickets     INTEGER NOT NULL CHECK (tickets >= 1),
    total_minor INTEGER NOT NULL CHECK (total_minor >= 0),  -- price at booking time x tickets
    booked_at   INTEGER NOT NULL,
    status      TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled'))
  );
  CREATE INDEX IF NOT EXISTS bookings_user ON bookings (user_id, booked_at);
`;

/** Opens (creating if needed) the SQLite database and applies the schema. */
export function openDatabase(filename: string): Database {
  if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true });
  const db = new BetterSqlite3(filename);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(SCHEMA);
  return db;
}
