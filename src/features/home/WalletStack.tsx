import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion, type PanInfo } from 'framer-motion';
import { Icon, type IconName } from '../../components/ui';
import { formatRp } from '../../domain/money';
import type { Wallet, WalletKind } from '../../domain/types';

const KIND_META: Record<
  WalletKind,
  { label: string; icon: IconName; accent: string; cardClass: string; mutedClass: string }
> = {
  cash: {
    label: 'Cash',
    icon: 'payments',
    accent: 'bg-black/10 text-on-primary',
    cardClass: 'bg-wallet-cash text-on-primary border border-black/10',
    mutedClass: 'text-on-primary/75',
  },
  bank: {
    label: 'Bank account',
    icon: 'account_balance',
    accent: 'bg-white/15 text-on-dark-card',
    cardClass: 'bg-wallet-bank text-on-dark-card border border-dark-outline',
    mutedClass: 'text-dark-card-muted',
  },
  ewallet: {
    label: 'E-wallet',
    icon: 'qr_code',
    accent: 'bg-black/10 dark:bg-white/15 text-light-on-surface dark:text-dark-on-surface',
    cardClass:
      'bg-wallet-ewallet dark:bg-wallet-ewallet-dark text-light-on-surface dark:text-dark-on-surface border border-light-outline dark:border-dark-outline',
    mutedClass: 'text-light-on-surface-muted dark:text-dark-on-surface-muted',
  },
  card: {
    label: 'Card',
    icon: 'credit_card',
    accent: 'bg-white/15 text-on-dark-card',
    cardClass: 'bg-wallet-savings text-on-dark-card border border-white/10',
    mutedClass: 'text-white/75',
  },
  other: {
    label: 'Wallet',
    icon: 'account_balance_wallet',
    accent: 'bg-white/15 text-on-dark-card',
    cardClass: 'bg-wallet-other text-on-dark-card border border-white/10',
    mutedClass: 'text-white/75',
  },
};

export const MASKED_BALANCE = 'Rp\u00A0••••••';

export function formatWalletBalance(amount: number, hidden: boolean): string {
  if (hidden) return MASKED_BALANCE;
  return amount < 0 ? `-${formatRp(amount)}` : formatRp(amount);
}

export interface WalletStackProps {
  wallets: Wallet[];
  hideBalances: boolean;
  onToggleHideBalances?: () => void;
  onEdit: (wallet: Wallet) => void;
  onAdd: () => void;
}

const CARD_HEIGHT = 168;
const PEEK = 52;
const MAX_VISIBLE = 3;
const HOLD_DURATION_MS = 380;
const SWIPE_OFFSET_THRESHOLD = 48;
const SWIPE_VELOCITY_THRESHOLD = 300;

const SPRING_TRANSITION = {
  type: 'spring' as const,
  stiffness: 340,
  damping: 32,
  mass: 0.85,
};

