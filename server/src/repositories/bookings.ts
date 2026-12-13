import type { Database } from '../db.js';
import { fromMinorUnits, type BookingRecord, type BookingStatus, type Category } from '../domain.js';

interface BookingRow {
  id: number;
  user_id: number;
  tickets: number;
  total_minor: number;
  booked_at: number;
  status: BookingStatus;
  event_id: number;
  code: string;
  name: string;
  venue: string;
  category: Category;
  starts_at: number;
}

// Joins deleted events too: booking history must survive an event's removal.
const SELECT = `
  SELECT b.id, b.user_id, b.tickets, b.total_minor, b.booked_at, b.status,
         e.id AS event_id, e.code, e.name, e.venue, e.category, e.starts_at
  FROM bookings b JOIN events e ON e.id = b.event_id`;

const toBooking = (row: BookingRow): BookingRecord => ({
  id: row.id,
  userId: row.user_id,
  tickets: row.tickets,
  totalPrice: fromMinorUnits(row.total_minor),
  status: row.status,
  bookedAt: new Date(row.booked_at),
  event: {
    id: row.event_id,
    code: row.code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    startsAt: new Date(row.starts_at),
  },
});

export function createBookingRepository(db: Database) {
  const findById = (id: number): BookingRecord | undefined => {
    const row = db.prepare<[number], BookingRow>(`${SELECT} WHERE b.id = ?`).get(id);
    return row && toBooking(row);
  };

  return {
    findById,

    listByUser(userId: number): BookingRecord[] {
      return db
        .prepare<[number], BookingRow>(
          `${SELECT} WHERE b.user_id = ? ORDER BY b.booked_at DESC, b.id DESC`,
        )
        .all(userId)
        .map(toBooking);
    },

    create(booking: {
      userId: number;
      eventId: number;
      tickets: number;
      totalMinor: number;
      bookedAt: Date;
    }): BookingRecord {
      const { lastInsertRowid } = db
        .prepare(
          `INSERT INTO bookings (user_id, event_id, tickets, total_minor, booked_at)
           VALUES (@userId, @eventId, @tickets, @totalMinor, @bookedAt)`,
        )
        .run({ ...booking, bookedAt: booking.bookedAt.getTime() });
      return findById(Number(lastInsertRowid))!;
    },

    markCancelled(id: number): void {
      db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(id);
    },

    cancelAllForEvent(eventId: number): void {
      db.prepare("UPDATE bookings SET status = 'cancelled' WHERE event_id = ?").run(eventId);
    },
  };
}

export type BookingRepository = ReturnType<typeof createBookingRepository>;
