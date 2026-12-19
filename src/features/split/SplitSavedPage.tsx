import { useLocation, useNavigate } from 'react-router-dom';
import { AvatarCircle, Card, SuccessView } from '../../components/ui';
import { formatRp } from '../../domain/money';
import type { DebtRecord } from '../../domain/types';
import { useDataStore } from '../../stores/useDataStore';
import { useScanStore } from '../../stores/useScanStore';
import { useSplitStore } from '../../stores/useSplitStore';

interface SplitSavedState {
  recordedAmount?: number;
  categoryName?: string;
  debts?: DebtRecord[];
}

export function SplitSavedPage() {
  const navigate = useNavigate();
  const state = (useLocation().state as SplitSavedState | null) ?? {};

  const people = useDataStore((s) => s.people);
  const allDebts = useDataStore((s) => s.debts);
  const markDebtPaid = useDataStore((s) => s.markDebtPaid);
  const resetSplit = useSplitStore((s) => s.reset);
  const clearCapture = useScanStore((s) => s.clearCapture);

  const ids = new Set((state.debts ?? []).map((d) => d.id));
  const debts = allDebts.filter((d) => ids.has(d.id));
  const waitingTotal = debts.filter((d) => d.status === 'pending').reduce((a, d) => a + d.amount, 0);

  return (
    <SuccessView
      title="Split bill saved"
      subtitle={`${formatRp(state.recordedAmount ?? 0)} recorded under ${state.categoryName ?? 'Food'}`}
      summary={
        debts.length > 0 ? (
          <Card variant="secondary" className="flex flex-col gap-md text-left">
            <div className="flex items-center justify-between">
              <span className="font-title text-title-md">Waiting for payment</span>
              <span className="font-label text-label-lg tabular-nums">
                {formatRp(waitingTotal)}
              </span>
            </div>
            {debts.map((debt) => {
              const p = people.find((x) => x.id === debt.personId);
              return (
                <div key={debt.id} className="flex items-center justify-between gap-sm">
                  <div className="flex items-center gap-sm min-w-0">
                    <AvatarCircle initials={p?.initials ?? 'FR'} size="sm" />
                    <div className="flex flex-col min-w-0">
                      <span className="font-label text-label-md truncate">{p?.name ?? 'Friend'}</span>
                      <span className="text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
                        {formatRp(debt.amount)}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void markDebtPaid(debt.id, debt.status !== 'paid')}
                    className={[
                      'min-h-[40px] px-md rounded-full font-label text-label-sm shrink-0',
                      debt.status === 'paid'
                        ? 'bg-light-income-surface text-light-on-income-surface'
                        : 'bg-light-surface dark:bg-dark-surface',
                    ].join(' ')}
                  >
                    {debt.status === 'paid' ? 'Paid' : 'Mark as paid'}
                  </button>
                </div>
              );
            })}
          </Card>
        ) : undefined
      }
      primaryLabel="Done"
      onPrimary={() => {
        resetSplit();
        clearCapture();
        navigate('/', { replace: true });
      }}
      secondaryLabel="View money owed"
      onSecondary={() => {
        resetSplit();
        clearCapture();
        navigate('/money-owed', { replace: true });
      }}
    />
  );
}