export function WalletStack({
  wallets,
  hideBalances,
  onToggleHideBalances,
  onEdit,
  onAdd,
}: WalletStackProps) {
  const [activeId, setActiveId] = useState<string>(wallets[0]?.id ?? '');
  const [isFocused, setIsFocused] = useState(false);
  const [swipeDirection, setSwipeDirection] = useState<1 | -1>(1);

  const holdTimerRef = useRef<number | null>(null);
  const didHoldRef = useRef(false);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);

  // Keep the active card valid if wallets are added/removed.
  useEffect(() => {
    if (wallets.length === 0) {
      setActiveId('');
      setIsFocused(false);
    } else if (!wallets.some((w) => w.id === activeId)) {
      setActiveId(wallets[0].id);
    }
  }, [wallets, activeId]);

  // Lock body scroll when in full-screen focus mode.
  useEffect(() => {
    if (!isFocused) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFocused(false);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        stepWallet(-1);
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        stepWallet(1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  });

  const activeIndex = Math.max(
    0,
    wallets.findIndex((w) => w.id === activeId)
  );

  const stepWallet = useCallback(
    (delta: 1 | -1) => {
      if (wallets.length <= 1) return;
      setSwipeDirection(delta);
      const nextIndex = (activeIndex + delta + wallets.length) % wallets.length;
      setActiveId(wallets[nextIndex].id);
    },
    [activeIndex, wallets]
  );

  const clearHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const handlePointerDown = (walletId: string, e: React.PointerEvent) => {
    didHoldRef.current = false;
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
    clearHoldTimer();
    holdTimerRef.current = window.setTimeout(() => {
      didHoldRef.current = true;
      setActiveId(walletId);
      setIsFocused(true);
    }, HOLD_DURATION_MS);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!pointerStartRef.current || holdTimerRef.current === null) return;
    const dx = Math.abs(e.clientX - pointerStartRef.current.x);
    const dy = Math.abs(e.clientY - pointerStartRef.current.y);
    if (dx > 8 || dy > 8) {
      clearHoldTimer();
    }
  };

  const handlePointerEnd = () => {
    clearHoldTimer();
    pointerStartRef.current = null;
  };

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (wallets.length <= 1) return;
    const { offset, velocity } = info;
    if (offset.y < -SWIPE_OFFSET_THRESHOLD || velocity.y < -SWIPE_VELOCITY_THRESHOLD) {
      stepWallet(1);
    } else if (offset.y > SWIPE_OFFSET_THRESHOLD || velocity.y > SWIPE_VELOCITY_THRESHOLD) {
      stepWallet(-1);
    }
  };

  // Active card first, then the rest in order (wrapping around).
  const ordered = [...wallets.slice(activeIndex), ...wallets.slice(0, activeIndex)];
  const visible = ordered.slice(0, MAX_VISIBLE);
  const containerHeight = CARD_HEIGHT + PEEK * Math.max(0, visible.length - 1);
  const activeWallet = wallets[activeIndex];

  return (
    <LayoutGroup id="wallet-stack-group">
      <div className="flex flex-col gap-md">
        <div className="relative" style={{ height: containerHeight }}>
          {visible.map((wallet, i) => {
            const meta = KIND_META[wallet.kind] ?? KIND_META.other;
            const isFront = i === 0;
            return (
              <motion.button
                key={wallet.id}
                layoutId={`wallet-card-${wallet.id}`}
                type="button"
                aria-label={isFront ? `Edit ${wallet.name}` : `Show ${wallet.name}`}
                onPointerDown={(e) => handlePointerDown(wallet.id, e)}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerEnd}
                onPointerCancel={handlePointerEnd}
                onClick={() => {
                  if (didHoldRef.current) {
                    didHoldRef.current = false;
                    return;
                  }
                  if (isFront) {
                    onEdit(wallet);
                  } else {
                    setActiveId(wallet.id);
                  }
                }}
                transition={SPRING_TRANSITION}
                className={`absolute inset-x-0 rounded-card ${meta.cardClass} text-left shadow-[0_10px_30px_rgba(0,0,0,0.28)] select-none`}
                style={{
                  top: i * PEEK,
                  height: CARD_HEIGHT,
                  zIndex: 30 - i * 10,
                  transform: `scale(${1 - i * 0.045})`,
                  opacity: isFocused && wallet.id === activeWallet?.id ? 0 : 1 - i * 0.12,
                }}
              >
                <div className="flex h-full flex-col justify-between p-xl">
                  <div className="flex items-center justify-between gap-sm">
                    <span className={`inline-flex items-center gap-xs text-label-sm ${meta.mutedClass}`}>
                      <span
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-full ${meta.accent}`}
                      >
                        <Icon name={meta.icon} size={15} />
                      </span>
                      {meta.label}
                    </span>
                    {wallet.last4 && (
                      <span className={`text-label-sm ${meta.mutedClass} tabular-nums`}>
                        •••• {wallet.last4}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col gap-0.5">
                    <span className={`font-label text-label-md ${meta.mutedClass} truncate`}>
                      {wallet.name}
                    </span>
                    <span className="font-display text-display-lg-mobile tabular-nums">
                      {formatWalletBalance(wallet.balance, hideBalances)}
                    </span>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>

        {wallets.length > MAX_VISIBLE && (
          <p className="text-center text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
            {wallets.length - MAX_VISIBLE} more wallet{wallets.length - MAX_VISIBLE > 1 ? 's' : ''} ·
            tap to bring forward · hold to focus
          </p>
        )}

        <button
          type="button"
          onClick={onAdd}
          className="w-full min-h-[48px] px-xl rounded-full bg-light-surface-secondary dark:bg-dark-surface-secondary inline-flex items-center justify-center gap-xs font-label text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-outline/50 dark:hover:bg-dark-outline/50 transition-colors"
        >
          <Icon name="add" size={18} />
          Add wallet / card
        </button>
      </div>

      {/* Full-screen Focus Mode with vertical swipe & shared-element transition */}
      <AnimatePresence>
        {isFocused && activeWallet && (
          <motion.div
            key="wallet-focus-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/85 backdrop-blur-md px-lg overflow-hidden touch-none select-none"
            onClick={() => setIsFocused(false)}
          >
            {/* Top bar */}
            <div
              className="absolute top-0 inset-x-0 flex items-center justify-between px-lg pt-lg pb-md"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="text-label-sm text-white/70 tabular-nums">
                {activeIndex + 1} / {wallets.length}
              </span>
              <button
                type="button"
                aria-label="Close focus view"
                onClick={() => setIsFocused(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
              >
                <Icon name="close" size={20} />
              </button>
            </div>

            {/* Vertically swipeable focused card */}
            <div
              className="relative w-full max-w-[420px] flex items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              <AnimatePresence mode="popLayout" custom={swipeDirection}>
                <motion.div
                  key={activeWallet.id}
                  layoutId={`wallet-card-${activeWallet.id}`}
                  custom={swipeDirection}
                  initial={{ y: swipeDirection * 70, opacity: 0, scale: 0.94 }}
                  animate={{ y: 0, opacity: 1, scale: 1 }}
                  exit={{ y: swipeDirection * -70, opacity: 0, scale: 0.94 }}
                  transition={SPRING_TRANSITION}
                  drag={wallets.length > 1 ? 'y' : false}
                  dragConstraints={{ top: 0, bottom: 0 }}
                  dragElastic={0.35}
                  onDragEnd={handleDragEnd}
                  className="w-full rounded-2xl bg-dark-card text-on-dark-card border border-dark-outline shadow-[0_24px_60px_rgba(0,0,0,0.55)] cursor-grab active:cursor-grabbing"
                  style={{ height: 220 }}
                >
                  {(() => {
                    const meta = KIND_META[activeWallet.kind] ?? KIND_META.other;
                    return (
                      <div
                        className={`flex h-full flex-col justify-between p-2xl rounded-card ${meta.cardClass}`}
                      >
                        <div className="flex items-center justify-between gap-sm">
                          <span className={`inline-flex items-center gap-xs text-label-md ${meta.mutedClass}`}>
                            <span
                              className={`inline-flex h-8 w-8 items-center justify-center rounded-full ${meta.accent}`}
                            >
                              <Icon name={meta.icon} size={17} />
                            </span>
                            {meta.label}
                          </span>
                          {activeWallet.last4 && (
                            <span className={`text-label-md ${meta.mutedClass} tabular-nums`}>
                              •••• {activeWallet.last4}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-col gap-1">
                          <span className={`font-label text-label-lg ${meta.mutedClass} truncate`}>
                            {activeWallet.name}
                          </span>
                          <div className="flex items-center gap-sm">
                            <span className="font-display text-display-lg-mobile tabular-nums">
                              {formatWalletBalance(activeWallet.balance, hideBalances)}
                            </span>
                            {onToggleHideBalances && (
                              <button
                                type="button"
                                aria-label={hideBalances ? 'Show balances' : 'Hide balances'}
                                aria-pressed={hideBalances}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onToggleHideBalances();
                                }}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/10 dark:hover:bg-white/10 active:scale-95 transition-transform"
                              >
                                <Icon name={hideBalances ? 'visibility_off' : 'visibility'} size={20} />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Bottom hint */}
            {wallets.length > 1 && (
              <p className="mt-xl text-label-sm text-white/60">
                Swipe up or down to switch cards · tap outside to close
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </LayoutGroup>
  );
}
