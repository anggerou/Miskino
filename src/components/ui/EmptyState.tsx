import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

export interface EmptyStateProps {
  icon: IconName;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="rounded-lg bg-light-surface-secondary dark:bg-dark-surface-secondary p-2xl flex flex-col items-center text-center gap-md">
      <div className="w-14 h-14 rounded-full bg-light-surface dark:bg-dark-surface text-light-on-surface-muted dark:text-dark-on-surface-muted inline-flex items-center justify-center">
        <Icon name={icon} size={26} />
      </div>
      <div className="flex flex-col gap-xs max-w-[280px]">
        <h3 className="text-title-md font-title text-light-on-surface dark:text-dark-on-surface">
          {title}
        </h3>
        <p className="text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
          {description}
        </p>
      </div>
      {action && <div className="pt-xs">{action}</div>}
    </div>
  );
}
