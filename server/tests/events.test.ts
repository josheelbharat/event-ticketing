import { beforeEach, describe, expect, it } from 'vitest';
import {
  bearer,
  createTestContext,
  eventPayload,
  registerAdmin,
  registerUser,
  type TestContext,
} from './helpers.js';

let ctx: TestContext;
let admin: string;
let user: string;

beforeEach(async () => {
  ctx = createTestContext();
  admin = (await registerAdmin(ctx)).token;
  user = (await registerUser(ctx)).token;
});

const createEvent = (overrides: Record<string, unknown> = {}, token = admin) =>
  ctx.api.post('/api/events').set(bearer(token)).send(eventPayload(overrides));

const updateEvent = (id: number, changes: object, token = admin) =>
  ctx.api.put(`/api/events/${id}`).set(bearer(token)).send(changes);

describe('POST /api/events', () => {
  it('lets an admin create an event', async () => {
    const res = await createEvent();

    expect(res.status).toBe(201);
    expect(res.body.event).toEqual({ id: expect.any(Number), ...eventPayload() });
  });

  it('is forbidden for regular users', async () => {
    const res = await createEvent({}, user);

    expect(res.status).toBe(403);
  });

  it('rejects a duplicate event code, ignoring case', async () => {
    await createEvent();
    const res = await createEvent({ code: 'rock-01', name: 'Another' });

    expect(res.status).toBe(409);
    expect(res.body.error.message).toBe('An event with code ROCK-01 already exists');
  });

  it.each([
    ['a blank name', { name: '  ' }],
    ['an unknown category', { category: 'rave' }],
    ['a negative price', { ticketPrice: -1 }],
    ['a price with fractions of a paisa', { ticketPrice: 10.005 }],
    ['fractional seats', { seatsAvailable: 1.5 }],
    ['negative seats', { seatsAvailable: -1 }],
    ['an unparseable date', { startsAt: 'tomorrow' }],
    ['a date without a time zone', { startsAt: '2030-03-01T18:30:00' }],
    ['a date in the past', { startsAt: '2029-01-01T00:00:00.000Z' }],
  ])('rejects %s', async (_label, override) => {
    const res = await createEvent(override);

    expect(res.status).toBe(400);
  });
});

describe('GET /api/events', () => {
  it('lists only upcoming events, soonest first', async () => {
    await createEvent({ code: 'LATER', startsAt: '2030-05-01T10:00:00.000Z' });
    await createEvent({ code: 'SOON', startsAt: '2030-02-01T10:00:00.000Z' });
    await createEvent({ code: 'OVER', startsAt: '2030-01-16T10:00:00.000Z' });
    ctx.setNow(new Date('2030-01-17T00:00:00.000Z'));

    const res = await ctx.api.get('/api/events').set(bearer(user));

    expect(res.status).toBe(200);
    expect(res.body.events.map((e: { code: string }) => e.code)).toEqual(['SOON', 'LATER']);
  });
});

