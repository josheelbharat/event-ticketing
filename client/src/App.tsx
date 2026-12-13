import { Navigate, Outlet, Route, Routes } from 'react-router';
import { AuthProvider, useAuth } from './auth';
import { Layout } from './components/Layout';
import { ToastProvider } from './components/Toast';
import { AdminPage } from './pages/AdminPage';
import { AuthPage } from './pages/AuthPage';
import { BookingsPage } from './pages/BookingsPage';
import { EventsPage } from './pages/EventsPage';

/** Renders the nested routes only when `allow` passes; otherwise redirects. */
function Guard({ allow, redirect }: { allow: (role?: string) => boolean; redirect: string }) {
  const { user } = useAuth();
  return allow(user?.role) ? <Outlet /> : <Navigate to={redirect} replace />;
}

export function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Routes>
          <Route element={<Guard allow={(role) => !role} redirect="/" />}>
            <Route path="/login" element={<AuthPage key="login" mode="login" />} />
            <Route path="/register" element={<AuthPage key="register" mode="register" />} />
          </Route>
          <Route element={<Guard allow={(role) => !!role} redirect="/login" />}>
            <Route element={<Layout />}>
              <Route index element={<EventsPage />} />
              <Route path="/bookings" element={<BookingsPage />} />
              <Route element={<Guard allow={(role) => role === 'admin'} redirect="/" />}>
                <Route path="/admin" element={<AdminPage />} />
              </Route>
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ToastProvider>
    </AuthProvider>
  );
}
