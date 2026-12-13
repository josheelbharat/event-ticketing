import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../auth';
import { Logo } from '../components/Layout';
import { ErrorMessage, Field } from '../components/ui';
import { useSubmit } from '../lib/hooks';

/** Login and registration share a layout; registration adds a name field. */
export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { api, signIn } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const { busy, error, submit } = useSubmit();
  const registering = mode === 'register';

  const bind = (key: keyof typeof form) => ({
    required: true,
    value: form[key],
    onChange: (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value }),
  });

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const { name, email, password } = form;
    void submit(async () => {
      signIn(
        registering
          ? await api.register({ name, email, password })
          : await api.login({ email, password }),
      );
    });
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <section className="hidden flex-col justify-center bg-brand p-16 text-white lg:flex">
        <p className="max-w-md font-display text-6xl font-extrabold leading-[0.98] tracking-tight">
          Gigs, matches and plays, one stub away.
        </p>
        <div className="mt-12 flex max-w-sm -rotate-3 overflow-hidden rounded-2xl bg-white text-ink" aria-hidden="true">
          <div className="flex w-28 flex-col items-center justify-center border-r-4 border-dotted border-brand bg-[#f5b112] py-6 leading-none">
            <span className="font-display text-4xl font-extrabold">A12</span>
            <span className="mt-1 text-sm font-semibold">Seat</span>
          </div>
          <div className="p-5">
            <p className="font-display text-xl font-bold">Admit one</p>
            <p className="text-ink/60">Keep this stub until the show ends.</p>
          </div>
        </div>
      </section>

      <main className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">
          <Logo />
          <h1 className="mt-8 font-display text-3xl font-extrabold">
            {registering ? 'Create your account' : 'Log in'}
          </h1>
          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            {registering && <Field label="Name" autoComplete="name" maxLength={80} {...bind('name')} />}
            <Field label="Email" type="email" autoComplete="email" {...bind('email')} />
            <Field
              label="Password"
              type="password"
              autoComplete={registering ? 'new-password' : 'current-password'}
              minLength={registering ? 8 : undefined}
              hint={registering ? 'At least 8 characters' : undefined}
              {...bind('password')}
            />
            <ErrorMessage message={error} />
            <button type="submit" className="btn-primary w-full" disabled={busy}>
              {registering ? 'Create account' : 'Log in'}
            </button>
          </form>
          <p className="mt-6 text-ink/70">
            {registering ? 'Already have an account? ' : 'New here? '}
            <Link className="link" to={registering ? '/login' : '/register'}>
              {registering ? 'Log in' : 'Create an account'}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
