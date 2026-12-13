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

export interface TicketedEvent {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export type EventInput = Omit<TicketedEvent, 'id'>;

export interface Booking {
  id: number;
  tickets: number;
  totalPrice: number;
  status: 'confirmed' | 'cancelled';
  bookedAt: string;
  cancellable: boolean;
  event: Pick<TicketedEvent, 'id' | 'code' | 'name' | 'venue' | 'category' | 'startsAt'>;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'user' | 'admin';
}

export interface Session {
  token: string;
  user: User;
}
