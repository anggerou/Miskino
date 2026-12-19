export interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  ariaLabel: string;
  disabled?: boolean;
}

export function ToggleSwitch({ checked, onChange, ariaLabel, disabled = false }: ToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center justify-center min-w-[52px] min-h-[48px] shrink-0 disabled:opacity-45"
    >
      <span
        className={[
          'relative inline-flex items-center w-[52px] h-[32px] rounded-full p-1 transition-colors duration-state-change ease-state-change',
          checked ? 'bg-primary' : 'bg-light-outline dark:bg-dark-outline',
        ].join(' ')}
      >
        <span
          className={[
            'w-6 h-6 rounded-full transition-transform duration-state-change ease-state-change',
            checked ? 'translate-x-5 bg-on-primary' : 'translate-x-0 bg-white dark:bg-dark-on-surface',
          ].join(' ')}
        />
      </span>
    </button>
  );
}
