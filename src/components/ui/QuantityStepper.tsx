import { Icon } from './Icon';

export interface QuantityStepperProps {
  value: number;
  min?: number;
  max?: number;
  onChange: (next: number) => void;
  ariaLabel: string;
}

export function QuantityStepper({
  value,
  min = 0,
  max = 99,
  onChange,
  ariaLabel,
}: QuantityStepperProps) {
  return (
    <div
      className="inline-flex items-center gap-xs rounded-full bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-0.5"
      aria-label={ariaLabel}
    >
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        aria-label={`Decrease ${ariaLabel}`}
        className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full inline-flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-secondary dark:hover:bg-dark-surface-secondary disabled:opacity-30"
      >
        <Icon name="remove" size={18} />
      </button>
      <span className="min-w-[24px] text-center font-label text-label-lg tabular-nums">
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label={`Increase ${ariaLabel}`}
        className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full inline-flex items-center justify-center bg-primary text-on-primary disabled:opacity-30"
      >
        <Icon name="add" size={18} />
      </button>
    </div>
  );
}
