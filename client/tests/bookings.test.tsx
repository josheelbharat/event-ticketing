import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { fakeApi } from './fakeApi';
import { member, renderApp, rock, signIn } from './fixtures';

beforeEach(() => signIn(member));

const booking = (id: number, name: string, extra: object) => ({
  id,
  tickets: 2,
  totalPrice: 999,
  status: 'confirmed',
  bookedAt: new Date().toISOString(),
  cancellable: true,
  event: { ...rock, name },
  ...extra,
});

describe('my bookings', () => {
  it('offers cancellation only where it is still allowed', async () => {
    fakeApi({
      'GET /api/bookings/me': {
        body: {
          bookings: [
            booking(1, 'Upcoming', {}),
            booking(2, 'Past', { cancellable: false }),
            booking(3, 'Dropped', { status: 'cancelled', cancellable: false }),
          ],
        },
      },
    });
    renderApp('/bookings');

    const row = (name: string) => screen.findByRole('article', { name });
    expect(within(await row('Upcoming')).getByRole('button', { name: 'Cancel booking' })).toBeEnabled();
    expect(within(await row('Past')).queryByRole('button')).not.toBeInTheDocument();
    expect(within(await row('Dropped')).queryByRole('button')).not.toBeInTheDocument();
    expect(await row('Dropped')).toHaveTextContent('Cancelled');
  });

  it('cancels after confirmation', async () => {
    let cancelled = false;
    const api = fakeApi({
      'GET /api/bookings/me': () => ({
        body: {
          bookings: [
            booking(1, 'Upcoming', cancelled ? { status: 'cancelled', cancellable: false } : {}),
          ],
        },
      }),
      'POST /api/bookings/1/cancel': () => {
        cancelled = true;
        return { body: { booking: {} } };
      },
    });
    const user = renderApp('/bookings');

    await user.click(await screen.findByRole('button', { name: 'Cancel booking' }));
    expect(api.find('POST', '/api/bookings/1/cancel')).toHaveLength(0);
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Yes, cancel' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Booking cancelled');
    expect(await screen.findByText('Cancelled')).toBeInTheDocument();
  });

  it('points to the events page when there is nothing booked', async () => {
    fakeApi({ 'GET /api/bookings/me': { body: { bookings: [] } } });
    renderApp('/bookings');

    expect(await screen.findByRole('link', { name: 'Browse events' })).toBeInTheDocument();
  });
});
