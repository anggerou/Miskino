import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../stores/useAuthStore';
import { useDataStore } from '../../stores/useDataStore';
import { GuestMigrationModal } from './GuestMigrationModal';

function FullscreenBootLoader() {
  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-light-surface dark:bg-dark-surface">
      <div
        className="w-8 h-8 rounded-full border-2 border-light-border dark:border-dark-border border-t-dark-card dark:border-t-neon animate-spin"
        role="status"
        aria-label="Loading"
      />
    </div>
  );
}

/**
 * Protects all app routes. Unauthenticated users are redirected to /welcome
 * with the intended destination preserved in location.state.from.
 * Guests (session.mode === 'guest') are allowed through.
 */
export function RequireAuth() {
  const location = useLocation();
  const initialized = useAuthStore((s) => s.initialized);
  const session = useAuthStore((s) => s.session);
  const pendingMigration = useAuthStore((s) => s.pendingMigration);
  const dataInitialized = useDataStore((s) => s.initialized);

  if (!initialized) {
    return <FullscreenBootLoader />;
  }

  if (!session) {
    const from = `${location.pathname}${location.search}`;
    return <Navigate to="/welcome" replace state={{ from }} />;
  }

  if (!pendingMigration && !dataInitialized) {
    return <FullscreenBootLoader />;
  }

  const showMigrationPrompt = pendingMigration && location.pathname !== '/auth/success';

  return (
    <>
      <Outlet />
      {showMigrationPrompt && <GuestMigrationModal />}
    </>
  );
}

/**
 * Prevents signed-in account users (session.mode === 'account') from visiting
 * /welcome, /login, /register, or /forgot-password.
 * Guest users may still visit /register or /login to upgrade to an account.
 */
export function RedirectIfAuthed() {
  const location = useLocation();
  const initialized = useAuthStore((s) => s.initialized);
  const session = useAuthStore((s) => s.session);
  const pendingMigration = useAuthStore((s) => s.pendingMigration);

  if (!initialized) {
    return <FullscreenBootLoader />;
  }

  if (session?.mode === 'account' && !pendingMigration) {
    const state = location.state as { from?: string } | null;
    const target = state?.from && state.from !== '/welcome' ? state.from : '/';
    return <Navigate to={target} replace />;
  }

  return <Outlet />;
}
