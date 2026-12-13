import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { openDatabase } from '../src/db.js';
import { seedDatabase } from '../src/seeding.js';
import { NOW } from './helpers.js';

const admin = { adminEmail: 'boss@example.com', adminPassword: 'super-secret-1' };
const folders: string[] = [];
const tempFolder = () => {
  const folder = mkdtempSync(join(tmpdir(), 'tickets-'));
  folders.push(folder);
  return folder;
};
afterEach(() => folders.splice(0).forEach((f) => rmSync(f, { recursive: true, force: true })));

describe('loadConfig', () => {
  it('has working defaults for local development', () => {
    expect(loadConfig({})).toMatchObject({ port: 4000, dbFile: 'data/tickets.db' });
  });

  it('refuses to run in production without a strong JWT secret', () => {
    expect(() => loadConfig({ NODE_ENV: 'production' })).toThrow(/JWT_SECRET/);
    expect(() => loadConfig({ NODE_ENV: 'production', JWT_SECRET: 'short' })).toThrow(/JWT_SECRET/);
  });

  it('requires an explicit admin password in production', () => {
    const env = { NODE_ENV: 'production', JWT_SECRET: 'x'.repeat(32) };

    expect(loadConfig(env).adminPassword).toBeUndefined();
  });
});

describe('seedDatabase', () => {
  it('creates a working admin and sample events, once', async () => {
    const db = openDatabase(':memory:');
    await seedDatabase(db, { ...admin, now: NOW });
    await seedDatabase(db, { ...admin, now: NOW });
    const api = request(createApp({ db, jwtSecret: 's', clock: () => NOW }));

    const login = await api
      .post('/api/auth/login')
      .send({ email: admin.adminEmail, password: admin.adminPassword });
    expect(login.body.user.role).toBe('admin');

    const res = await api
      .get('/api/events/search')
      .query({ includePast: 'true' })
      .set('Authorization', `Bearer ${login.body.token}`);
    const events: { code: string; seatsAvailable: number; startsAt: string }[] = res.body.events;
    expect(events).toHaveLength(8);
    expect(events.some((e) => e.seatsAvailable === 0)).toBe(true);
    expect(events.some((e) => new Date(e.startsAt) < NOW)).toBe(true);
  });
});

describe('persistence', () => {
  it('keeps data after the database is closed and reopened', async () => {
    const file = join(tempFolder(), 'nested', 'tickets.db');
    const first = openDatabase(file);
    await seedDatabase(first, { ...admin, now: NOW });
    first.close();

    const count = openDatabase(file).prepare('SELECT COUNT(*) AS n FROM events').get();

    expect(count).toEqual({ n: 8 });
  });
});
