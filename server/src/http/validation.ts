import { z } from 'zod';
import { CATEGORIES, MAX_SEATS } from '../domain.js';
import { notFound, validationError } from '../errors.js';

/** Validates untrusted input, turning schema issues into a 400 with per-field messages. */
export function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input ?? {});
  if (result.success) return result.data;

  const details: Record<string, string> = {};
  for (const issue of result.error.issues) {
    details[issue.path.join('.') || 'body'] ??= issue.message;
  }
  const summary = Object.entries(details)
    .map(([field, message]) => `${field}: ${message}`)
    .join('; ');
  throw validationError(summary, details);
}

const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address'));

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(80),
  email,
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    // bcrypt silently ignores anything past 72 bytes.
    .refine((value) => Buffer.byteLength(value) <= 72, 'Password must be at most 72 bytes'),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
});

const text = (label: string, max: number) =>
  z.string().trim().min(1, `${label} is required`).max(max);

const price = z
  .number('Ticket price must be a number')
  .min(0, 'Price cannot be negative')
  .max(10_000_000)
  .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, 'Use at most two decimal places');

export const eventSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_-]{2,20}$/, 'Use 2-20 letters, digits, hyphens or underscores'),
  name: text('Name', 120),
  venue: text('Venue', 120),
  category: z.enum(CATEGORIES, `Category must be one of: ${CATEGORIES.join(', ')}`),
  startsAt: z.iso
    .datetime({ offset: true, error: 'Use an ISO 8601 date-time with a time zone' })
    .transform((value) => new Date(value)),
  ticketPrice: price,
  seatsAvailable: z.number().int('Seats must be a whole number').min(0).max(MAX_SEATS),
});

export const eventUpdateSchema = eventSchema
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'Send at least one field to update');

/** A count of tickets or seats. Strings such as "2" are deliberately refused. */
const count = (label: string) =>
  z
    .number(`${label} must be a whole number`)
    .int(`${label} must be a whole number`)
    .min(1, `${label} must be at least 1`)
    .max(MAX_SEATS);

export const bookingSchema = z.object({ tickets: count('Tickets') });
export const addSeatsSchema = z.object({ seats: count('Seats') });

/** A search bound given as a date (`YYYY-MM-DD`, UTC) or a full date-time. */
const searchBound = (endOfDay: boolean) =>
  z
    .union([z.iso.date(), z.iso.datetime({ offset: true })], 'Enter a valid date')
    .transform((value) =>
      new Date(value.length === 10 && endOfDay ? `${value}T23:59:59.999Z` : value),
    );

const priceFilter = z.coerce.number('Price must be a number').min(0);

export const searchSchema = z.preprocess(
  // Empty form fields arrive as "", which means "no filter".
  (query) => Object.fromEntries(Object.entries(query as object).filter(([, v]) => v !== '')),
  z
    .object({
      name: z.string(),
      venue: z.string(),
      category: z.enum(CATEGORIES),
      from: searchBound(false),
      to: searchBound(true),
      minPrice: priceFilter,
      maxPrice: priceFilter,
      includePast: z.enum(['true', 'false']).transform((v) => v === 'true'),
    })
    .partial()
    .refine((q) => !(q.from && q.to && q.from > q.to), {
      path: ['to'],
      message: 'End date is before the start date',
    })
    .refine(
      (q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice,
      { path: ['maxPrice'], message: 'Maximum price is below the minimum' },
    ),
);

/** Route ids must be positive integers; anything else cannot match a record. */
export function parseId(raw: unknown): number {
  if (typeof raw !== 'string' || !/^[1-9]\d{0,14}$/.test(raw)) throw notFound('Resource not found');
  return Number(raw);
}
