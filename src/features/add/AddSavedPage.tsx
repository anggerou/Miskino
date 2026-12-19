import { useLocation, useNavigate } from 'react-router-dom';
import { AmountText, Card, Icon, SuccessView } from '../../components/ui';
import { formatDayHeading } from '../../domain/dates';
import type { Transaction } from '../../domain/types';
import type { IconName } from '../../components/ui/Icon';

interface SavedState {
  tx?: Transaction;
  categoryName?: string;
  categoryIcon?: IconName;
  count?: number;
  totalAmount?: number;
}

export function AddSavedPage() {
  const navigate = useNavigate();
  const state = (useLocation().state as SavedState | null) ?? {};

  const tx = state.tx;
  const count = state.count ?? 1;

  return (
    <SuccessView
      title={count > 1 ? `${count} items added to your records` : 'Added to your records'}
      subtitle="Your balance and monthly budget are updated."
      summary={
        tx ? (
          <Card variant="secondary" className="flex items-center justify-between gap-md text-left">
            <div className="flex items-center gap-md min-w-0">
              <div
                className={[
                  'w-12 h-12 rounded-full flex items-center justify-center shrink-0',
                  tx.type === 'income'
                    ? 'bg-light-income-surface dark:bg-dark-income-surface text-light-on-income-surface dark:text-dark-on-income-surface'
                    : 'bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface',
                ].join(' ')}
              >
                <Icon
                  name={tx.type === 'income' ? 'arrow_downward' : state.categoryIcon ?? 'category'}
                  size={22}
                />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-title text-title-md truncate">
                  {state.categoryName ?? tx.note}
                </span>
                <span className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  {formatDayHeading(tx.date)}
                </span>
              </div>
            </div>
            <AmountText
              amount={tx.amount}
              kind={tx.type === 'income' ? 'income' : 'expense'}
              className="font-label text-label-lg shrink-0"
            />
          </Card>
        ) : state.totalAmount != null ? (
          <Card variant="secondary" className="flex items-center justify-between">
            <span className="font-title text-title-md">{count} transactions</span>
            <AmountText amount={state.totalAmount} kind="expense" className="font-label text-label-lg" />
          </Card>
        ) : undefined
      }
      primaryLabel="Done"
      onPrimary={() => navigate('/', { replace: true })}
      secondaryLabel="Add another"
      onSecondary={() => navigate('/add', { replace: true })}
    />
  );
}
