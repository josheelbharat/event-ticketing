import { z } from 'zod';
import { validationError } from '../errors.js';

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
