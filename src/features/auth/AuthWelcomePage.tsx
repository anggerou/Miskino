import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Icon } from '../../components/ui';
import { useAuthStore } from '../../stores/useAuthStore';
import { useDataStore } from '../../stores/useDataStore';
import { AuthOfflineBanner } from './AuthOfflineBanner';

export function AuthWelcomePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const continueAsGuest = useAuthStore((s) => s.continueAsGuest);
  const [guestLoading, setGuestLoading] = useState(false);

  const from = (location.state as { from?: string } | null)?.from;

  async function handleContinueAsGuest() {
    if (guestLoading) return;
    setGuestLoading(true);
    try {
      await continueAsGuest();
      const onboardingDone = useDataStore.getState().settings.onboardingCompleted;
      if (from && from !== '/welcome') {
        navigate(from, { replace: true });
      } else {
        navigate(onboardingDone ? '/' : '/onboarding', { replace: true });
      }
    } finally {
      setGuestLoading(false);
    }
  }

  return (
    <div className="min-h-[100dvh] px-page py-2xl flex flex-col justify-between gap-section bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
      <div className="flex flex-col gap-md">
        <AuthOfflineBanner />
        <header className="flex items-center justify-between">
          <div className="inline-flex items-center gap-sm">
            <span className="w-9 h-9 rounded-full bg-primary text-on-primary inline-flex items-center justify-center">
              <Icon name="account_balance_wallet" size={20} />
            </span>
            <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Miskino
            </span>
          </div>
        </header>
      </div>

      <main className="flex flex-col gap-2xl items-center text-center">
        <div className="w-full py-lg flex items-center justify-center" aria-hidden="true">
          <svg
            viewBox="0 0 280 200"
            className="w-64 h-48"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect x="20" y="28" width="160" height="144" rx="32" fill="#0A0A0A" />
            <circle cx="196" cy="100" r="64" fill="#C6FF3D" />
            <rect x="48" y="64" width="84" height="16" rx="8" fill="#FFFFFF" />
            <rect x="48" y="92" width="56" height="12" rx="6" fill="#A1A1AA" />
            <rect x="48" y="128" width="64" height="20" rx="10" fill="#C6FF3D" />
            <path
              d="M180 102L192 114L214 88"
              stroke="#0A0A0A"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <div className="flex flex-col gap-md">
          <h1 className="font-display text-display-lg-mobile text-light-on-surface dark:text-dark-on-surface text-balance">
            Track your money, the easy way
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-muted dark:text-dark-on-surface-muted text-pretty">
            Log expenses in seconds and stay calm about your monthly budget.
          </p>
        </div>
      </main>

      <footer className="flex flex-col gap-md pb-safe-b">
        <button
          type="button"
          onClick={() => navigate('/register', { state: { from } })}
          className="w-full inline-flex items-center justify-center min-h-14 px-2xl rounded-full bg-primary text-on-primary font-label text-label-lg active:scale-95 transition-transform"
        >
          Create account
        </button>

        <button
          type="button"
          onClick={() => navigate('/login', { state: { from } })}
          className="w-full inline-flex items-center justify-center min-h-14 px-2xl rounded-full border border-dark-card dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface font-label text-label-lg active:scale-95 transition-transform"
        >
          I already have an account
        </button>

        <button
          type="button"
          onClick={handleContinueAsGuest}
          disabled={guestLoading}
          className="w-full inline-flex items-center justify-center min-h-12 px-lg rounded-full text-light-on-surface-muted dark:text-dark-on-surface-muted font-label text-label-md underline disabled:opacity-60"
        >
          {guestLoading ? 'Opening...' : 'Continue without an account'}
        </button>
      </footer>
    </div>
  );
}
