import bcrypt from 'bcryptjs';
import type { Database } from './db.js';
import type { Category } from './domain.js';
import { createEventRepository } from './repositories/events.js';
import { createUserRepository } from './repositories/users.js';

const DAY = 24 * 60 * 60 * 1000;

// code, name, venue, category, days from now, price (₹), seats
type Sample = [string, string, string, Category, number, number, number];

const SAMPLES: Sample[] = [
  ['INDIE-24', 'Brahmaputra Indie Nights', 'Riverside Amphitheatre, Guwahati', 'concert', 9, 799, 240],
  ['DEVCON-NE', 'Northeast Developer Conference', 'IIT Guwahati Auditorium', 'conference', 21, 1499, 180],
  ['DERBY-07', 'Valley Football Derby', 'Nehru Stadium, Guwahati', 'sports', 5, 250, 1200],
  ['STAGE-12', 'The Last Ferry: A Play', 'Rabindra Bhawan', 'theatre', 14, 450, 0],
  ['BIHU-FEST', 'Spring Bihu Festival', 'Tezpur Stadium Grounds', 'festival', 45, 150, 3000],
  ['REACT-WS', 'Hands-on React Workshop', 'NIELIT Tezpur Lab 2', 'workshop', 3, 599, 8],
  ['JAZZ-09', 'Midnight Jazz Quartet', 'The Loft, Shillong', 'concert', 32, 1100, 60],
  ['OPEN-MIC', 'Open Mic Evening', 'Cafe Chitralekha, Tezpur', 'other', -2, 100, 25],
];

export interface SeedOptions {
  adminEmail: string;
  adminPassword?: string;
  now?: Date;
}

/** Idempotent: adds the admin account and sample events only when missing. */
export async function seedDatabase(db: Database, options: SeedOptions): Promise<void> {
  const { adminEmail, adminPassword, now = new Date() } = options;
  const users = createUserRepository(db);
  const events = createEventRepository(db);

  if (adminPassword && !users.findByEmail(adminEmail)) {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    users.create({ name: 'Box Office Admin', email: adminEmail, passwordHash, role: 'admin' });
  }

  if (db.prepare('SELECT 1 FROM events LIMIT 1').get()) return;

  for (const [code, name, venue, category, days, ticketPrice, seatsAvailable] of SAMPLES) {
    const startsAt = new Date(now.getTime() + days * DAY);
    startsAt.setUTCHours(13, 0, 0, 0); // 6:30 pm IST
    events.create({ code, name, venue, category, startsAt, ticketPrice, seatsAvailable });
  }
}
