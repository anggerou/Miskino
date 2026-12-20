import type { AnchorHTMLAttributes, MouseEvent } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { shouldOpenInNewTab } from '../../lib/navigation';

export interface AppLinkProps extends Omit<LinkProps, 'to'> {
  to: string;
  sameTab?: boolean;
}

export function AppLink({
  to,
  sameTab = false,
  onClick,
  children,
  'aria-label': ariaLabel,
  ...rest
}: AppLinkProps & AnchorHTMLAttributes<HTMLAnchorElement>) {
  const newTab = !sameTab && shouldOpenInNewTab();

  if (newTab) {
    const resolvedAriaLabel = ariaLabel ? `${ariaLabel} (opens in a new tab)` : undefined;
    return (
      <a
        href={to}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={resolvedAriaLabel}
        onClick={(e: MouseEvent<HTMLAnchorElement>) => {
          onClick?.(e);
        }}
        {...rest}
      >
        {children}
        {!ariaLabel && <span className="sr-only"> (opens in a new tab)</span>}
      </a>
    );
  }

  return (
    <Link to={to} aria-label={ariaLabel} onClick={onClick} {...rest}>
      {children}
    </Link>
  );
}
