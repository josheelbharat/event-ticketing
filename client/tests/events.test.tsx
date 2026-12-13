import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { fakeApi } from './fakeApi';
import { member, renderApp, rock, signIn, soldOut, started } from './fixtures';

beforeEach(() => signIn(member));

const card = (name: string) => screen.findByRole('article', { name });

describe('events page', () => {
  it('lets only bookable events be booked', async () => {
    fakeApi({ 'GET /api/events': { body: { events: [rock, soldOut, started] } } });
    renderApp();

    expect(within(await card('Rock Night')).getByRole('button', { name: 'Book' })).toBeEnabled();
    expect(within(await card('Full House')).getByRole('button', { name: 'Sold out' })).toBeDisabled();
    expect(
      within(await card('Yesterday Show')).getByRole('button', { name: 'Started' }),
    ).toBeDisabled();
  });

  it('books the chosen number of tickets and refreshes the seats', async () => {
    let seats = 5;
    const api = fakeApi({
      'GET /api/events': () => ({ body: { events: [{ ...rock, seatsAvailable: seats }] } }),
      'POST /api/events/1/book': () => {
        seats = 2;
        return { status: 201, body: { booking: {} } };
      },
    });
    const user = renderApp();

    await user.click(within(await card('Rock Night')).getByRole('button', { name: 'Book' }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'More tickets' }));
    await user.click(within(dialog).getByRole('button', { name: 'More tickets' }));
    expect(dialog).toHaveTextContent('₹1,498.50');
    await user.click(within(dialog).getByRole('button', { name: 'Book 3 tickets' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Booked 3 tickets for Rock Night');
    expect(api.find('POST', '/api/events/1/book')[0]?.body).toEqual({ tickets: 3 });
    await waitFor(async () => expect(await card('Rock Night')).toHaveTextContent('2 seats left'));
  });

  it.each(['0', '6', '1.5', ''])('will not submit a ticket count of "%s"', async (value) => {
    fakeApi({ 'GET /api/events': { body: { events: [rock] } } });
    const user = renderApp();

    await user.click(within(await card('Rock Night')).getByRole('button', { name: 'Book' }));
    const input = screen.getByLabelText('Number of tickets');
    await user.clear(input);
    if (value) await user.type(input, value);

    expect(screen.getByRole('button', { name: /^Book( \d+)? tickets?$/ })).toBeDisabled();
    expect(screen.getByRole('dialog')).toHaveTextContent('Choose between 1 and 5 tickets');
  });

  it('shows the server message when a booking is refused', async () => {
    fakeApi({
      'GET /api/events': { body: { events: [rock] } },
      'POST /api/events/1/book': {
        status: 409,
        body: { error: { message: 'Only 1 seat is available' } },
      },
    });
    const user = renderApp();

    await user.click(within(await card('Rock Night')).getByRole('button', { name: 'Book' }));
    await user.click(screen.getByRole('button', { name: 'Book 1 ticket' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Only 1 seat is available');
  });

  it('searches with the chosen filters', async () => {
    const api = fakeApi({
      'GET /api/events': { body: { events: [rock, soldOut] } },
      'GET /api/events/search': { body: { events: [] } },
    });
    const user = renderApp();
    await card('Rock Night');

    await user.type(screen.getByLabelText('Event name'), 'rock');
    await user.selectOptions(screen.getByLabelText('Category'), 'concert');
    await user.type(screen.getByLabelText('Max price'), '600');

    expect(await screen.findByText('No events match these filters')).toBeInTheDocument();
    await waitFor(() => {
      const query = api.find('GET', '/api/events/search').at(-1)?.query;
      expect(Object.fromEntries(query ?? [])).toEqual({
        name: 'rock',
        category: 'concert',
        maxPrice: '600',
      });
    });

    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(await card('Rock Night')).toBeInTheDocument();
  });
});
