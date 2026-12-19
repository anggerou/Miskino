export interface ProgressBarProps {
  value: number; // 0 to 100+
  tone?: 'primary' | 'warning' | 'danger' | 'dark';
  ariaLabel: string;
  className?: string;
  trackClassName?: string;
}

const FILL_CLASSES = {
  primary: 'bg-primary',
  warning: 'bg-amber-400',
  danger: 'bg-light-expense-text dark:bg-dark-expense-text',
  dark: 'bg-dark-card dark:bg-dark-on-surface',
};

export function ProgressBar({
  value,
  tone = 'primary',
  ariaLabel,
  className = '',
  trackClassName = 'bg-light-outline dark:bg-dark-outline',
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-label={ariaLabel}
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`w-full h-3 rounded-full overflow-hidden ${trackClassName} ${className}`}
    >
      <div
        className={`h-full rounded-full transition-all duration-surface-enter ease-surface-enter ${FILL_CLASSES[tone]}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
