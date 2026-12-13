import { beforeEach, describe, expect, it } from 'vitest';
import {
  bearer,
  createTestContext,
  eventPayload,
  NOW,
  registerAdmin,
  registerUser,
  type TestContext,
} from './helpers.js';

let ctx: TestContext;
let admin: string;
let asha: string;
let ravi: string;
let eventId: number;

beforeEach(async () => {
  ctx = createTestContext();
  admin = (await registerAdmin(ctx)).token;
  asha = (await registerUser(ctx)).token;
  ravi = (await registerUser(ctx)).token;
  const res = await ctx.api
    .post('/api/events')
    .set(bearer(admin))
    .send(eventPayload({ ticketPrice: 199.99, seatsAvailable: 10 }));
  eventId = res.body.event.id;
});

const book = (tickets: unknown, token = asha, id = eventId) =>
  ctx.api.post(`/api/events/${id}/book`).set(bearer(token)).send({ tickets });

const cancel = (bookingId: number, token = asha) =>
  ctx.api.post(`/api/bookings/${bookingId}/cancel`).set(bearer(token));

const myBookings = async (token = asha) =>
  (await ctx.api.get('/api/bookings/me').set(bearer(token))).body.bookings;

const seatsLeft = () =>
  (
    ctx.db.prepare('SELECT seats_available AS seats FROM events WHERE id = ?').get(eventId) as {
      seats: number;
    }
  ).seats;

const eventStart = new Date(eventPayload().startsAt);

describe('POST /api/events/:id/book', () => {
  it('records the booking and reduces the seats available', async () => {
    const res = await book(3);

    expect(res.status).toBe(201);
    expect(res.body.booking).toEqual({
      id: expect.any(Number),
      tickets: 3,
      totalPrice: 599.97,
      status: 'confirmed',
      bookedAt: NOW.toISOString(),
      cancellable: true,
      event: {
        id: eventId,
        code: 'ROCK-01',
        name: 'Rock Night',
        venue: 'City Arena',
        category: 'concert',
        startsAt: eventPayload().startsAt,
      },
    });
    expect(seatsLeft()).toBe(7);
  });

  it('keeps the price paid when the event price later changes', async () => {
    await book(2);
    await ctx.api.put(`/api/events/${eventId}`).set(bearer(admin)).send({ ticketPrice: 1000 });

    expect((await myBookings())[0].totalPrice).toBe(399.98);
  });

  it('can sell the very last seat', async () => {
    expect((await book(10)).status).toBe(201);
    expect(seatsLeft()).toBe(0);
  });

  it.each([0, -1, 1.5, '2', null, undefined])(
    'rejects a ticket count of %j without touching seats',
    async (tickets) => {
      const res = await book(tickets);

      expect(res.status).toBe(400);
      expect(seatsLeft()).toBe(10);
    },
  );

  it('rejects more tickets than are available', async () => {
    const res = await book(11);

    expect(res.status).toBe(409);
    expect(res.body.error.message).toBe('Only 10 seats are available');
    expect(seatsLeft()).toBe(10);
    expect(await myBookings()).toEqual([]);
  });

  it('never oversells when requests arrive together', async () => {
    const results = await Promise.all([book(6), book(6, ravi)]);

    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(seatsLeft()).toBe(4);
  });

  it.each([
    ['at the start time', eventStart],
    ['after it has started', new Date(eventStart.getTime() + 1000)],
  ])('refuses to book %s', async (_label, time) => {
    ctx.setNow(time);
    const res = await book(1);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_STARTED');
    expect(seatsLeft()).toBe(10);
  });

  it('returns 404 for an unknown event', async () => {
    expect((await book(1, asha, 999)).status).toBe(404);
  });
});

describe('POST /api/events/:id/add-seats', () => {
  const addSeats = (seats: unknown, token = admin) =>
    ctx.api.post(`/api/events/${eventId}/add-seats`).set(bearer(token)).send({ seats });

  it('increases the seats available', async () => {
    const res = await addSeats(50);

    expect(res.status).toBe(200);
    expect(res.body.event.seatsAvailable).toBe(60);
  });

  it('is forbidden for regular users', async () => {
    expect((await addSeats(50, asha)).status).toBe(403);
    expect(seatsLeft()).toBe(10);
  });

  it.each([0, -5, 2.5, '5'])('rejects %j seats', async (seats) => {
    expect((await addSeats(seats)).status).toBe(400);
    expect(seatsLeft()).toBe(10);
  });
});

describe('GET /api/bookings/me', () => {
  it("returns only the caller's bookings, newest first", async () => {
    await book(1);
    await book(2, ravi);
    ctx.setNow(new Date(NOW.getTime() + 60_000));
    await book(3);

    expect((await myBookings()).map((b: { tickets: number }) => b.tickets)).toEqual([3, 1]);
  });

  it('marks bookings for started events as no longer cancellable', async () => {
    await book(1);
    ctx.setNow(eventStart);

    expect((await myBookings())[0].cancellable).toBe(false);
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  let bookingId: number;
  beforeEach(async () => {
    bookingId = (await book(4)).body.booking.id;
  });

  it('cancels the booking and returns the seats', async () => {
    const res = await cancel(bookingId);

    expect(res.status).toBe(200);
    expect(res.body.booking).toMatchObject({ status: 'cancelled', cancellable: false });
    expect(seatsLeft()).toBe(10);
  });

  it('cannot be done twice', async () => {
    await cancel(bookingId);
    const res = await cancel(bookingId);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ALREADY_CANCELLED');
    expect(seatsLeft()).toBe(10);
  });

  it.each([
    ['another user', () => ravi],
    ['an admin who did not make it', () => admin],
  ])('is refused for %s', async (_label, token) => {
    const res = await cancel(bookingId, token());

    expect(res.status).toBe(403);
    expect(seatsLeft()).toBe(6);
  });

  it('is refused once the event has started', async () => {
    ctx.setNow(eventStart);
    const res = await cancel(bookingId);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_STARTED');
    expect(seatsLeft()).toBe(6);
  });

  it('returns 404 for an unknown booking', async () => {
    expect((await cancel(999)).status).toBe(404);
  });
});

describe('deleting an event that has bookings', () => {
  const remove = () => ctx.api.delete(`/api/events/${eventId}`).set(bearer(admin));

  it('cancels upcoming bookings but keeps them in history', async () => {
    await book(2);
    await remove();

    expect(await myBookings()).toEqual([
      expect.objectContaining({ status: 'cancelled', cancellable: false }),
    ]);
  });

  it('leaves bookings for an event that already happened as confirmed', async () => {
    await book(2);
    ctx.setNow(eventStart);
    await remove();

    expect((await myBookings())[0].status).toBe('confirmed');
  });
});
