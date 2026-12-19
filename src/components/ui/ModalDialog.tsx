import { useEffect, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

export interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  actions?: ReactNode;
}

export function ModalDialog({
  open,
  onClose,
  title,
  description,
  children,
  actions,
}: ModalDialogProps) {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-page max-w-[430px] mx-auto"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
          />
          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 12 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
            className="relative z-10 w-full rounded-xl bg-light-surface dark:bg-dark-surface-secondary p-2xl flex flex-col gap-lg"
          >
            <div className="flex flex-col gap-xs">
              <h2 className="text-headline-md font-headline text-light-on-surface dark:text-dark-on-surface">
                {title}
              </h2>
              {description && (
                <p className="text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  {description}
                </p>
              )}
            </div>
            {children}
            {actions && <div className="flex flex-col gap-sm pt-xs">{actions}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
