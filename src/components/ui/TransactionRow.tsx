import { Link } from 'react-router-dom';
import type { Category, Transaction } from '../../domain/types';
import { formatDayHeading } from '../../domain/dates';
import { AmountText } from './AmountText';
import { SplitBadge } from './Badge';
import { Icon } from './Icon';

export interface TransactionRowProps {
  tx: Transaction;
  category?: Category;
  showDayLabel?: boolean;
}

export function TransactionRow({ tx, category, showDayLabel = false }: TransactionRowProps) {
  const isIncome = tx.type === 'income';
  const title = tx.merchant || tx.note || category?.name || (isIncome ? 'Income' : 'Expense');
  const subtitleParts: string[] = [category?.name ?? (isIncome ? 'Income' : 'Expense')];
  if (tx.isSplitShare) subtitleParts.push('Your share');
  subtitleParts.push(showDayLabel ? formatDayHeading(tx.date) : tx.time);

  return (
    <li>
      <Link
        to={`/transaction/${tx.id}`}
        className="flex items-center justify-between gap-md min-h-[56px] py-xs rounded-md hover:bg-light-surface-secondary/60 dark:hover:bg-dark-surface-secondary/60 transition-colors -mx-2 px-2"
      >
        <div className="flex items-center gap-md min-w-0">
          <div
            className={[
              'w-12 h-12 rounded-full flex items-center justify-center shrink-0',
              isIncome
                ? 'bg-light-income-surface dark:bg-dark-income-surface text-light-on-income-surface dark:text-dark-on-income-surface'
                : 'bg-light-surface-secondary dark:bg-dark-surface-secondary text-light-on-surface dark:text-dark-on-surface',
            ].join(' ')}
          >
            <Icon name={isIncome ? 'arrow_downward' : category?.icon ?? 'category'} size={22} />
          </div>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-xs min-w-0">
              <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                {title}
              </span>
              {tx.receiptImageId && (
                <Icon
                  name="receipt"
                  size={16}
                  className="text-light-on-surface-muted dark:text-dark-on-surface-muted shrink-0"
                />
              )}
              {tx.isSplitShare && <SplitBadge className="shrink-0" />}
            </div>
            <span className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted truncate">
              {subtitleParts.join(' · ')}
            </span>
          </div>
        </div>
        <AmountText
          amount={tx.amount}
          kind={isIncome ? 'income' : 'expense'}
          className="font-label text-label-lg shrink-0"
        />
      </Link>
    </li>
  );
}
