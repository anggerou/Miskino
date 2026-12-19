import { forwardRef, type InputHTMLAttributes } from 'react';
import { Icon, type IconName } from './Icon';

export interface TextInputPillProps extends InputHTMLAttributes<HTMLInputElement> {
  leadingIcon?: IconName;
  trailingAction?: React.ReactNode;
}

export const TextInputPill = forwardRef<HTMLInputElement, TextInputPillProps>(
  function TextInputPill({ leadingIcon, trailingAction, className = '', ...props }, ref) {
    return (
      <div className="relative flex items-center w-full">
        {leadingIcon && (
          <Icon
            name={leadingIcon}
            size={20}
            className="absolute left-lg text-light-on-surface-muted dark:text-dark-on-surface-muted pointer-events-none"
          />
        )}
        <input
          ref={ref}
          className={[
            'w-full min-h-[48px] rounded-full bg-light-surface-secondary dark:bg-dark-surface-secondary',
            'text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-muted dark:placeholder:text-dark-on-surface-muted',
            'text-body-md font-body border border-transparent focus:border-light-outline dark:focus:border-dark-outline transition-colors',
            leadingIcon ? 'pl-12' : 'pl-lg',
            trailingAction ? 'pr-12' : 'pr-lg',
            className,
          ].join(' ')}
          {...props}
        />
        {trailingAction && <div className="absolute right-2 flex items-center">{trailingAction}</div>}
      </div>
    );
  }
);
