import { useLocation, useNavigate } from 'react-router-dom';
import { AmountText, Badge, Card, SuccessView } from '../../components/ui';
import { formatDayHeading } from '../../domain/dates';
import type { Transaction } from '../../domain/types';
import { useScanStore } from '../../stores/useScanStore';

interface ScanSavedState {
  tx?: Transaction;
  categoryName?: string;
  previewUrl?: string | null;
}

export function ScanSavedPage() {
  const navigate = useNavigate();
  const state = (useLocation().state as ScanSavedState | null) ?? {};
  const sessionCount = useScanStore((s) => s.sessionCount);
  const clearCapture = useScanStore((s) => s.clearCapture);

  const tx = state.tx;

  return (
    <SuccessView
      title="Receipt added"
      subtitle={
        tx?.merchant
          ? `${tx.merchant} is saved with your photo attached.`
          : 'Your receipt is saved and your balance is updated.'
      }
      topBadge={
        sessionCount > 1 ? (
          <Badge tone="neutral" icon="layers">
            {sessionCount} receipts added
          </Badge>
        ) : undefined
      }
      summary={
        tx ? (
          <Card variant="secondary" className="flex items-center justify-between gap-md text-left">
            <div className="flex items-center gap-md min-w-0">
              {state.previewUrl && (
                <img
                  src={state.previewUrl}
                  alt="Saved receipt"
                  className="w-12 h-14 rounded-sm object-cover shrink-0 border border-light-outline dark:border-dark-outline"
                />
              )}
              <div className="flex flex-col min-w-0">
                <span className="font-title text-title-md truncate">
                  {tx.merchant ?? tx.note}
                </span>
                <span className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted truncate">
                  {state.categoryName ?? 'Food'} · {formatDayHeading(tx.date)}
                </span>
              </div>
            </div>
            <AmountText amount={tx.amount} kind="expense" className="font-label text-label-lg shrink-0" />
          </Card>
        ) : undefined
      }
      primaryLabel="Done"
      onPrimary={() => {
        clearCapture();
        navigate('/', { replace: true });
      }}
      secondaryLabel="Scan another receipt"
      onSecondary={() => {
        clearCapture();
        navigate('/scan', { replace: true });
      }}
    />
  );
}
