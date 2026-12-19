import { Icon } from './Icon';

export interface AvatarCircleProps {
  initials: string;
  size?: 'sm' | 'md' | 'lg';
  selected?: boolean;
  tone?: 'neutral' | 'primary' | 'dark';
  onRemove?: () => void;
  removeLabel?: string;
}

const SIZE_CLASSES = {
  sm: 'w-9 h-9 text-label-sm',
  md: 'w-12 h-12 text-label-md',
  lg: 'w-14 h-14 text-title-md',
};

const TONE_CLASSES = {
  neutral:
    'bg-light-surface-secondary dark:bg-dark-surface-secondary text-light-on-surface dark:text-dark-on-surface',
  primary: 'bg-primary text-on-primary',
  dark: 'bg-dark-card text-on-dark-card dark:bg-dark-on-surface dark:text-dark-surface',
};

export function AvatarCircle({
  initials,
  size = 'md',
  selected = false,
  tone = 'neutral',
  onRemove,
  removeLabel,
}: AvatarCircleProps) {
  return (
    <span className="relative inline-flex shrink-0">
      <span
        className={[
          'inline-flex items-center justify-center rounded-full font-label font-semibold select-none',
          SIZE_CLASSES[size],
          selected ? TONE_CLASSES.primary : TONE_CLASSES[tone],
        ].join(' ')}
      >
        {initials.slice(0, 2)}
      </span>
      {selected && (
        <span
          className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-dark-card text-on-dark-card border-2 border-light-surface dark:border-dark-surface inline-flex items-center justify-center"
          aria-hidden="true"
        >
          <Icon name="check" size={11} strokeWidth={3} />
        </span>
      )}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={removeLabel ?? `Remove ${initials}`}
          className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-dark-card text-on-dark-card border-2 border-light-surface dark:border-dark-surface inline-flex items-center justify-center"
        >
          <Icon name="close" size={14} strokeWidth={2.5} />
        </button>
      )}
    </span>
  );
}
