/** Core vocabulary shared by every layer. */
export const CATEGORIES = [
  'concert',
  'conference',
  'sports',
  'theatre',
  'festival',
  'workshop',
  'other',
] as const;

export type Category = (typeof CATEGORIES)[number];

export interface EventDetails {
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: Date;
  /** Price in rupees, at most two decimal places. */
  ticketPrice: number;
  seatsAvailable: number;
}

export interface Event extends EventDetails {
  id: number;
}

export interface EventFilters {
  name?: string;
  venue?: string;
  category?: Category;
  from?: Date;
  to?: Date;
  minPrice?: number;
  maxPrice?: number;
}

/** Money is stored as integer paise so totals never drift. */
export const toMinorUnits = (amount: number) => Math.round(amount * 100);
export const fromMinorUnits = (minor: number) => minor / 100;

/** An event has started once its scheduled instant is reached. */
export const hasStarted = (startsAt: Date, now: Date) => startsAt.getTime() <= now.getTime();
