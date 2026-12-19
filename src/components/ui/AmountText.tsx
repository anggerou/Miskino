import { Icon } from './Icon';
import { formatRp } from '../../domain/money';

export { formatRp };

export interface AmountTextProps {
  amount: number; // integer Rp
  kind?: 'income' | 'expense' | 'neutral';
  showSign?: boolean;
  showIcon?: boolean;
  onDarkCard?: boolean;
  className?: string;
}

export function AmountText({
  amount,
  kind = 'neutral',
  showSign = kind !== 'neutral',
  showIcon = false,
  onDarkCard = false,
  className = '',
}: AmountTextProps) {
  const sign = showSign ? (kind === 'income' ? '+' : kind === 'expense' ? '-' : amount < 0 ? '-' : '') : '';
  const colorClass = onDarkCard
    ? kind === 'income'
      ? 'text-primary'
      : 'text-on-dark-card'
    : kind === 'income'
      ? 'text-light-income-text dark:text-dark-income-text'
      : kind === 'expense'
        ? 'text-light-expense-text dark:text-dark-expense-text'
        : 'text-light-on-surface dark:text-dark-on-surface';

  return (
    <span className={`inline-flex items-center gap-xs tabular-nums ${colorClass} ${className}`}>
      {showIcon && kind === 'income' && <Icon name="arrow_downward" size={16} />}
      {showIcon && kind === 'expense' && <Icon name="arrow_upward" size={16} />}
      <span>
        {sign}
        {formatRp(amount)}
      </span>
    </span>
  );
}
