import type { Booking, EventInput, Session, TicketedEvent } from './types';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

interface ClientOptions {
  token?: string;
  /** Called when the server no longer accepts the token. */
  onUnauthorized?: () => void;
}

export function createApi({ token, onUnauthorized }: ClientOptions = {}) {
  async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body !== undefined) headers['Content-Type'] = 'application/json';

    let response: Response;
    try {
      response = await fetch(`/api${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new ApiError('Cannot reach the server. Check your connection and try again.', 0);
    }

    if (response.status === 204) return undefined as T;
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      if (response.status === 401 && token) onUnauthorized?.();
      throw new ApiError(data?.error?.message ?? 'Something went wrong', response.status);
    }
    return data as T;
  }

  type Events = { events: TicketedEvent[] };

  return {
    register: (input: { name: string; email: string; password: string }) =>
      request<Session>('POST', '/auth/register', input),
    login: (input: { email: string; password: string }) =>
      request<Session>('POST', '/auth/login', input),

    upcomingEvents: () => request<Events>('GET', '/events').then((r) => r.events),
    searchEvents: (query: Record<string, string>) =>
      request<Events>('GET', `/events/search?${new URLSearchParams(query)}`).then((r) => r.events),
    createEvent: (input: EventInput) => request('POST', '/events', input),
    updateEvent: (id: number, changes: Partial<EventInput>) =>
      request('PUT', `/events/${id}`, changes),
    deleteEvent: (id: number) => request('DELETE', `/events/${id}`),
    addSeats: (id: number, seats: number) => request('POST', `/events/${id}/add-seats`, { seats }),
    book: (id: number, tickets: number) => request('POST', `/events/${id}/book`, { tickets }),

    myBookings: () =>
      request<{ bookings: Booking[] }>('GET', '/bookings/me').then((r) => r.bookings),
    cancelBooking: (id: number) => request('POST', `/bookings/${id}/cancel`),
  };
}

export type Api = ReturnType<typeof createApi>;
