import { useLocation, useNavigate } from 'react-router-dom';
import { Icon } from '../../components/ui';

export function AuthPasswordUpdatedPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const routeState = location.state as { email?: string; from?: string } | null;

  return (
    <div className="min-h-[100dvh] px-page py-2xl flex flex-col justify-between gap-section bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      <div />

      <main className="flex flex-col items-center text-center gap-2xl">
        <div className="w-24 h-24 rounded-full bg-primary text-on-primary inline-flex items-center justify-center">
          <Icon name="check" size={48} strokeWidth={2.5} />
        </div>

        <div className="flex flex-col gap-sm">
          <h1 className="font-headline text-headline-lg-mobile text-light-on-surface dark:text-dark-on-surface text-balance">
            Password updated
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-muted dark:text-dark-on-surface-muted text-pretty">
            You can now log in with your new password.
          </p>
        </div>
      </main>

      <footer className="pb-safe-b">
        <button
          type="button"
          onClick={() =>
            navigate('/login', {
              replace: true,
              state: { email: routeState?.email, from: routeState?.from },
            })
          }
          className="w-full inline-flex items-center justify-center min-h-14 px-2xl rounded-full bg-primary text-on-primary font-label text-label-lg active:scale-95 transition-transform"
        >
          Go to log in
        </button>
      </footer>
    </div>
  );
}
