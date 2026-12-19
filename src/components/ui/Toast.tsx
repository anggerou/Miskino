import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useUiStore } from '../../stores/useUiStore';
import { Icon } from './Icon';

export function ToastViewport() {
  const toast = useUiStore((s) => s.toast);
  const clearToast = useUiStore((s) => s.clearToast);
  const reducedMotion = useReducedMotion();

  return (
    <div
      aria-live="polite"
      className="fixed top-4 inset-x-0 z-50 flex justify-center px-page pointer-events-none max-w-[430px] mx-auto"
    >
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -16, scale: 0.96 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
            className="pointer-events-auto inline-flex items-center gap-sm px-lg py-md rounded-full bg-dark-card text-on-dark-card shadow-floating-nav text-label-md"
          >
            {toast.tone === 'success' && <Icon name="check_circle" size={18} className="text-primary" />}
            {toast.tone === 'warning' && <Icon name="warning" size={18} className="text-amber-300" />}
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={clearToast}
              aria-label="Dismiss notification"
              className="ml-xs opacity-70 hover:opacity-100"
            >
              <Icon name="close" size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
