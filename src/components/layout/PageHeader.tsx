import { useEffect, useState, type ReactNode } from 'react';
import { BackChevron } from '../ui/BackChevron';
import { Icon } from '../ui/Icon';

export interface PageHeaderProps {
  title?: string;
  largeTitle?: boolean;
  onBack?: () => void;
  onClose?: () => void;
  trailing?: ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  largeTitle = false,
  onBack,
  onClose,
  trailing,
  className = '',
}: PageHeaderProps) {
  const [scrolled, setScrolled] = useState(false);
  const [showInlineTitle, setShowInlineTitle] = useState(!largeTitle);

  useEffect(() => {
    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const y = window.scrollY;
        setScrolled(y > 4);
        if (largeTitle) {
          setShowInlineTitle(y > 32);
        }
      });
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [largeTitle]);

  return (
    <>
      <header
        className={[
          'sticky top-0 z-30 -mx-page px-page pt-[env(safe-area-inset-top)] ios-blur-surface transition-colors duration-state-change',
          scrolled
            ? 'border-b-[0.5px] border-light-outline dark:border-dark-outline'
            : 'border-b-[0.5px] border-transparent',
          className,
        ].join(' ')}
      >
        <div className="relative h-[44px] flex items-center justify-between gap-sm">
          <div className="flex items-center min-w-[44px] shrink-0">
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
          </div>

          {title && (
            <div
              className={[
                'absolute inset-x-12 text-center pointer-events-none transition-opacity duration-state-change',
                showInlineTitle ? 'opacity-100' : 'opacity-0',
              ].join(' ')}
              aria-hidden={largeTitle ? true : undefined}
            >
              {largeTitle ? (
                <span className="block font-title text-[17px] leading-[22px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                  {title}
                </span>
              ) : (
                <h1 className="font-title text-[17px] leading-[22px] font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                  {title}
                </h1>
              )}
            </div>
          )}

          <div className="flex items-center justify-end min-w-[44px] shrink-0 gap-xs">
            {trailing}
          </div>
        </div>
      </header>

      {largeTitle && title && (
        <div className="pt-xs pb-xs">
          <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface truncate">
            {title}
          </h1>
        </div>
      )}
    </>
  );
}
