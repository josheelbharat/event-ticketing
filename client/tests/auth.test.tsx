import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { fakeApi } from './fakeApi';
import { member, renderApp, rock, signIn } from './fixtures';

const events = { 'GET /api/events': { body: { events: [rock] } } };

describe('signing in', () => {
  it('sends visitors without a session to the login form', async () => {
    fakeApi({});
    renderApp('/bookings');

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
  });

  it('logs in and shows the events', async () => {
    const api = fakeApi({
      ...events,
      'POST /api/auth/login': { body: { token: 'fresh', user: member } },
    });
    const user = renderApp('/login');

    await user.type(screen.getByLabelText('Email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('article', { name: 'Rock Night' })).toBeInTheDocument();
    expect(api.find('GET', '/api/events')[0]?.token).toBe('Bearer fresh');
  });

  it('shows why a login failed', async () => {
    fakeApi({
      'POST /api/auth/login': {
        status: 401,
        body: { error: { message: 'Invalid email or password' } },
      },
    });
    const user = renderApp('/login');

    await user.type(screen.getByLabelText('Email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'nope');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });

  it('registers a new account', async () => {
    const api = fakeApi({
      ...events,
      'POST /api/auth/register': { status: 201, body: { token: 't', user: member } },
    });
    const user = renderApp('/register');

    await user.type(screen.getByLabelText('Name'), 'Asha Rao');
    await user.type(screen.getByLabelText('Email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    await screen.findByRole('article', { name: 'Rock Night' });
    expect(api.find('POST', '/api/auth/register')[0]?.body).toEqual({
      name: 'Asha Rao',
      email: 'asha@example.com',
      password: 'password123',
    });
  });

  it('returns to the login form when the session has expired', async () => {
    signIn(member);
    fakeApi({ 'GET /api/events': { status: 401, body: { error: { message: 'Expired' } } } });
    renderApp('/');

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
    expect(localStorage.getItem('stubbook.session')).toBeNull();
  });

  it('logs out', async () => {
    signIn(member);
    fakeApi(events);
    const user = renderApp('/');

    await user.click(await screen.findByRole('button', { name: 'Log out' }));

    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument();
  });
});
