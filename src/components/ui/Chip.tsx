import type { ButtonHTMLAttributes } from 'react';
import { Icon, type IconName } from './Icon';

export interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  icon?: IconName;
  showCheckWhenSelected?: boolean;
}

export function Chip({
  selected = false,
  icon,
  showCheckWhenSelected = true,
  className = '',
  children,
  type = 'button',
  ...props
}: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={[
        'inline-flex items-center justify-center gap-xs min-h-[34px] px-4 py-1.5 rounded-full font-label text-label-md whitespace-nowrap transition-colors duration-state-change ease-state-change shrink-0',
        selected
          ? 'bg-primary text-on-primary'
          : 'bg-light-surface-secondary dark:bg-dark-surface-secondary text-light-on-surface dark:text-dark-on-surface hover:bg-light-outline dark:hover:bg-dark-outline',
        className,
      ].join(' ')}
      {...props}
    >
      {selected && showCheckWhenSelected && <Icon name="check" size={16} strokeWidth={2.5} />}
      {!selected && icon && <Icon name={icon} size={18} />}
      <span>{children}</span>
    </button>
  );
}
