import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export type ButtonVariant = 'primary' | 'dark' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'md' | 'lg';

export interface ButtonProps
  extends Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    'onDrag' | 'onDragStart' | 'onDragEnd' | 'onAnimationStart'
  > {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary hover:brightness-95',
  dark: 'bg-dark-card text-on-dark-card dark:bg-dark-on-surface dark:text-dark-surface hover:opacity-90',
  secondary:
    'bg-light-surface-secondary text-light-on-surface dark:bg-dark-surface-secondary dark:text-dark-on-surface hover:bg-light-outline dark:hover:bg-dark-outline',
  ghost:
    'bg-transparent text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-secondary dark:hover:bg-dark-surface-secondary',
  danger:
    'bg-light-expense-surface text-light-on-expense-surface dark:bg-dark-expense-surface dark:text-dark-on-expense-surface hover:opacity-90',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: 'min-h-[44px] px-lg text-label-md',
  lg: 'min-h-[48px] px-xl text-label-lg',
};

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  leadingIcon,
  trailingIcon,
  className = '',
  children,
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.button
      type={type}
      disabled={disabled}
      whileTap={disabled || reducedMotion ? undefined : { scale: 0.97 }}
      transition={{ duration: 0.12, ease: 'easeOut' }}
      className={[
        'inline-flex items-center justify-center gap-sm rounded-full font-label whitespace-nowrap transition-colors duration-state-change ease-state-change',
        'disabled:opacity-45 disabled:pointer-events-none select-none',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth ? 'w-full' : '',
        className,
      ].join(' ')}
      {...props}
    >
      {leadingIcon}
      <span>{children}</span>
      {trailingIcon}
    </motion.button>
  );
}
