import React, { forwardRef, useState } from 'react';
import { Icon, type IconName } from './Icon';

export interface AuthInputPillProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  id: string;
  label: string;
  icon: IconName;
  error?: string | null;
  hint?: React.ReactNode;
  isPassword?: boolean;
  errorAction?: {
    label: string;
    onClick: () => void;
  };
}

export const AuthInputPill = forwardRef<HTMLInputElement, AuthInputPillProps>(
  function AuthInputPill(
    {
      id,
      label,
      icon,
      error,
      hint,
      isPassword = false,
      errorAction,
      type = 'text',
      className = '',
      ...rest
    },
    ref
  ) {
    const [showPassword, setShowPassword] = useState(false);
    const hasError = Boolean(error);
    const resolvedType = isPassword ? (showPassword ? 'text' : 'password') : type;
    const errorId = `${id}-error`;
    const hintId = `${id}-hint`;

    return (
      <div className="flex flex-col gap-xs">
        <label
          htmlFor={id}
          className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface px-sm"
        >
          {label}
        </label>

        <div
          className={[
            'min-h-12 rounded-full bg-light-surface-secondary dark:bg-dark-surface-secondary flex items-center gap-sm transition-colors',
            isPassword ? 'pl-lg pr-sm' : 'px-lg',
            hasError
              ? 'border-2 border-light-expense-text dark:border-dark-expense-text'
              : 'border border-light-outline dark:border-dark-outline focus-within:border-2 focus-within:border-dark-card dark:focus-within:border-dark-on-surface',
          ].join(' ')}
        >
          <Icon
            name={icon}
            size={20}
            className="text-light-on-surface-muted dark:text-dark-on-surface-muted shrink-0"
          />
          <input
            ref={ref}
            id={id}
            type={resolvedType}
            aria-invalid={hasError ? 'true' : undefined}
            aria-describedby={hasError ? errorId : hint ? hintId : undefined}
            className={[
              'w-full bg-transparent border-0 p-0 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-muted dark:placeholder:text-dark-on-surface-muted focus:outline-none focus:ring-0',
              className,
            ].join(' ')}
            {...rest}
          />
          {isPassword && (
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="w-10 h-10 rounded-full text-light-on-surface-muted dark:text-dark-on-surface-muted inline-flex items-center justify-center shrink-0 active:scale-95 transition-transform"
            >
              <Icon name={showPassword ? 'visibility_off' : 'visibility'} size={20} />
            </button>
          )}
        </div>

        {hasError ? (
          <div id={errorId} role="alert" aria-live="polite" className="flex flex-col gap-sm px-sm">
            <div className="flex items-center gap-xs text-light-expense-text dark:text-dark-expense-text">
              <Icon name="error" size={16} className="shrink-0" />
              <span className="font-label text-label-sm">{error}</span>
            </div>
            {errorAction && (
              <div>
                <button
                  type="button"
                  onClick={errorAction.onClick}
                  className="inline-flex items-center justify-center min-h-10 px-md rounded-full bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline font-label text-label-md text-light-on-surface dark:text-dark-on-surface active:scale-95 transition-transform"
                >
                  {errorAction.label}
                </button>
              </div>
            )}
          </div>
        ) : (
          hint && (
            <div id={hintId} className="px-sm">
              {hint}
            </div>
          )
        )}
      </div>
    );
  }
);