describe('PUT /api/events/:id', () => {
  let id: number;
  beforeEach(async () => {
    id = (await createEvent()).body.event.id;
  });

  it('updates only the fields that are sent', async () => {
    const res = await updateEvent(id, { name: 'Rock Night II', ticketPrice: 650 });

    expect(res.status).toBe(200);
    expect(res.body.event).toEqual({
      id,
      ...eventPayload({ name: 'Rock Night II', ticketPrice: 650 }),
    });
  });

  it('accepts the event keeping its own code', async () => {
    const res = await updateEvent(id, { code: 'ROCK-01' });

    expect(res.status).toBe(200);
  });

  it("rejects another event's code and changes nothing", async () => {
    await createEvent({ code: 'JAZZ-01' });
    const res = await updateEvent(id, { code: 'jazz-01', name: 'Changed' });

    expect(res.status).toBe(409);
    const list = await ctx.api.get('/api/events').set(bearer(user));
    expect(list.body.events.find((e: { id: number }) => e.id === id).name).toBe('Rock Night');
  });

  it('allows editing a past event as long as its date is left alone', async () => {
    ctx.setNow(new Date('2030-04-01T00:00:00.000Z'));

    const res = await updateEvent(id, {
      name: 'Rock Night (archived)',
      startsAt: eventPayload().startsAt,
    });

    expect(res.status).toBe(200);
  });

  it('rejects moving an event into the past', async () => {
    const res = await updateEvent(id, { startsAt: '2029-01-01T00:00:00.000Z' });

    expect(res.status).toBe(400);
  });

  it('rejects an empty update', async () => {
    expect((await updateEvent(id, {})).status).toBe(400);
  });

  it('is forbidden for regular users', async () => {
    expect((await updateEvent(id, { name: 'x' }, user)).status).toBe(403);
  });

  it.each(['999', 'abc'])('returns 404 for event id %s', async (missing) => {
    const res = await ctx.api
      .put(`/api/events/${missing}`)
      .set(bearer(admin))
      .send({ name: 'x' });

    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/events/:id', () => {
  let id: number;
  beforeEach(async () => {
    id = (await createEvent()).body.event.id;
  });

  it('removes the event and frees its code', async () => {
    const res = await ctx.api.delete(`/api/events/${id}`).set(bearer(admin));

    expect(res.status).toBe(204);
    const list = await ctx.api.get('/api/events').set(bearer(user));
    expect(list.body.events).toEqual([]);
    expect((await createEvent()).status).toBe(201);
  });

  it('is forbidden for regular users', async () => {
    const res = await ctx.api.delete(`/api/events/${id}`).set(bearer(user));

    expect(res.status).toBe(403);
  });

  it('returns 404 once already deleted', async () => {
    await ctx.api.delete(`/api/events/${id}`).set(bearer(admin));
    const res = await ctx.api.delete(`/api/events/${id}`).set(bearer(admin));

    expect(res.status).toBe(404);
  });
});

describe('GET /api/events/search', () => {
  beforeEach(async () => {
    const events = [
      {
        code: 'ROCK',
        name: 'Rock Night',
        venue: 'City Arena',
        category: 'concert',
        startsAt: '2030-02-10T18:00:00.000Z',
        ticketPrice: 500,
      },
      {
        code: 'DEVS',
        name: 'Dev Summit 100%',
        venue: 'Grand Hall',
        category: 'conference',
        startsAt: '2030-03-20T09:00:00.000Z',
        ticketPrice: 1500,
      },
      {
        code: 'CUP',
        name: 'Cup Final',
        venue: 'City Stadium',
        category: 'sports',
        startsAt: '2030-04-30T23:00:00.000Z',
        ticketPrice: 250,
      },
    ];
    for (const event of events) await createEvent(event);
  });

  const search = (query: Record<string, string>) =>
    ctx.api.get('/api/events/search').query(query).set(bearer(user));

  const codes = async (query: Record<string, string>) =>
    (await search(query)).body.events.map((e: { code: string }) => e.code);

  it.each<[string, Record<string, string>, string[]]>([
    ['partial name, any case', { name: 'rock' }, ['ROCK']],
    ['partial venue', { venue: 'city' }, ['ROCK', 'CUP']],
    ['category', { category: 'conference' }, ['DEVS']],
    ['start of a date range', { from: '2030-03-01' }, ['DEVS', 'CUP']],
    ['whole last day of a date range', { to: '2030-04-30' }, ['ROCK', 'DEVS', 'CUP']],
    ['exact instants', { from: '2030-02-10T18:00:00Z', to: '2030-03-20T08:59:00Z' }, ['ROCK']],
    ['price range, inclusive', { minPrice: '250', maxPrice: '500' }, ['ROCK', 'CUP']],
    ['combined filters', { venue: 'city', maxPrice: '300' }, ['CUP']],
    ['a literal % sign', { name: '%' }, ['DEVS']],
    ['blank values as no filter', { name: '', minPrice: '' }, ['ROCK', 'DEVS', 'CUP']],
  ])('filters by %s', async (_label, query, expected) => {
    expect(await codes(query)).toEqual(expected);
  });

  it('hides past events unless asked to include them', async () => {
    ctx.setNow(new Date('2030-03-01T00:00:00.000Z'));

    expect(await codes({})).toEqual(['DEVS', 'CUP']);
    expect(await codes({ includePast: 'true' })).toEqual(['ROCK', 'DEVS', 'CUP']);
  });

  it.each<[string, Record<string, string>]>([
    ['a non-numeric price', { minPrice: 'cheap' }],
    ['an inverted price range', { minPrice: '500', maxPrice: '100' }],
    ['an inverted date range', { from: '2030-05-01', to: '2030-04-01' }],
    ['an impossible date', { from: '2030-02-30' }],
  ])('rejects %s', async (_label, query) => {
    expect((await search(query)).status).toBe(400);
  });
});
