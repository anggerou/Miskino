import { useEffect, type ReactNode } from 'react';
import { AnimatePresence, motion, useDragControls, useReducedMotion } from 'framer-motion';

export interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  className?: string;
}

export function BottomSheet({ open, onClose, title, children, className = '' }: BottomSheetProps) {
  const reducedMotion = useReducedMotion();
  const dragControls = useDragControls();

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center max-w-[430px] mx-auto"
          role="dialog"
          aria-modal="true"
          aria-label={title ?? 'Sheet'}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
          />
          <motion.div
            drag="y"
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.45 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 90 || info.velocity.y > 500) {
                onClose();
              }
            }}
            initial={reducedMotion ? { opacity: 0 } : { y: '100%' }}
            animate={reducedMotion ? { opacity: 1 } : { y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { y: '100%' }}
            transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
            className={`relative z-10 w-full max-h-[92dvh] rounded-t-[32px] bg-light-surface dark:bg-dark-surface flex flex-col overflow-hidden ${className}`}
          >
            <div
              onPointerDown={(e) => dragControls.start(e)}
              className="px-page pt-md pb-sm flex flex-col gap-md shrink-0 touch-none cursor-grab active:cursor-grabbing"
            >
              <div className="flex justify-center" aria-hidden="true">
                <div className="w-10 h-1.5 rounded-full bg-light-outline dark:bg-dark-outline" />
              </div>
              {title && (
                <h2 className="text-headline-md font-headline text-light-on-surface dark:text-dark-on-surface">
                  {title}
                </h2>
              )}
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y px-page pb-safe pt-xs flex flex-col gap-lg">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
