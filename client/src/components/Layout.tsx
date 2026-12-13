import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../auth';

export function Logo() {
  return (
    <span className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight">
      <img src="/ticket.svg" alt="" className="size-8" />
      Stubbook
    </span>
  );
}

export function Layout() {
  const { user, signOut } = useAuth();
  const links = [
    { to: '/', label: 'Events' },
    { to: '/bookings', label: 'My bookings' },
    ...(user?.role === 'admin' ? [{ to: '/admin', label: 'Manage events' }] : []),
  ];

  return (
    <>
      <header className="border-b border-ink/10 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-2 px-4 py-3">
          <Logo />
          <nav aria-label="Main" className="order-last flex w-full gap-1 sm:order-none sm:w-auto">
            {links.map((link) => (
              <NavLink key={link.to} to={link.to} end className="nav-link">
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden text-ink/60 md:inline">{user?.name}</span>
            <button type="button" className="btn-secondary" onClick={signOut}>
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
        <Outlet />
      </main>
    </>
  );
}
