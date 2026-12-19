import type { ReactNode } from 'react';
import { BottomTabBar } from './BottomTabBar';

export interface AppShellProps {
  children: ReactNode;
  showTabBar?: boolean;
  className?: string;
}

export function AppShell({ children, showTabBar = true, className = '' }: AppShellProps) {
  return (
    <div
      className={[
        'w-full flex-1 flex flex-col px-page pt-safe gap-section',
        showTabBar ? 'pb-safe-nav' : 'pb-safe',
        className,
      ].join(' ')}
    >
      {children}
      {showTabBar && <BottomTabBar />}
    </div>
  );
}
