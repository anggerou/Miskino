import type { ButtonHTMLAttributes } from 'react';
import { Icon } from './Icon';

export interface NamePillProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  name: string;
  selected?: boolean;
  removable?: boolean;
  onRemove?: () => void;
}

function truncateName(name: string, maxLen = 12): string {
  const trimmed = name.trim();
  if (trimmed.length <= maxLen) return trimmed;
  return `${trimmed.slice(0, maxLen)}…`;
}

export function NamePill({
  name,
  selected = false,
  removable = false,
  onRemove,
  className = '',
  type = 'button',
  ...props
}: NamePillProps) {
  const displayName = truncateName(name, 12);

  return (
    <button
      type={type}
      aria-pressed={selected}
      aria-label={name}
      className={[
        'inline-flex items-center justify-center gap-xs min-h-[34px] px-4 py-1.5 rounded-full font-label text-label-md whitespace-nowrap transition-colors duration-state-change ease-state-change shrink-0',
        selected
          ? 'bg-primary text-on-primary'
          : 'bg-light-surface-secondary dark:bg-dark-surface-secondary text-light-on-surface dark:text-dark-on-surface hover:bg-light-outline dark:hover:bg-dark-outline',
        className,
      ].join(' ')}
      {...props}
    >
      {selected && <Icon name="check" size={16} strokeWidth={2.5} />}
      <span>{displayName}</span>
      {removable && onRemove && (
        <span
          role="button"
          tabIndex={0}
          aria-label={`Remove ${name}`}
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              e.stopPropagation();
              onRemove();
            }
          }}
          className="inline-flex items-center justify-center ml-0.5 hover:opacity-70"
        >
          <Icon name="close" size={14} />
        </span>
      )}
    </button>
  );
}
