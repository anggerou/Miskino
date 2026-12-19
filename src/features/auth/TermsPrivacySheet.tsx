import { BottomSheet } from '../../components/layout';
import { Button } from '../../components/ui';

interface TermsPrivacySheetProps {
  open: boolean;
  mode: 'terms' | 'privacy';
  onClose: () => void;
}

export function TermsPrivacySheet({ open, mode, onClose }: TermsPrivacySheetProps) {
  const isTerms = mode === 'terms';

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={isTerms ? 'Terms of use' : 'Privacy policy'}
    >
      <div className="flex flex-col gap-md pb-lg">
        {isTerms ? (
          <>
            <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Miskino is a personal finance tracker designed to help you log expenses, income, budgets, and shared bills.
            </p>
            <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Your records and account credentials are stored locally on this device. You are responsible for keeping a backup using Export in Settings.
            </p>
          </>
        ) : (
          <>
            <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Miskino stores your transactions, receipt photos, budgets, and local account profile directly in your browser&apos;s IndexedDB on this device.
            </p>
            <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Passwords are salted and hashed with PBKDF2 before saving. No personal financial data is sent to third-party servers.
            </p>
          </>
        )}
        <Button type="button" onClick={onClose} className="w-full mt-sm">
          Got it
        </Button>
      </div>
    </BottomSheet>
  );
}
