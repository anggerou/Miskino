import type { ReactNode } from 'react';
import { IconButton } from '../ui/IconButton';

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
        {onBack && <IconButton icon="arrow_back" aria-label="Go back" onClick={onBack} />}
        {onClose && <IconButton icon="close" aria-label="Close" onClick={onClose} />}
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
