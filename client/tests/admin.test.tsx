import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { fakeApi } from './fakeApi';
import { admin, member, renderApp, rock, signIn } from './fixtures';

const list = { 'GET /api/events/search': { body: { events: [rock] } } };
const row = () => screen.findByRole('row', { name: /Rock Night/ });

describe('manage events', () => {
  it('is hidden from regular users', async () => {
    signIn(member);
    fakeApi({ 'GET /api/events': { body: { events: [] } } });
    renderApp('/admin');

    expect(await screen.findByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Manage events' })).not.toBeInTheDocument();
  });

  it('adds an event', async () => {
    signIn(admin);
    const api = fakeApi({ ...list, 'POST /api/events': { status: 201, body: { event: rock } } });
    const user = renderApp('/admin');

    await user.click(await screen.findByRole('button', { name: 'Add event' }));
    const form = within(screen.getByRole('dialog'));
    await user.type(form.getByLabelText('Event code'), 'jazz-1');
    await user.type(form.getByLabelText('Name'), 'Jazz');
    await user.type(form.getByLabelText('Venue'), 'Loft');
    await user.selectOptions(form.getByLabelText('Category'), 'concert');
    await user.type(form.getByLabelText('Date and time'), '2031-05-04T18:30');
    await user.type(form.getByLabelText('Ticket price (₹)'), '250');
    await user.type(form.getByLabelText('Seats'), '40');
    await user.click(form.getByRole('button', { name: 'Save event' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Added Jazz');
    expect(api.find('POST', '/api/events')[0]?.body).toEqual({
      code: 'jazz-1',
      name: 'Jazz',
      venue: 'Loft',
      category: 'concert',
      startsAt: new Date('2031-05-04T18:30').toISOString(),
      ticketPrice: 250,
      seatsAvailable: 40,
    });
  });

  it('sends only the edited fields and shows a duplicate code error', async () => {
    signIn(admin);
    const api = fakeApi({
      ...list,
      'PUT /api/events/1': {
        status: 409,
        body: { error: { message: 'An event with code JAZZ already exists' } },
      },
    });
    const user = renderApp('/admin');

    await user.click(within(await row()).getByRole('button', { name: 'Edit' }));
    const form = within(screen.getByRole('dialog'));
    await user.clear(form.getByLabelText('Event code'));
    await user.type(form.getByLabelText('Event code'), 'JAZZ');
    await user.click(form.getByRole('button', { name: 'Save changes' }));

    expect(await form.findByRole('alert')).toHaveTextContent('already exists');
    expect(api.find('PUT', '/api/events/1')[0]?.body).toEqual({ code: 'JAZZ' });
  });

  it('adds seats', async () => {
    signIn(admin);
    const api = fakeApi({ ...list, 'POST /api/events/1/add-seats': { body: { event: rock } } });
    const user = renderApp('/admin');

    await user.click(within(await row()).getByRole('button', { name: 'Add seats' }));
    await user.type(screen.getByLabelText('Seats to add'), '50');
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add seats' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Added 50 seats');
    expect(api.find('POST', '/api/events/1/add-seats')[0]?.body).toEqual({ seats: 50 });
  });

  it('deletes only after confirmation', async () => {
    signIn(admin);
    const api = fakeApi({ ...list, 'DELETE /api/events/1': { status: 204 } });
    const user = renderApp('/admin');

    await user.click(within(await row()).getByRole('button', { name: 'Delete' }));
    expect(api.find('DELETE', '/api/events/1')).toHaveLength(0);
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete event' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Deleted Rock Night');
    expect(api.find('DELETE', '/api/events/1')).toHaveLength(1);
  });
});
