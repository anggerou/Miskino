import { motion, useReducedMotion } from 'framer-motion';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  ariaLabel?: string;
}

export interface PillSegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  layoutId?: string;
  variant?: 'default' | 'dark' | 'camera';
  className?: string;
}

export function PillSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  layoutId,
  variant = 'default',
  className = '',
}: PillSegmentedControlProps<T>) {
  const reducedMotion = useReducedMotion();

  const containerClass =
    variant === 'camera'
      ? 'bg-black/45 border border-white/15 backdrop-blur-sm'
      : variant === 'dark'
        ? 'bg-dark-surface-secondary border border-dark-outline'
        : 'bg-light-surface-secondary dark:bg-dark-surface-secondary';

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex items-center p-1 rounded-full gap-0.5 ${containerClass} ${className}`}
    >
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={selected}
            className="relative px-4 py-1.5 min-h-[34px] rounded-full font-label text-label-md whitespace-nowrap transition-colors"
            aria-label={opt.ariaLabel ?? opt.label}
            onClick={() => onChange(opt.value)}
            className={[
              'relative flex-1 min-h-[42px] min-w-[48px] px-md rounded-full font-label text-label-md transition-colors duration-state-change ease-state-change whitespace-nowrap flex items-center justify-center',
              selected
                ? 'text-on-primary'
                : variant === 'camera' || variant === 'dark'
                  ? 'text-white/80 hover:text-white'
                  : 'text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface',
            ].join(' ')}
          >
            {selected && (
              <motion.span
                layoutId={layoutId}
                transition={
                  reducedMotion ? { duration: 0 } : { duration: 0.18, ease: [0.2, 0.8, 0.2, 1] }
                }
                className="absolute inset-0 rounded-full bg-primary"
                aria-hidden="true"
              />
            )}
            <span className="relative z-10">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
