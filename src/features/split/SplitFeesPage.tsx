import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BottomSheet, TopHeader } from '../../components/layout';
import { Button, Card, Icon, TextInputPill } from '../../components/ui';
import { formatRp, parseRpInput } from '../../domain/money';
import { useSplitStore } from '../../stores/useSplitStore';

type FeeKey = 'taxAmount' | 'serviceAmount' | 'discountAmount' | 'deliveryAmount';

const FEE_LABELS: { key: FeeKey; label: string; isDiscount?: boolean }[] = [
  { key: 'taxAmount', label: 'Tax (PB1 / PPN)' },
  { key: 'serviceAmount', label: 'Service charge' },
  { key: 'discountAmount', label: 'Promo discount', isDiscount: true },
  { key: 'deliveryAmount', label: 'Delivery fee' },
];

export function SplitFeesPage() {
  const navigate = useNavigate();
  const participantIds = useSplitStore((s) => s.participantIds);
  const taxAmount = useSplitStore((s) => s.taxAmount);
  const serviceAmount = useSplitStore((s) => s.serviceAmount);
  const discountAmount = useSplitStore((s) => s.discountAmount);
  const deliveryAmount = useSplitStore((s) => s.deliveryAmount);
  const feeSplitMode = useSplitStore((s) => s.feeSplitMode);
  const setFees = useSplitStore((s) => s.setFees);

  const [editing, setEditing] = useState<FeeKey | null>(null);
  const [draft, setDraft] = useState('');

  const values: Record<FeeKey, number> = {
    taxAmount,
    serviceAmount,
    discountAmount,
    deliveryAmount,
  };

  const netExtra = taxAmount + serviceAmount + deliveryAmount - discountAmount;
  const equalPerPerson = participantIds.length > 0 ? Math.round(netExtra / participantIds.length) : 0;

  return (
    <div className="min-h-[100dvh] w-full px-page pt-safe pb-safe flex flex-col justify-between gap-lg">
      <TopHeader title="Tax & fees" onBack={() => navigate(-1)} />

      <main className="flex-1 flex flex-col gap-xl">
        <div className="flex flex-col gap-xs">
          <h2 className="font-title text-title-md">Extra charges</h2>
          <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
            Tap any amount to edit before splitting.
          </p>
        </div>

        <Card variant="secondary" className="p-0 overflow-hidden divide-y divide-light-outline dark:divide-dark-outline">
          {FEE_LABELS.map((row) => (
            <button
              key={row.key}
              type="button"
              onClick={() => {
                setEditing(row.key);
                setDraft(String(values[row.key]));
              }}
              className="w-full min-h-[56px] px-xl flex items-center justify-between gap-md text-left"
            >
              <span className="font-body text-body-lg">{row.label}</span>
              <div className="flex items-center gap-sm">
                <span className="font-label text-label-lg tabular-nums">
                  {row.isDiscount && values[row.key] > 0 ? '-' : ''}
                  {formatRp(values[row.key])}
                </span>
                <Icon name="edit" size={16} className="text-light-on-surface-muted" />
              </div>
            </button>
          ))}
        </Card>

        <section className="flex flex-col gap-md">
          <h3 className="font-title text-title-md">How to split these</h3>

          <button
            type="button"
            onClick={() => setFees({ feeSplitMode: 'proportional' })}
            className={[
              'w-full text-left rounded-lg p-xl flex items-center justify-between gap-md transition-colors',
              feeSplitMode === 'proportional'
                ? 'bg-primary text-on-primary'
                : 'bg-light-surface-secondary dark:bg-dark-surface-secondary',
            ].join(' ')}
          >
            <div className="flex flex-col gap-0.5">
              <span className="font-title text-title-md">Proportional to each person's items</span>
              <span className={feeSplitMode === 'proportional' ? 'text-on-primary/80 text-label-md' : 'text-light-on-surface-muted dark:text-dark-on-surface-muted text-label-md'}>
                Fairer when someone ordered more
              </span>
            </div>
            {feeSplitMode === 'proportional' && (
              <span className="w-7 h-7 rounded-full bg-dark-card text-on-dark-card inline-flex items-center justify-center shrink-0">
                <Icon name="check" size={16} strokeWidth={2.5} />
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setFees({ feeSplitMode: 'equal' })}
            className={[
              'w-full text-left rounded-lg p-xl flex items-center justify-between gap-md transition-colors',
              feeSplitMode === 'equal'
                ? 'bg-primary text-on-primary'
                : 'bg-light-surface-secondary dark:bg-dark-surface-secondary',
            ].join(' ')}
          >
            <div className="flex flex-col gap-0.5">
              <span className="font-title text-title-md">Equally</span>
              <span className={feeSplitMode === 'equal' ? 'text-on-primary/80 text-label-md' : 'text-light-on-surface-muted dark:text-dark-on-surface-muted text-label-md'}>
                Same extra {equalPerPerson < 0 ? `-${formatRp(equalPerPerson)}` : formatRp(equalPerPerson)} per person
              </span>
            </div>
            {feeSplitMode === 'equal' && (
              <span className="w-7 h-7 rounded-full bg-dark-card text-on-dark-card inline-flex items-center justify-center shrink-0">
                <Icon name="check" size={16} strokeWidth={2.5} />
              </span>
            )}
          </button>
        </section>
      </main>

      <footer className="pb-xs">
        <Button fullWidth size="lg" onClick={() => navigate('/split/summary')}>
          Next
        </Button>
      </footer>

      <BottomSheet
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={FEE_LABELS.find((f) => f.key === editing)?.label ?? 'Edit fee'}
      >
        <div className="flex flex-col gap-md">
          <TextInputPill
            inputMode="numeric"
            value={draft}
            onChange={(e) => setDraft(e.target.value.replace(/[^\d]/g, ''))}
          />
          <Button
            fullWidth
            size="lg"
            onClick={() => {
              if (editing) setFees({ [editing]: parseRpInput(draft) });
              setEditing(null);
            }}
          >
            Apply
          </Button>
        </div>
      </BottomSheet>
    </div>
  );
}
