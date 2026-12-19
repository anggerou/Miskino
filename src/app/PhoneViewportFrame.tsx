import type { ReactNode } from 'react';
import { Icon } from '../components/ui/Icon';

export function PhoneViewportFrame({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-[100dvh] w-full bg-light-surface dark:bg-dark-surface sm:bg-light-surface-secondary sm:dark:bg-[#08080A] flex items-stretch sm:items-start justify-center sm:py-6 sm:px-6 gap-8">
      <div
        id="app-frame"
        className="relative w-full max-w-[430px] min-h-[100dvh] sm:min-h-[844px] bg-light-surface dark:bg-dark-surface sm:rounded-[36px] sm:border sm:border-light-outline sm:dark:border-dark-outline sm:overflow-x-clip flex flex-col"
      >
        {children}
      </div>

      {/* Calm desktop-only side note (never a desktop layout) */}
      <aside
        aria-label="Mobile experience hint"
        className="hidden lg:flex flex-col gap-md w-60 pt-10 sticky top-6 text-light-on-surface dark:text-dark-on-surface"
      >
        <div className="rounded-lg bg-light-surface dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline p-xl flex flex-col gap-md">
          <div className="w-12 h-12 rounded-full bg-primary text-on-primary inline-flex items-center justify-center">
            <Icon name="qr_code" size={24} />
          </div>
          <div className="flex flex-col gap-xs">
            <p className="text-title-md font-title">Best on your phone</p>
            <p className="text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Miskino is designed for mobile screens (360–430px). Open this URL on your phone or add it to your home screen.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
