import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TopHeader } from '../../components/layout';
import {
  Badge,
  Button,
  Card,
  Chip,
  Icon,
  StepProgressBar,
  ToggleSwitch,
} from '../../components/ui';
import { formatTimeNow } from '../../domain/dates';
import { formatRp, generateId } from '../../domain/money';
import { calculateSplitShares, computeRecordingPlan } from '../../domain/splitMath';
import type { DebtRecord, SplitBill, Transaction } from '../../domain/types';
import { useDataStore } from '../../stores/useDataStore';
import { useSplitStore } from '../../stores/useSplitStore';
import { useUiStore } from '../../stores/useUiStore';

export function SplitRecordPage() {
  const navigate = useNavigate();
  const showToast = useUiStore((s) => s.showToast);

  const people = useDataStore((s) => s.people);
  const categories = useDataStore((s) => s.categories);
  const saveSplitResult = useDataStore((s) => s.saveSplitResult);
  const store = useSplitStore();

  const [saving, setSaving] = useState(false);

  const meId = people.find((p) => p.isMe)?.id ?? store.participantIds[0] ?? 'person_me';
  const expenseCats = categories.filter((c) => c.type === 'expense').slice(0, 6);

  const calc = useMemo(
    () =>
      calculateSplitShares({
        participantIds: store.participantIds,
        items: store.items,
        assignments: store.assignments,
        taxAmount: store.taxAmount,
        serviceAmount: store.serviceAmount,
        discountAmount: store.discountAmount,
        deliveryAmount: store.deliveryAmount,
        feeSplitMode: store.feeSplitMode,
        roundTo100: store.roundTo100,
        remainderPersonId: meId,
      }),
    [store, meId]
  );

  const draftBill: SplitBill = {
    id: store.billId || generateId('split'),
    merchant: store.merchant,
    date: store.date,
    receiptImageId: store.receiptImageId,
    participantIds: store.participantIds,
    items: store.items,
    assignments: store.assignments,
    taxAmount: store.taxAmount,
    serviceAmount: store.serviceAmount,
    discountAmount: store.discountAmount,
    deliveryAmount: store.deliveryAmount,
    feeSplitMode: store.feeSplitMode,
    roundTo100: store.roundTo100,
    shares: calc.shares,
    paidByPersonId: store.paidByPersonId || meId,
    recordMode: store.recordMode,
    manualIncludedPersonIds: store.manualIncludedPersonIds,
    trackDebts: store.trackDebts,
    createdAt: Date.now(),
  };

  const plan = computeRecordingPlan(draftBill, meId);
  const myShare = calc.shares.find((s) => s.personId === meId)?.total ?? 0;
  const chosenCat = categories.find((c) => c.id === store.categoryId);

  const toggleManualPerson = (pid: string) => {
    const cur = store.manualIncludedPersonIds;
    const next = cur.includes(pid) ? cur.filter((x) => x !== pid) : [...cur, pid];
    store.setRecordOptions({ manualIncludedPersonIds: next });
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const now = Date.now();
      const txId = generateId('tx');
      const tx: Transaction | null =
        plan.personalAmountToRecord > 0
          ? {
              id: txId,
              amount: plan.personalAmountToRecord,
              type: 'expense',
              categoryId: store.categoryId || 'cat_food',
              merchant: draftBill.merchant,
              note: draftBill.merchant,
              date: draftBill.date,
              time: formatTimeNow(),
              source: 'split',
              receiptImageId: draftBill.receiptImageId,
              splitBillId: draftBill.id,
              isSplitShare: draftBill.recordMode !== 'full_amount',
              originalBillTotal: calc.grandTotal,
              createdAt: now,
              updatedAt: now,
            }
          : null;

      const finalBill: SplitBill = {
        ...draftBill,
        recordedTransactionId: tx?.id,
      };

      const debtRecords: DebtRecord[] = plan.debtsToCreate.map((d, idx) => ({
        ...d,
        id: generateId('debt'),
        createdAt: now + idx,
      }));

      await saveSplitResult(finalBill, tx, debtRecords);
      navigate('/split/saved', {
        replace: true,
        state: {
          recordedAmount: plan.personalAmountToRecord,
          categoryName: chosenCat?.name ?? 'Food',
          debts: debtRecords,
        },
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save split bill', 'warning');
      setSaving(false);
    }
  };

  const owedTotal = plan.debtsToCreate
    .filter((d) => d.direction === 'owed_to_me')
    .reduce((a, d) => a + d.amount, 0);
  const iOweTotal = plan.debtsToCreate
    .filter((d) => d.direction === 'i_owe')
    .reduce((a, d) => a + d.amount, 0);

  return (
    <div className="min-h-[100dvh] w-full px-page pt-safe pb-safe flex flex-col justify-between gap-lg">
      <div className="flex flex-col gap-md">
        <TopHeader title="Record expense" onBack={() => navigate(-1)} />
        <StepProgressBar currentStep={3} />
      </div>

      <main className="flex-1 flex flex-col gap-xl">
        {/* What should we record? */}
        <section className="flex flex-col gap-sm">
          <h2 className="font-headline text-headline-md">What should we record?</h2>

          {[
            {
              mode: 'my_share' as const,
              title: 'Only my share',
              desc: `${formatRp(myShare)} as your spending`,
            },
            {
              mode: 'full_amount' as const,
              title: 'The full amount I paid',
              desc: `${formatRp(calc.grandTotal)} · skip debt tracking`,
            },
            {
              mode: 'manual' as const,
              title: 'Choose manually',
              desc: 'Pick people to include in your spending',
            },
          ].map((opt) => {
            const active = store.recordMode === opt.mode;
            return (
              <button
                key={opt.mode}
                type="button"
                onClick={() => store.setRecordOptions({ recordMode: opt.mode })}
                className={[
                  'w-full text-left rounded-lg p-lg flex items-center justify-between gap-md transition-colors',
                  active
                    ? 'bg-primary text-on-primary'
                    : 'bg-light-surface-secondary dark:bg-dark-surface-secondary',
                ].join(' ')}
              >
                <div className="flex flex-col">
                  <span className="font-title text-title-md">{opt.title}</span>
                  <span
                    className={
                      active
                        ? 'text-on-primary/80 text-label-md tabular-nums'
                        : 'text-light-on-surface-muted dark:text-dark-on-surface-muted text-label-md tabular-nums'
                    }
                  >
                    {opt.desc}
                  </span>
                </div>
                {active && (
                  <span className="w-7 h-7 rounded-full bg-dark-card text-on-dark-card inline-flex items-center justify-center shrink-0">
                    <Icon name="check" size={16} strokeWidth={2.5} />
                  </span>
                )}
              </button>
            );
          })}

          {store.recordMode === 'manual' && (
            <Card variant="secondary" className="flex flex-col gap-sm">
              {calc.shares.map((s) => {
                const p = people.find((x) => x.id === s.personId);
                const checked = store.manualIncludedPersonIds.includes(s.personId);
                return (
                  <button
                    key={s.personId}
                    type="button"
                    onClick={() => toggleManualPerson(s.personId)}
                    className="min-h-[48px] flex items-center justify-between gap-md text-left"
                  >
                    <div className="flex items-center gap-sm">
                      <span
                        className={[
                          'w-6 h-6 rounded-full inline-flex items-center justify-center',
                          checked
                            ? 'bg-primary text-on-primary'
                            : 'border border-light-outline dark:border-dark-outline',
                        ].join(' ')}
                      >
                        {checked && <Icon name="check" size={14} strokeWidth={3} />}
                      </span>
                      <span className="font-body text-body-md">
                        {p?.isMe ? 'You' : p?.name ?? 'Friend'}
                      </span>
                    </div>
                    <span className="font-label text-label-md tabular-nums">{formatRp(s.total)}</span>
                  </button>
                );
              })}
            </Card>
          )}
        </section>

        {/* Who paid? */}
        <section className="flex flex-col gap-sm">
          <h3 className="font-title text-title-md">Who paid?</h3>
          <div className="flex flex-wrap gap-sm">
            {store.participantIds.map((pid) => {
              const p = people.find((x) => x.id === pid);
              const label = p?.isMe ? 'I paid' : `${p?.name ?? 'Friend'} paid`;
              return (
                <Chip
                  key={pid}
                  selected={draftBill.paidByPersonId === pid}
                  onClick={() => store.setRecordOptions({ paidByPersonId: pid })}
                >
                  {label}
                </Chip>
              );
            })}
          </div>
          {iOweTotal > 0 && (
            <Badge tone="warning" icon="account_balance_wallet">
              You owe {people.find((p) => p.id === draftBill.paidByPersonId)?.name ?? 'friend'} {formatRp(iOweTotal)}
            </Badge>
          )}
        </section>

        {/* Category */}
        <section className="flex flex-col gap-sm">
          <h3 className="font-title text-title-md">Category</h3>
          <div className="flex flex-wrap gap-sm">
            {expenseCats.map((c) => (
              <Chip
                key={c.id}
                selected={store.categoryId === c.id}
                icon={c.icon}
                onClick={() => store.setRecordOptions({ categoryId: c.id })}
              >
                {c.name}
              </Chip>
            ))}
          </div>
        </section>

        {/* Track debts toggle */}
        {store.recordMode !== 'full_amount' && (
          <Card variant="secondary" className="flex items-center justify-between gap-md py-md">
            <div className="flex flex-col">
              <span className="font-title text-title-md">Track what friends owe me</span>
              <span className="text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                Not counted in your spending stats
              </span>
            </div>
            <ToggleSwitch
              checked={store.trackDebts}
              onChange={(v) => store.setRecordOptions({ trackDebts: v })}
              ariaLabel="Track what friends owe me"
            />
          </Card>
        )}
      </main>

      <footer className="flex flex-col gap-sm pb-xs pt-sm">
        <Card variant="hero" className="py-md px-xl flex flex-col gap-0.5">
          <span className="text-label-md text-dark-card-muted tabular-nums">
            Saved to your records: {formatRp(plan.personalAmountToRecord)} · {chosenCat?.name ?? 'Food'}
          </span>
          {owedTotal > 0 && (
            <span className="text-label-md text-primary tabular-nums">
              Friends owe you: {formatRp(owedTotal)}
            </span>
          )}
          {iOweTotal > 0 && (
            <span className="text-label-md text-amber-300 tabular-nums">
              You owe: {formatRp(iOweTotal)}
            </span>
          )}
        </Card>
        <Button fullWidth size="lg" disabled={saving} onClick={handleSave}>
          {saving ? 'Saving...' : 'Save'}
        </Button>
      </footer>
    </div>
  );
}
