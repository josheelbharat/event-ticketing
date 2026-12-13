import type { Database } from '../db.js';
import {
  fromMinorUnits,
  toMinorUnits,
  type Category,
  type Event,
  type EventDetails,
  type EventFilters,
} from '../domain.js';

interface EventRow {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: Category;
  starts_at: number;
  price_minor: number;
  seats_available: number;
}

const toEvent = (row: EventRow): Event => ({
  id: row.id,
  code: row.code,
  name: row.name,
  venue: row.venue,
  category: row.category,
  startsAt: new Date(row.starts_at),
  ticketPrice: fromMinorUnits(row.price_minor),
  seatsAvailable: row.seats_available,
});

const toParams = (event: EventDetails) => ({
  code: event.code,
  name: event.name,
  venue: event.venue,
  category: event.category,
  startsAt: event.startsAt.getTime(),
  priceMinor: toMinorUnits(event.ticketPrice),
  seatsAvailable: event.seatsAvailable,
});

/** Treats user input literally inside a LIKE pattern. */
const contains = (text: string) => `%${text.replace(/[\\%_]/g, '\\$&')}%`;

export function createEventRepository(db: Database) {
  const findById = (id: number): Event | undefined => {
    const row = db
      .prepare<[number], EventRow>('SELECT * FROM events WHERE id = ? AND deleted_at IS NULL')
      .get(id);
    return row && toEvent(row);
  };

  return {
    findById,

    codeInUse(code: string, ignoreId = 0): boolean {
      return !!db
        .prepare('SELECT 1 FROM events WHERE code = ? AND id <> ? AND deleted_at IS NULL')
        .get(code, ignoreId);
    },

    create(event: EventDetails): Event {
      const { lastInsertRowid } = db
        .prepare(
          `INSERT INTO events (code, name, venue, category, starts_at, price_minor, seats_available)
           VALUES (@code, @name, @venue, @category, @startsAt, @priceMinor, @seatsAvailable)`,
        )
        .run(toParams(event));
      return findById(Number(lastInsertRowid))!;
    },

    update(id: number, event: EventDetails): Event {
      db.prepare(
        `UPDATE events SET code = @code, name = @name, venue = @venue, category = @category,
           starts_at = @startsAt, price_minor = @priceMinor, seats_available = @seatsAvailable
         WHERE id = @id`,
      ).run({ ...toParams(event), id });
      return findById(id)!;
    },

    /** Atomically takes seats; returns false (changing nothing) if too few remain. */
    reserveSeats(id: number, count: number): boolean {
      const { changes } = db
        .prepare(
          `UPDATE events SET seats_available = seats_available - @count
           WHERE id = @id AND seats_available >= @count`,
        )
        .run({ id, count });
      return changes === 1;
    },

    releaseSeats(id: number, count: number): void {
      db.prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?').run(
        count,
        id,
      );
    },

    softDelete(id: number, deletedAt: Date): void {
      db.prepare('UPDATE events SET deleted_at = ? WHERE id = ?').run(deletedAt.getTime(), id);
    },

    search(filters: EventFilters & { startsAfter?: Date }): Event[] {
      const where = ['deleted_at IS NULL'];
      const params: (string | number)[] = [];
      const add = (clause: string, value: string | number) => {
        where.push(clause);
        params.push(value);
      };

      if (filters.startsAfter) add('starts_at > ?', filters.startsAfter.getTime());
      if (filters.name) add("name LIKE ? ESCAPE '\\'", contains(filters.name));
      if (filters.venue) add("venue LIKE ? ESCAPE '\\'", contains(filters.venue));
      if (filters.category) add('category = ?', filters.category);
      if (filters.from) add('starts_at >= ?', filters.from.getTime());
      if (filters.to) add('starts_at <= ?', filters.to.getTime());
      if (filters.minPrice !== undefined) add('price_minor >= ?', toMinorUnits(filters.minPrice));
      if (filters.maxPrice !== undefined) add('price_minor <= ?', toMinorUnits(filters.maxPrice));

      return db
        .prepare<unknown[], EventRow>(
          `SELECT * FROM events WHERE ${where.join(' AND ')} ORDER BY starts_at, id`,
        )
        .all(...params)
        .map(toEvent);
    },
  };
}

export type EventRepository = ReturnType<typeof createEventRepository>;
