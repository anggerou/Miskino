import { useState } from 'react';
import { Icon } from '../../components/ui';
import { useAuthStore } from '../../stores/useAuthStore';
import { useUiStore } from '../../stores/useUiStore';

export function GuestMigrationModal() {
  const pendingMigration = useAuthStore((s) => s.pendingMigration);
  const completeGuestMigration = useAuthStore((s) => s.completeGuestMigration);
  const showToast = useUiStore((s) => s.showToast);
  const [busy, setBusy] = useState<'keep' | 'fresh' | null>(null);

  if (!pendingMigration) return null;

  async function handleChoice(strategy: 'keep' | 'fresh') {
    if (busy) return;
    setBusy(strategy);
    try {
      await completeGuestMigration(strategy);
      showToast(
        strategy === 'keep'
          ? 'Your existing records were moved to your account'
          : 'Started fresh with your account',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Migration failed', 'warning');
      setBusy(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-page bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guest-migration-title"
    >
      <div className="w-full max-w-[342px] rounded-card bg-light-surface dark:bg-dark-card p-2xl flex flex-col gap-xl border border-light-outline dark:border-dark-outline">
        <div className="flex flex-col items-center text-center gap-md">
          <div className="w-14 h-14 rounded-full bg-primary text-on-primary inline-flex items-center justify-center">
            <Icon name="account_balance_wallet" size={26} />
          </div>
          <h2
            id="guest-migration-title"
            className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface text-balance"
          >
            Keep your existing records?
          </h2>
          <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted text-pretty">
            You have transactions or budgets saved as a guest on this device. Would you like to move them into your account?
          </p>
        </div>

        <div className="flex flex-col gap-sm">
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void handleChoice('keep')}
            className="w-full min-h-14 px-2xl rounded-full bg-primary text-on-primary font-label text-label-lg active:scale-95 transition-transform disabled:opacity-60"
          >
            {busy === 'keep' ? 'Moving records...' : 'Yes, keep them'}
          </button>
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void handleChoice('fresh')}
            className="w-full min-h-14 px-2xl rounded-full bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface font-label text-label-lg active:scale-95 transition-transform disabled:opacity-60"
          >
            {busy === 'fresh' ? 'Starting fresh...' : 'Start fresh'}
          </button>
        </div>
      </div>
    </div>
  );
}
