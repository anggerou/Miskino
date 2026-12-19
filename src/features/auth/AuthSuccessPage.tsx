import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Icon } from '../../components/ui';
import { useAuthStore } from '../../stores/useAuthStore';
import { useDataStore } from '../../stores/useDataStore';

export function AuthSuccessPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const pendingMigration = useAuthStore((s) => s.pendingMigration);
  const onboardingCompleted = useDataStore((s) => s.settings.onboardingCompleted);

  const routeState = location.state as {
    mode?: 'register' | 'login';
    from?: string;
    hasGuestData?: boolean;
  } | null;

  function resolveTarget(): string {
    if (routeState?.from && routeState.from !== '/welcome') {
      return routeState.from;
    }
    if (routeState?.mode === 'register' && !onboardingCompleted && !pendingMigration) {
      return '/onboarding';
    }
    return '/';
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      navigate(resolveTarget(), { replace: true });
    }, 1000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-[100dvh] px-page py-2xl flex flex-col justify-between gap-section bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      <div />

      <main className="flex flex-col items-center text-center gap-2xl">
        <div className="w-24 h-24 rounded-full bg-primary text-on-primary inline-flex items-center justify-center">
          <Icon name="check" size={48} strokeWidth={2.5} />
        </div>

        <div className="flex flex-col gap-sm">
          <h1 className="font-headline text-headline-lg-mobile text-light-on-surface dark:text-dark-on-surface text-balance">
            You&apos;re all set
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-muted dark:text-dark-on-surface-muted text-pretty">
            Taking you to your dashboard...
          </p>
        </div>
      </main>

      <footer className="pb-safe-b">
        <button
          type="button"
          onClick={() => navigate(resolveTarget(), { replace: true })}
          className="w-full inline-flex items-center justify-center min-h-14 px-2xl rounded-full bg-light-surface-secondary dark:bg-dark-surface-secondary text-light-on-surface dark:text-dark-on-surface font-label text-label-lg active:scale-95 transition-transform"
        >
          Open home
        </button>
      </footer>
    </div>
  );
}
