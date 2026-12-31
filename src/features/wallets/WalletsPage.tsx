import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BottomSheet, TopHeader } from '../../components/layout';
import {
  Button,
  Card,
  Chip,
  Icon,
  IconButton,
  TextInputPill,
  ToggleSwitch,
  type IconName,
} from '../../components/ui';
import { parseRpInput } from '../../domain/money';
import type { Wallet, WalletKind } from '../../domain/types';
import { useDataStore } from '../../stores/useDataStore';
import { useUiStore } from '../../stores/useUiStore';
import { formatWalletBalance } from '../home/WalletStack';

const KIND_OPTIONS: Array<{ kind: WalletKind; label: string; icon: IconName }> = [
  { kind: 'cash', label: 'Cash', icon: 'payments' },
  { kind: 'bank', label: 'Bank', icon: 'account_balance' },
  { kind: 'ewallet', label: 'E-wallet', icon: 'qr_code' },
  { kind: 'card', label: 'Card', icon: 'credit_card' },
  { kind: 'other', label: 'Other', icon: 'account_balance_wallet' },
];

export function WalletsPage() {
  const navigate = useNavigate();
  const showToast = useUiStore((s) => s.showToast);

  const settings = useDataStore((s) => s.settings);
  const updateSettings = useDataStore((s) => s.updateSettings);
  const addWallet = useDataStore((s) => s.addWallet);
  const updateWallet = useDataStore((s) => s.updateWallet);
  const deleteWallet = useDataStore((s) => s.deleteWallet);

  const wallets = settings.wallets ?? [];
  const hideBalances = Boolean(settings.hideBalances);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Wallet | null>(null);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<WalletKind>('cash');
  const [balance, setBalance] = useState('');
  const [last4, setLast4] = useState('');
  const [saving, setSaving] = useState(false);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setKind('cash');
    setBalance('');
    setLast4('');
    setSheetOpen(true);
  };

  const openEdit = (wallet: Wallet) => {
    setEditing(wallet);
    setName(wallet.name);
    setKind(wallet.kind);
    setBalance(String(wallet.balance));
    setLast4(wallet.last4 ?? '');
    setSheetOpen(true);
  };

  const handleSave = async () => {
    if (saving) return;
    if (!name.trim()) {
      showToast('Wallet name is required', 'warning');
      return;
    }
    setSaving(true);
    try {
      const amount = parseRpInput(balance);
      if (editing) {
        await updateWallet(editing.id, {
          name: name.trim(),
          kind,
          balance: amount,
          last4: last4.trim() || undefined,
        });
      } else {
        await addWallet({ name: name.trim(), kind, balance: amount, last4: last4.trim() || undefined });
      }
      setSheetOpen(false);
      showToast(editing ? 'Wallet updated' : 'Wallet added', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save wallet', 'warning');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (wallet: Wallet) => {
    try {
      await deleteWallet(wallet.id);
      setSheetOpen(false);
      showToast('Wallet removed', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to remove wallet', 'warning');
    }
  };

  return (
    <div className="min-h-[100dvh] w-full px-page pt-safe pb-safe flex flex-col gap-lg">
      <TopHeader title="Wallets & cards" onBack={() => navigate(-1)} />

      <main className="flex-1 flex flex-col gap-lg">
        <Card variant="secondary" className="flex items-center justify-between gap-md py-md">
          <div className="flex flex-col min-w-0">
            <span className="font-body text-body-lg">Hide balances</span>
            <span className="text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Mask nominal saldo on the dashboard
            </span>
          </div>
          <ToggleSwitch
            checked={hideBalances}
            onChange={(v) => void updateSettings({ hideBalances: v })}
            ariaLabel="Toggle hide balances"
          />
        </Card>

        <section className="flex flex-col gap-md">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-md">Your wallets</h2>
            <Button
              variant="secondary"
              leadingIcon={<Icon name="add" size={18} />}
              onClick={openAdd}
            >
              Add
            </Button>
          </div>

          {wallets.length === 0 ? (
            <Card variant="secondary" className="flex flex-col items-center text-center gap-sm py-xl">
              <div className="w-12 h-12 rounded-full bg-light-surface dark:bg-dark-surface inline-flex items-center justify-center">
                <Icon name="account_balance_wallet" size={22} />
              </div>
              <h3 className="font-title text-title-md">No wallets yet</h3>
              <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                Add cash, bank accounts, e-wallets, or cards to see them as a stacked deck on Home.
              </p>
              <Button leadingIcon={<Icon name="add" size={18} />} onClick={openAdd}>
                Add wallet / card
              </Button>
            </Card>
          ) : (
            <ul className="flex flex-col gap-sm">
              {wallets.map((wallet) => {
                const meta =
                  KIND_OPTIONS.find((o) => o.kind === wallet.kind) ?? KIND_OPTIONS[KIND_OPTIONS.length - 1];
                return (
                  <li key={wallet.id}>
                    <Card variant="secondary" className="flex items-center justify-between gap-md py-md">
                      <div className="flex items-center gap-md min-w-0">
                        <div className="w-10 h-10 rounded-full bg-dark-card text-on-dark-card inline-flex items-center justify-center shrink-0">
                          <Icon name={meta.icon} size={18} />
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="font-title text-title-md truncate">
                            {wallet.name}
                            {wallet.last4 ? ` •••• ${wallet.last4}` : ''}
                          </span>
                          <span className="text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                            {meta.label}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-sm shrink-0">
                        <span className="font-label text-label-lg tabular-nums">
                          {formatWalletBalance(wallet.balance, hideBalances)}
                        </span>
                        <IconButton
                          icon="edit"
                          aria-label={`Edit ${wallet.name}`}
                          onClick={() => openEdit(wallet)}
                        />
                      </div>
                    </Card>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>

      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editing ? 'Edit wallet' : 'Add wallet / card'}
      >
        <div className="flex flex-col gap-md">
          <TextInputPill
            placeholder="Name (e.g. BCA, GoPay, Cash)"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <div className="flex flex-wrap gap-sm">
            {KIND_OPTIONS.map((o) => (
              <Chip
                key={o.kind}
                selected={kind === o.kind}
                icon={o.icon}
                onClick={() => setKind(o.kind)}
              >
                {o.label}
              </Chip>
            ))}
          </div>

          <TextInputPill
            placeholder="Current balance (Rp)"
            inputMode="numeric"
            value={balance}
            onChange={(e) => setBalance(e.target.value.replace(/[^\d]/g, ''))}
          />

          {(kind === 'card' || kind === 'bank') && (
            <TextInputPill
              placeholder="Last 4 digits (optional)"
              inputMode="numeric"
              maxLength={4}
              value={last4}
              onChange={(e) => setLast4(e.target.value.replace(/[^\d]/g, '').slice(0, 4))}
            />
          )}

          <Button fullWidth size="lg" disabled={saving} onClick={() => void handleSave()}>
            {saving ? 'Saving...' : editing ? 'Save changes' : 'Add wallet'}
          </Button>

          {editing && (
            <Button
              fullWidth
              size="lg"
              variant="secondary"
              onClick={() => void handleDelete(editing)}
            >
              Remove wallet
            </Button>
          )}
        </div>
      </BottomSheet>
    </div>
  );
}
