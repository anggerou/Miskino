import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

export interface BadgeProps {
  tone?: 'neutral' | 'primary' | 'warning' | 'income' | 'expense' | 'dark';
  icon?: IconName;
  children: ReactNode;
  className?: string;
}

const TONE_CLASSES = {
  neutral:
    'bg-light-surface-secondary dark:bg-dark-surface-secondary text-light-on-surface-muted dark:text-dark-on-surface-muted',
  primary: 'bg-primary text-on-primary',
  warning: 'bg-warning-surface text-on-warning-surface',
  income:
    'bg-light-income-surface text-light-on-income-surface dark:bg-dark-income-surface dark:text-dark-on-income-surface',
  expense:
    'bg-light-expense-surface text-light-on-expense-surface dark:bg-dark-expense-surface dark:text-dark-on-expense-surface',
  dark: 'bg-dark-surface-secondary text-on-dark-card',
};

export function Badge({ tone = 'neutral', icon, children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-xs px-md py-1 rounded-full font-label text-label-sm whitespace-nowrap ${TONE_CLASSES[tone]} ${className}`}
    >
      {icon && <Icon name={icon} size={14} strokeWidth={2.25} />}
      <span>{children}</span>
    </span>
  );
}

export function WarningPill({ children = 'Please check', className = '' }: { children?: ReactNode; className?: string }) {
  return (
    <Badge tone="warning" icon="warning" className={className}>
      {children}
    </Badge>
  );
}

export function SplitBadge({ className = '' }: { className?: string }) {
  return (
    <Badge tone="primary" className={className}>
      Split
    </Badge>
  );
}
