import { Icon } from './Icon';

const STEPS = ['People', 'Items', 'Summary', 'Save'];

export function StepProgressBar({ currentStep }: { currentStep: 0 | 1 | 2 | 3 }) {
  return (
    <nav aria-label="Split bill steps" className="grid grid-cols-4 gap-xs">
      {STEPS.map((label, idx) => {
        const isActive = idx === currentStep;
        const isDone = idx < currentStep;
        return (
          <div key={label} className="flex flex-col items-center gap-1">
            <div
              className={[
                'w-full h-1.5 rounded-full transition-colors',
                isActive || isDone ? 'bg-primary' : 'bg-light-outline dark:bg-dark-outline',
              ].join(' ')}
            />
            <span
              className={[
                'inline-flex items-center gap-0.5 text-label-sm font-label',
                isActive
                  ? 'text-light-on-surface dark:text-dark-on-surface font-semibold'
                  : 'text-light-on-surface-muted dark:text-dark-on-surface-muted',
              ].join(' ')}
            >
              {isDone && <Icon name="check" size={12} strokeWidth={3} />}
              {label}
            </span>
          </div>
        );
      })}
    </nav>
  );
}
