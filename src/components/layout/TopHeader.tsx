import type { ReactNode } from 'react';
import { BackChevron } from '../ui/BackChevron';
import { Icon } from '../ui/Icon';

export interface TopHeaderProps {
  title?: string;
  onBack?: () => void;
  onClose?: () => void;
  trailing?: ReactNode;
  className?: string;
}

export function TopHeader({ title, onBack, onClose, trailing, className = '' }: TopHeaderProps) {
  return (
    <header className={`flex items-center justify-between gap-md min-h-[48px] ${className}`}>
      <div className="flex items-center gap-md min-w-0">
        {onBack && <BackChevron onClick={onBack} />}
        {onClose && (
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="inline-flex items-center justify-center w-11 h-11 -ml-2.5 shrink-0 bg-transparent text-light-on-surface dark:text-dark-on-surface hover:opacity-70 active:opacity-50 transition-opacity duration-state-change ease-state-change"
          >
            <Icon name="close" size={20} />
          </button>
        )}
        {title && (
          <h1 className="text-headline-md font-headline text-light-on-surface dark:text-dark-on-surface truncate">
            {title}
          </h1>
        )}
      </div>
      {trailing && <div className="shrink-0 flex items-center gap-sm">{trailing}</div>}
    </header>
  );
}
