import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell, TopHeader } from '../../components/layout';
import {
  AvatarCircle,
  Button,
  Card,
  EmptyState,
  Icon,
  PillSegmentedControl,
} from '../../components/ui';
import { formatDayHeading } from '../../domain/dates';
import { formatRp } from '../../domain/money';
import { buildRemindText } from '../../domain/shareCard';
import type { DebtDirection, DebtRecord } from '../../domain/types';
import { useDataStore } from '../../stores/useDataStore';
import { useUiStore } from '../../stores/useUiStore';

export function MoneyOwedPage() {
  const navigate = useNavigate();
  const showToast = useUiStore((s) => s.showToast);

  const debts = useDataStore((s) => s.debts);
  const people = useDataStore((s) => s.people);
  const markDebtPaid = useDataStore((s) => s.markDebtPaid);

  const [tab, setTab] = useState<DebtDirection>('owed_to_me');

  const scoped = debts.filter((d) => d.direction === tab);
  const pending = scoped.filter((d) => d.status === 'pending');
  const paid = scoped.filter((d) => d.status === 'paid');
  const pendingTotal = pending.reduce((a, d) => a + d.amount, 0);

  const uniqueFriendsCount = new Set(pending.map((d) => d.personId)).size;

  const handleRemind = async (debt: DebtRecord) => {
    const name = people.find((p) => p.id === debt.personId)?.name ?? 'friend';
    const message = buildRemindText(debt, name);
    if (navigator.share) {
      try {
        await navigator.share({ text: message });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    await navigator.clipboard?.writeText(message).catch(() => {});
    showToast(`Reminder copied for ${name}`, 'success');
  };

  return (
    <AppShell showTabBar={false}>
      <TopHeader title="Money owed" onBack={() => navigate(-1)} />

      <main className="flex flex-col gap-section">
        <PillSegmentedControl
          layoutId="money-owed-tab"
          ariaLabel="Debt direction"
          value={tab}
          onChange={setTab}
          className="w-full"
          options={[
            { value: 'owed_to_me', label: 'Owed to me' },
            { value: 'i_owe', label: 'I owe' },
          ]}
        />

        {/* Hero Summary Card */}
        <Card variant="hero" className="flex flex-col gap-md">
          <div className="flex items-center justify-between">
            <span className="font-body text-body-md text-dark-card-muted">
              {tab === 'owed_to_me'
                ? `Waiting from ${uniqueFriendsCount} ${uniqueFriendsCount === 1 ? 'friend' : 'friends'}`
                : `You owe ${uniqueFriendsCount} ${uniqueFriendsCount === 1 ? 'friend' : 'friends'}`}
            </span>
            <Icon name="payments" size={20} className="text-primary" />
          </div>
          <p className="font-display text-display-lg-mobile tabular-nums">
            {formatRp(pendingTotal)}
          </p>
        </Card>

        {pending.length === 0 && paid.length === 0 ? (
          <EmptyState
            icon="groups"
            title={tab === 'owed_to_me' ? 'All settled up' : 'You owe nothing'}
            description="When you split a receipt with friends, pending balances will show up here — never counted in your expense stats."
          />
        ) : (
          <>
            {pending.length > 0 && (
              <section className="flex flex-col gap-md">
                {pending.map((debt) => {
                  const p = people.find((x) => x.id === debt.personId);
                  return (
                    <Card key={debt.id} variant="secondary" className="flex flex-col gap-md">
                      <div className="flex items-center justify-between gap-md">
                        <div className="flex items-center gap-md min-w-0">
                          <AvatarCircle initials={p?.initials ?? 'FR'} size="md" />
                          <div className="flex flex-col min-w-0">
                            <span className="font-title text-title-md truncate">
                              {p?.name ?? 'Friend'}
                            </span>
                            <span className="text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted truncate">
                              {debt.merchant} · {formatDayHeading(debt.date)}
                            </span>
                          </div>
                        </div>
                        <span className="font-headline text-headline-md tabular-nums shrink-0">
                          {formatRp(debt.amount)}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-sm">
                        <Button
                          onClick={async () => {
                            await markDebtPaid(debt.id, true);
                            showToast('Marked as paid', 'success');
                          }}
                        >
                          Mark as paid
                        </Button>
                        <Button variant="ghost" onClick={() => void handleRemind(debt)}>
                          Remind
                        </Button>
                      </div>
                    </Card>
                  );
                })}
              </section>
            )}

            {paid.length > 0 && (
              <section className="flex flex-col gap-md">
                <h2 className="font-title text-title-md">Paid</h2>
                <Card variant="secondary" className="p-0 overflow-hidden divide-y divide-light-outline dark:divide-dark-outline">
                  {paid.map((debt) => {
                    const p = people.find((x) => x.id === debt.personId);
                    return (
                      <div
                        key={debt.id}
                        className="px-xl py-md min-h-[56px] flex items-center justify-between gap-md"
                      >
                        <div className="flex items-center gap-md min-w-0">
                          <span className="w-8 h-8 rounded-full bg-light-income-surface dark:bg-dark-income-surface text-light-on-income-surface dark:text-dark-on-income-surface inline-flex items-center justify-center shrink-0">
                            <Icon name="check" size={16} strokeWidth={2.5} />
                          </span>
                          <div className="flex flex-col min-w-0">
                            <span className="font-label text-label-lg truncate">
                              {p?.name ?? 'Friend'} · {debt.merchant}
                            </span>
                            <span className="text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                              Paid · {formatDayHeading(debt.date)}
                            </span>
                          </div>
                        </div>
                        <span className="font-label text-label-lg text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums shrink-0">
                          {formatRp(debt.amount)}
                        </span>
                      </div>
                    );
                  })}
                </Card>
              </section>
            )}
          </>
        )}
      </main>
    </AppShell>
  );
}
