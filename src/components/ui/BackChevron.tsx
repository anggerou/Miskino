import type { ButtonHTMLAttributes } from 'react';
import { Icon } from './Icon';

export interface BackChevronProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  'aria-label'?: string;
}

export function BackChevron({
  'aria-label': ariaLabel = 'Back',
  className = '',
  type = 'button',
  ...props
}: BackChevronProps) {
  return (
    <button
      type={type}
      aria-label={ariaLabel}
      className={[
        'inline-flex items-center justify-center w-11 h-11 -ml-2.5 shrink-0',
        'bg-transparent text-light-on-surface dark:text-dark-on-surface',
        'hover:opacity-70 active:opacity-50 transition-opacity duration-state-change ease-state-change',
        className,
      ].join(' ')}
      {...props}
    >
      <Icon name="chevron_left" size={20} />
    </button>
  );
}
