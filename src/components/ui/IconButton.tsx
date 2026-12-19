import type { ButtonHTMLAttributes } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Icon, type IconName } from './Icon';

export interface IconButtonProps
  extends Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    'onDrag' | 'onDragStart' | 'onDragEnd' | 'onAnimationStart'
  > {
  icon: IconName;
  'aria-label': string;
  variant?: 'secondary' | 'ghost' | 'dark' | 'primary' | 'camera';
  size?: number;
}

const VARIANT_CLASSES = {
  secondary:
    'bg-light-surface-secondary dark:bg-dark-surface-secondary text-light-on-surface dark:text-dark-on-surface hover:bg-light-outline dark:hover:bg-dark-outline',
  ghost:
    'bg-transparent text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-secondary dark:hover:bg-dark-surface-secondary',
  dark: 'bg-dark-card text-on-dark-card hover:opacity-90',
  primary: 'bg-primary text-on-primary hover:brightness-95',
  camera: 'bg-black/45 text-white hover:bg-black/60 backdrop-blur-sm',
};

export function IconButton({
  icon,
  variant = 'secondary',
  size = 22,
  className = '',
  disabled,
  type = 'button',
  ...props
}: IconButtonProps) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.button
      type={type}
      disabled={disabled}
      whileTap={disabled || reducedMotion ? undefined : { scale: 0.94 }}
      transition={{ duration: 0.12, ease: 'easeOut' }}
      className={[
        'inline-flex items-center justify-center w-12 h-12 rounded-full shrink-0 transition-colors duration-state-change ease-state-change disabled:opacity-45',
        VARIANT_CLASSES[variant],
        className,
      ].join(' ')}
      {...props}
    >
      <Icon name={icon} size={size} />
    </motion.button>
  );
}
