import { motion, useReducedMotion } from 'framer-motion';
import { Icon } from './Icon';

export interface NumericKeypadProps {
  onDigit: (value: string) => void;
  onBackspace: () => void;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0'];

export function NumericKeypad({ onDigit, onBackspace }: NumericKeypadProps) {
  const reducedMotion = useReducedMotion();

  return (
    <section aria-label="Number pad" className="grid grid-cols-3 gap-sm">
      {KEYS.map((key) => (
        <motion.button
          key={key}
          type="button"
          whileTap={reducedMotion ? undefined : { scale: 0.94 }}
          transition={{ duration: 0.09, ease: 'easeOut' }}
          onClick={() => onDigit(key)}
          className={[
            'min-h-[56px] rounded-full bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface select-none',
            key === '000' ? 'font-title text-title-md' : 'font-headline text-headline-md',
          ].join(' ')}
        >
          {key}
        </motion.button>
      ))}
      <motion.button
        type="button"
        whileTap={reducedMotion ? undefined : { scale: 0.94 }}
        transition={{ duration: 0.09, ease: 'easeOut' }}
        onClick={onBackspace}
        aria-label="Delete digit"
        className="min-h-[56px] rounded-full bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface inline-flex items-center justify-center select-none"
      >
        <Icon name="backspace" size={24} />
      </motion.button>
    </section>
  );
}
