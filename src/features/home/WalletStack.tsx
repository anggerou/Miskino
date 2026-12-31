import { useEffect, useState } from 'react';
import { Icon, type IconName } from '../../components/ui';
import { formatRp } from '../../domain/money';
import type { Wallet, WalletKind } from '../../domain/types';

const KIND_META: Record<WalletKind, { label: string; icon: IconName; accent: string }> = {
  cash: { label: 'Cash', icon: 'payments', accent: 'bg-primary text-on-primary' },
  bank: { label: 'Bank account', icon: 'account_balance', accent: 'bg-sky-400/90 text-black' },
  ewallet: { label: 'E-wallet', icon: 'qr_code', accent: 'bg-violet-400/90 text-black' },
  card: { label: 'Card', icon: 'credit_card', accent: 'bg-amber-300/90 text-black' },
  other: { label: 'Wallet', icon: 'account_balance_wallet', accent: 'bg-white/80 text-black' },
};

export const MASKED_BALANCE = 'Rp\u00A0••••••';

export function formatWalletBalance(amount: number, hidden: boolean): string {
  if (hidden) return MASKED_BALANCE;
  return amount < 0 ? `-${formatRp(amount)}` : formatRp(amount);
}

export interface WalletStackProps {
  wallets: Wallet[];
  hideBalances: boolean;
  onEdit: (wallet: Wallet) => void;
  onAdd: () => void;
}

const CARD_HEIGHT = 168;
const PEEK = 52;
const MAX_VISIBLE = 3;

export function WalletStack({ wallets, hideBalances, onEdit, onAdd }: WalletStackProps) {
  const [activeId, setActiveId] = useState<string>(wallets[0]?.id ?? '');

  // Keep the active card valid if wallets are added/removed.
  useEffect(() => {
    if (wallets.length === 0) {
      setActiveId('');
    } else if (!wallets.some((w) => w.id === activeId)) {
      setActiveId(wallets[0].id);
    }
  }, [wallets, activeId]);

  const activeIndex = Math.max(
    0,
    wallets.findIndex((w) => w.id === activeId)
  );
  // Active card first, then the rest in order (wrapping around).
  const ordered = [...wallets.slice(activeIndex), ...wallets.slice(0, activeIndex)];
  const visible = ordered.slice(0, MAX_VISIBLE);
  const containerHeight = CARD_HEIGHT + PEEK * Math.max(0, visible.length - 1);

  return (
    <div className="flex flex-col gap-md">
      <div className="relative" style={{ height: containerHeight }}>
        {visible.map((wallet, i) => {
          const meta = KIND_META[wallet.kind] ?? KIND_META.other;
          const isFront = i === 0;
          return (
            <button
              key={wallet.id}
              type="button"
              aria-label={
                isFront ? `Edit ${wallet.name}` : `Show ${wallet.name}`
              }
              onClick={() => (isFront ? onEdit(wallet) : setActiveId(wallet.id))}
              className="absolute inset-x-0 rounded-xl bg-dark-card text-on-dark-card border border-dark-outline text-left shadow-[0_10px_30px_rgba(0,0,0,0.28)] transition-all duration-300 ease-out"
              style={{
                top: i * PEEK,
                height: CARD_HEIGHT,
                zIndex: 30 - i * 10,
                transform: `scale(${1 - i * 0.045})`,
                opacity: 1 - i * 0.12,
              }}
            >
              <div className="flex h-full flex-col justify-between p-xl">
                <div className="flex items-center justify-between gap-sm">
                  <span className="inline-flex items-center gap-xs text-label-sm text-dark-card-muted">
                    <span
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-full ${meta.accent}`}
                    >
                      <Icon name={meta.icon} size={15} />
                    </span>
                    {meta.label}
                  </span>
                  {wallet.last4 && (
                    <span className="text-label-sm text-dark-card-muted tabular-nums">
                      •••• {wallet.last4}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-0.5">
                  <span className="font-label text-label-md text-dark-card-muted truncate">
                    {wallet.name}
                  </span>
                  <span className="font-display text-display-lg-mobile text-on-dark-card tabular-nums">
                    {formatWalletBalance(wallet.balance, hideBalances)}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {wallets.length > MAX_VISIBLE && (
        <p className="text-center text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
          {wallets.length - MAX_VISIBLE} more wallet{wallets.length - MAX_VISIBLE > 1 ? 's' : ''} ·
          tap a card to bring it forward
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
  );
}
