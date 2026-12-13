import { beforeEach, describe, expect, it } from 'vitest';
import { bearer, createTestContext, type TestContext } from './helpers.js';

const account = { name: 'Asha Rao', email: 'asha@example.com', password: 'password123' };

let ctx: TestContext;
beforeEach(() => {
  ctx = createTestContext();
});

describe('POST /api/auth/register', () => {
  it('creates a user and returns a token without exposing the password', async () => {
    const res = await ctx.api.post('/api/auth/register').send(account);

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toEqual({
      id: expect.any(Number),
      name: 'Asha Rao',
      email: 'asha@example.com',
      role: 'user',
    });
  });

  it('stores a hash, never the plain password', async () => {
    await ctx.api.post('/api/auth/register').send(account);

    const row = ctx.db.prepare('SELECT password_hash FROM users').get() as { password_hash: string };
    expect(row.password_hash).not.toContain(account.password);
  });

  it('rejects an email that is already registered, ignoring case', async () => {
    await ctx.api.post('/api/auth/register').send(account);
    const res = await ctx.api
      .post('/api/auth/register')
      .send({ ...account, email: 'ASHA@example.com' });

    expect(res.status).toBe(409);
    expect(res.body.error.message).toMatch(/already registered/i);
  });

  it.each([
    ['a missing name', { name: '' }],
    ['a malformed email', { email: 'not-an-email' }],
    ['a short password', { password: 'short' }],
    ['a password bcrypt would truncate', { password: 'x'.repeat(73) }],
  ])('rejects %s', async (_label, override) => {
    const res = await ctx.api.post('/api/auth/register').send({ ...account, ...override });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('ignores an attempt to self-assign the admin role', async () => {
    const res = await ctx.api.post('/api/auth/register').send({ ...account, role: 'admin' });

    expect(res.body.user.role).toBe('user');
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await ctx.api.post('/api/auth/register').send(account);
  });

  it('returns a token for valid credentials', async () => {
    const res = await ctx.api
      .post('/api/auth/login')
      .send({ email: account.email, password: account.password });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
  });

  it.each([
    ['a wrong password', { email: account.email, password: 'wrong-password' }],
    ['an unknown email', { email: 'nobody@example.com', password: account.password }],
  ])('rejects %s with the same message', async (_label, credentials) => {
    const res = await ctx.api.post('/api/auth/login').send(credentials);

    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe('Invalid email or password');
  });
});

describe('protected routes', () => {
  it.each([
    ['no token', {}],
    ['a forged token', bearer('not.a.token')],
  ])('respond 401 with %s', async (_label, headers) => {
    const res = await ctx.api.get('/api/events').set(headers);

    expect(res.status).toBe(401);
  });
});

describe('request handling', () => {
  it('reports malformed JSON as a client error', async () => {
    const res = await ctx.api
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{bad json');

    expect(res.status).toBe(400);
  });

  it('returns a JSON 404 for unknown API routes', async () => {
    const res = await ctx.api.get('/api/nope');

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
