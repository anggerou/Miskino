import type { HTMLAttributes } from 'react';

export type CardVariant = 'hero' | 'secondary' | 'surface' | 'warning' | 'option';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
}

const VARIANT_CLASSES: Record<CardVariant, string> = {
  hero: 'rounded-xl bg-dark-card text-on-dark-card p-2xl',
  secondary:
    'rounded-[24px] bg-light-surface-secondary dark:bg-dark-surface-secondary text-light-on-surface dark:text-dark-on-surface px-5 py-4',
  surface:
    'rounded-[24px] bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline px-5 py-4',
  warning: 'rounded-[24px] bg-warning-surface text-on-warning-surface px-5 py-4',
  option:
    'rounded-[24px] bg-light-surface-secondary dark:bg-dark-surface-secondary text-light-on-surface dark:text-dark-on-surface px-5 py-4',
};

export function Card({ variant = 'secondary', className = '', children, ...props }: CardProps) {
  return (
    <div className={`${VARIANT_CLASSES[variant]} ${className}`} {...props}>
      {children}
    </div>
  );
}
