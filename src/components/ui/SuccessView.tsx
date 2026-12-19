import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Button } from './Button';
import { Icon } from './Icon';

export interface SuccessViewProps {
  title: string;
  subtitle: string;
  topBadge?: ReactNode;
  summary?: ReactNode;
  primaryLabel: string;
  onPrimary: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}

export function SuccessView({
  title,
  subtitle,
  topBadge,
  summary,
  primaryLabel,
  onPrimary,
  secondaryLabel,
  onSecondary,
}: SuccessViewProps) {
  const reducedMotion = useReducedMotion();

  return (
    <div className="flex-1 min-h-[100dvh] px-page pt-safe pb-safe flex flex-col justify-between gap-2xl">
      <div className="flex-1 flex flex-col items-center justify-center text-center gap-xl">
        {topBadge}
        <motion.div
          initial={reducedMotion ? undefined : { scale: 0.7, opacity: 0 }}
          animate={reducedMotion ? undefined : { scale: 1, opacity: 1 }}
          transition={{ duration: 0.32, ease: [0.2, 0.8, 0.2, 1] }}
          className="w-24 h-24 rounded-full bg-primary text-on-primary inline-flex items-center justify-center"
        >
          <Icon name="check" size={44} strokeWidth={2.75} />
        </motion.div>
        <div className="flex flex-col gap-xs max-w-[300px]">
          <h1 className="font-headline text-headline-lg-mobile text-light-on-surface dark:text-dark-on-surface">
            {title}
          </h1>
          <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
            {subtitle}
          </p>
        </div>
        {summary && <div className="w-full">{summary}</div>}
      </div>

      <footer className="flex flex-col gap-sm pb-md">
        <Button fullWidth size="lg" onClick={onPrimary}>
          {primaryLabel}
        </Button>
        {secondaryLabel && onSecondary && (
          <Button fullWidth size="lg" variant="secondary" onClick={onSecondary}>
            {secondaryLabel}
          </Button>
        )}
      </footer>
    </div>
  );
}
