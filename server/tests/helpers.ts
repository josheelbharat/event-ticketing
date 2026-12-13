import request from 'supertest';
import { createApp } from '../src/app.js';
import { openDatabase } from '../src/db.js';

export const NOW = new Date('2030-01-15T12:00:00.000Z');

/** A fresh app on an isolated database, with a clock the test can move. */
export function createTestContext() {
  const db = openDatabase(':memory:');
  let now = NOW;
  const app = createApp({ db, jwtSecret: 'test-secret', hashRounds: 4, clock: () => now });

  return {
    app,
    db,
    api: request(app),
    setNow(date: Date) {
      now = date;
    },
  };
}

export type TestContext = ReturnType<typeof createTestContext>;

let userCounter = 0;

export async function registerUser(ctx: TestContext) {
  userCounter += 1;
  const res = await ctx.api.post('/api/auth/register').send({
    name: `User ${userCounter}`,
    email: `user${userCounter}@example.com`,
    password: 'password123',
  });
  return { token: res.body.token as string, id: res.body.user.id as number };
}

/** Admins are never self-registered, so tests promote a user directly. */
export async function registerAdmin(ctx: TestContext) {
  const user = await registerUser(ctx);
  ctx.db.prepare("UPDATE users SET role = 'admin' WHERE id = ?").run(user.id);
  return user;
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

export function eventPayload(overrides: Record<string, unknown> = {}) {
  return {
    code: 'ROCK-01',
    name: 'Rock Night',
    venue: 'City Arena',
    category: 'concert',
    startsAt: '2030-03-01T18:30:00.000Z',
    ticketPrice: 499.5,
    seatsAvailable: 100,
    ...overrides,
  };
}
