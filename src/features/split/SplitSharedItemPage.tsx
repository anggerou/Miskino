import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { TopHeader } from '../../components/layout';
import {
  AvatarCircle,
  Badge,
  Button,
  Card,
  PillSegmentedControl,
  TextInputPill,
} from '../../components/ui';
import { formatRp, parseRpInput } from '../../domain/money';
import { useDataStore } from '../../stores/useDataStore';
import { useSplitStore } from '../../stores/useSplitStore';

export function SplitSharedItemPage() {
  const { itemId } = useParams<{ itemId: string }>();
  const navigate = useNavigate();

  const people = useDataStore((s) => s.people);
  const participantIds = useSplitStore((s) => s.participantIds);
  const items = useSplitStore((s) => s.items);
  const assignments = useSplitStore((s) => s.assignments);
  const setAssignment = useSplitStore((s) => s.setAssignment);

  const item = items.find((i) => i.id === itemId);
  const existing = assignments.find((a) => a.itemId === itemId);

  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    if (existing) {
      const keys = Object.keys(existing.byPerson).filter((k) => existing.byPerson[k] > 0);
      if (keys.length) return keys;
    }
    return participantIds;
  });
  const [splitType, setSplitType] = useState<'equal' | 'custom'>(
    existing?.mode === 'amount' || existing?.mode === 'percent' ? 'custom' : 'equal'
  );
  const [customMode, setCustomMode] = useState<'amount' | 'percent'>(
    existing?.mode === 'percent' ? 'percent' : 'amount'
  );
  const [customValues, setCustomValues] = useState<Record<string, string>>(() => {
    const out: Record<string, string> = {};
    if (existing && (existing.mode === 'amount' || existing.mode === 'percent')) {
      for (const [k, v] of Object.entries(existing.byPerson)) out[k] = String(v);
    }
    return out;
  });

  const targetSum = item ? item.lineTotal : 0;
  const enteredSum = useMemo(
    () =>
      selectedIds.reduce((acc, pid) => acc + parseRpInput(customValues[pid] ?? '0'), 0),
    [selectedIds, customValues]
  );

  if (!item) {
    return (
      <div className="min-h-[100dvh] w-full px-page pt-safe pb-safe flex flex-col justify-between">
        <TopHeader title="Shared item" onBack={() => navigate(-1)} />
        <p className="text-center text-light-on-surface-muted dark:text-dark-on-surface-muted">
          Item not found.
        </p>
        <Button fullWidth onClick={() => navigate(-1)}>
          Back
        </Button>
      </div>
    );
  }

  const togglePerson = (pid: string) => {
    setSelectedIds((prev) =>
      prev.includes(pid) ? (prev.length > 1 ? prev.filter((x) => x !== pid) : prev) : [...prev, pid]
    );
  };

  const isMatched =
    splitType === 'equal'
      ? selectedIds.length > 0
      : customMode === 'amount'
        ? enteredSum === targetSum
        : enteredSum === 100;

  const handleDone = () => {
    if (!isMatched) return;
    if (splitType === 'equal') {
      const byPerson: Record<string, number> = {};
      for (const pid of selectedIds) byPerson[pid] = 1;
      setAssignment({ itemId: item.id, mode: 'equal', byPerson });
    } else {
      const byPerson: Record<string, number> = {};
      for (const pid of selectedIds) {
        const val = parseRpInput(customValues[pid] ?? '0');
        if (val > 0) byPerson[pid] = val;
      }
      setAssignment({ itemId: item.id, mode: customMode, byPerson });
    }
    navigate(-1);
  };

  return (
    <div className="min-h-[100dvh] w-full px-page pt-safe pb-safe flex flex-col justify-between gap-lg">
      <TopHeader title="Shared item" onBack={() => navigate(-1)} />

      <main className="flex-1 flex flex-col gap-xl">
        <div className="flex flex-col items-center text-center gap-xs">
          <h2 className="font-headline text-headline-md">{item.name}</h2>
          <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
            Shared by {selectedIds.length} {selectedIds.length === 1 ? 'person' : 'people'}
          </p>
          <p className="font-display text-display-lg-mobile tabular-nums">
            {formatRp(item.lineTotal)}
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-md">
          {participantIds.map((pid) => {
            const p = people.find((x) => x.id === pid);
            const selected = selectedIds.includes(pid);
            return (
              <button
                key={pid}
                type="button"
                onClick={() => togglePerson(pid)}
                className="flex flex-col items-center gap-1"
              >
                <AvatarCircle initials={p?.initials ?? 'FR'} size="lg" selected={selected} />
                <span className="font-label text-label-sm">
                  {p?.isMe ? 'You' : p?.name ?? 'Friend'}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-md">
          <PillSegmentedControl
            layoutId="shared-split-type"
            ariaLabel="Split type"
            value={splitType}
            onChange={setSplitType}
            className="w-full"
            options={[
              { value: 'equal', label: 'Split equally' },
              { value: 'custom', label: 'Custom split' },
            ]}
          />

          {splitType === 'custom' && (
            <>
              <PillSegmentedControl
                layoutId="shared-custom-mode"
                ariaLabel="Custom split mode"
                value={customMode}
                onChange={setCustomMode}
                className="w-full"
                options={[
                  { value: 'amount', label: 'Amount' },
                  { value: 'percent', label: 'Percent' },
                ]}
              />

              <Card variant="secondary" className="flex flex-col gap-md">
                {selectedIds.map((pid) => {
                  const p = people.find((x) => x.id === pid);
                  return (
                    <div key={pid} className="flex items-center justify-between gap-md">
                      <div className="flex items-center gap-sm shrink-0">
                        <AvatarCircle initials={p?.initials ?? 'FR'} size="sm" />
                        <span className="font-body text-body-md">
                          {p?.isMe ? 'You' : p?.name ?? 'Friend'}
                        </span>
                      </div>
                      <TextInputPill
                        inputMode="numeric"
                        placeholder={customMode === 'amount' ? 'Rp' : '%'}
                        value={customValues[pid] ?? ''}
                        onChange={(e) =>
                          setCustomValues((prev) => ({
                            ...prev,
                            [pid]: e.target.value.replace(/[^\d]/g, ''),
                          }))
                        }
                        className="max-w-[140px] text-right tabular-nums bg-light-surface dark:bg-dark-surface"
                      />
                    </div>
                  );
                })}
              </Card>
            </>
          )}

          <div className="flex justify-center">
            {isMatched ? (
              <Badge tone="income" icon="check_circle">
                {customMode === 'percent' && splitType === 'custom'
                  ? 'Total 100% matched'
                  : `Total ${formatRp(targetSum)} matched`}
              </Badge>
            ) : (
              <Badge tone="warning" icon="warning">
                {customMode === 'percent'
                  ? `${enteredSum}% of 100%`
                  : `${formatRp(enteredSum)} of ${formatRp(targetSum)}`}
              </Badge>
            )}
          </div>
        </div>
      </main>

      <footer className="pb-xs">
        <Button fullWidth size="lg" disabled={!isMatched} onClick={handleDone}>
          Done
        </Button>
      </footer>
    </div>
  );
}
