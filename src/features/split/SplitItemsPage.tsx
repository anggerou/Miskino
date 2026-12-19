import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BottomSheet, TopHeader } from '../../components/layout';
import {
  AvatarCircle,
  Button,
  Card,
  Chip,
  Icon,
  QuantityStepper,
  StepProgressBar,
  TextInputPill,
  WarningPill,
} from '../../components/ui';
import { formatRp, generateId, parseRpInput } from '../../domain/money';
import { isItemFullyAssigned } from '../../domain/splitMath';
import type { SplitAssignment } from '../../domain/types';
import { useDataStore } from '../../stores/useDataStore';
import { useSplitStore } from '../../stores/useSplitStore';

export function SplitItemsPage() {
  const navigate = useNavigate();
  const people = useDataStore((s) => s.people);
  const participantIds = useSplitStore((s) => s.participantIds);
  const items = useSplitStore((s) => s.items);
  const assignments = useSplitStore((s) => s.assignments);
  const setItems = useSplitStore((s) => s.setItems);
  const setAssignment = useSplitStore((s) => s.setAssignment);
  const setAllAssignments = useSplitStore((s) => s.setAllAssignments);

  const [addItemOpen, setAddItemOpen] = useState(false);
  const [itemName, setItemName] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [itemQty, setItemQty] = useState(1);

  const meId = people.find((p) => p.isMe)?.id ?? participantIds[0] ?? 'person_me';
  const assignmentMap = new Map(assignments.map((a) => [a.itemId, a]));

  const assignedCount = items.filter((item) =>
    isItemFullyAssigned(item, assignmentMap.get(item.id))
  ).length;
  const allAssigned = items.length > 0 && assignedCount === items.length;

  const splitEverythingEqually = () => {
    const next: SplitAssignment[] = items.map((item) => {
      const byPerson: Record<string, number> = {};
      for (const pid of participantIds) byPerson[pid] = 1;
      return { itemId: item.id, mode: 'equal', byPerson };
    });
    setAllAssignments(next);
  };

  const assignAllToMe = () => {
    const next: SplitAssignment[] = items.map((item) => ({
      itemId: item.id,
      mode: 'qty',
      byPerson: { [meId]: item.qty },
    }));
    setAllAssignments(next);
  };

  const resetAll = () => setAllAssignments([]);

  const updateQty = (itemId: string, maxQty: number, personId: string, nextVal: number) => {
    const cur = assignmentMap.get(itemId);
    const byPerson = cur?.mode === 'qty' ? { ...cur.byPerson } : {};
    const otherSum = Object.entries(byPerson)
      .filter(([k]) => k !== personId)
      .reduce((acc, [, v]) => acc + v, 0);
    const clamped = Math.max(0, Math.min(maxQty - otherSum, nextVal));
    if (clamped > 0) byPerson[personId] = clamped;
    else delete byPerson[personId];
    setAssignment({ itemId, mode: 'qty', byPerson });
  };

  const toggleSinglePerson = (itemId: string, personId: string) => {
    const cur = assignmentMap.get(itemId);
    const byPerson = cur?.mode === 'equal' ? { ...cur.byPerson } : {};
    if (byPerson[personId]) delete byPerson[personId];
    else byPerson[personId] = 1;
    setAssignment({ itemId, mode: 'equal', byPerson });
  };

  const handleAddManualItem = () => {
    const price = parseRpInput(itemPrice);
    if (!itemName.trim() || price <= 0) return;
    setItems([
      ...items,
      {
        id: generateId('item'),
        name: itemName.trim(),
        qty: itemQty,
        unitPrice: price,
        lineTotal: price * itemQty,
      },
    ]);
    setItemName('');
    setItemPrice('');
    setItemQty(1);
    setAddItemOpen(false);
  };

  return (
    <div className="min-h-[100dvh] w-full px-page pt-safe pb-safe flex flex-col justify-between gap-lg">
      <div className="flex flex-col gap-md">
        <TopHeader
          title="Assign items"
          onBack={() => navigate(-1)}
          trailing={
            <button
              type="button"
              onClick={() => navigate('/split/fees')}
              className="min-h-[48px] px-lg rounded-full bg-light-surface-secondary dark:bg-dark-surface-secondary font-label text-label-md"
            >
              Fees
            </button>
          }
        />
        <StepProgressBar currentStep={1} />
      </div>

      <main className="flex-1 flex flex-col gap-md">
        {/* Quick actions */}
        <div className="flex items-center gap-sm overflow-x-auto no-scrollbar pb-xs">
          <Chip showCheckWhenSelected={false} onClick={splitEverythingEqually}>
            Split everything equally
          </Chip>
          <Chip showCheckWhenSelected={false} onClick={assignAllToMe}>
            Assign all to me
          </Chip>
          <Chip showCheckWhenSelected={false} onClick={resetAll}>
            Reset
          </Chip>
        </div>

        {/* Item cards */}
        {items.map((item) => {
          const asgn = assignmentMap.get(item.id);
          const done = isItemFullyAssigned(item, asgn);
          const qtyAssigned =
            asgn?.mode === 'qty'
              ? Object.values(asgn.byPerson).reduce((a, b) => a + b, 0)
              : done
                ? item.qty
                : 0;

          return (
            <Card key={item.id} variant="secondary" className="flex flex-col gap-md">
              <div className="flex items-start justify-between gap-sm">
                <div className="flex flex-col min-w-0 gap-0.5">
                  <span className="font-title text-title-md">
                    {item.name} {item.qty > 1 ? `x${item.qty}` : ''}
                  </span>
                  <span className="text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
                    Qty {item.qty} · {formatRp(item.unitPrice)} each
                  </span>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="font-label text-label-lg tabular-nums">
                    {formatRp(item.lineTotal)}
                  </span>
                  {done ? (
                    <span className="inline-flex items-center gap-1 text-label-sm text-light-income-text dark:text-dark-income-text">
                      <Icon name="check" size={14} strokeWidth={2.5} />
                      {asgn?.mode === 'qty' ? `${qtyAssigned} of ${item.qty} assigned` : 'Assigned'}
                    </span>
                  ) : (
                    <WarningPill>Please assign</WarningPill>
                  )}
                </div>
              </div>

              {item.qty > 1 ? (
                <div className="flex flex-col gap-sm pt-xs border-t border-light-outline dark:border-dark-outline">
                  {participantIds.map((pid) => {
                    const p = people.find((x) => x.id === pid);
                    const count = asgn?.mode === 'qty' ? asgn.byPerson[pid] ?? 0 : 0;
                    return (
                      <div key={pid} className="flex items-center justify-between gap-md">
                        <div className="flex items-center gap-sm min-w-0">
                          <AvatarCircle initials={p?.initials ?? 'FR'} size="sm" selected={count > 0} />
                          <span className="font-body text-body-md truncate">
                            {p?.isMe ? 'You' : p?.name ?? 'Friend'}
                          </span>
                        </div>
                        <QuantityStepper
                          value={count}
                          min={0}
                          max={item.qty}
                          ariaLabel={`${item.name} for ${p?.name ?? 'Friend'}`}
                          onChange={(val) => updateQty(item.id, item.qty, pid, val)}
                        />
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-sm pt-xs border-t border-light-outline dark:border-dark-outline">
                  {participantIds.map((pid) => {
                    const p = people.find((x) => x.id === pid);
                    const isSelected = Boolean(asgn && (asgn.byPerson[pid] ?? 0) > 0);
                    return (
                      <button
                        key={pid}
                        type="button"
                        onClick={() => toggleSinglePerson(item.id, pid)}
                        aria-pressed={isSelected}
                        className="flex flex-col items-center gap-1"
                      >
                        <AvatarCircle
                          initials={p?.initials ?? 'FR'}
                          size="md"
                          selected={isSelected}
                        />
                        <span className="text-label-sm">
                          {p?.isMe ? 'You' : p?.name.split(' ')[0] ?? 'Friend'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                onClick={() => navigate(`/split/shared-item/${item.id}`)}
                className="self-start min-h-[40px] px-md rounded-full bg-light-surface dark:bg-dark-surface font-label text-label-sm inline-flex items-center gap-xs"
              >
                <Icon name="call_split" size={14} />
                Shared item options
              </button>
            </Card>
          );
        })}

        <button
          type="button"
          onClick={() => setAddItemOpen(true)}
          className="w-full min-h-[52px] rounded-full border border-dashed border-light-outline dark:border-dark-outline font-label text-label-md inline-flex items-center justify-center gap-xs"
        >
          <Icon name="add" size={18} />
          Add item manually
        </button>
      </main>

      <footer className="flex flex-col gap-sm pb-xs pt-sm">
        <p className="text-center font-label text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
          {allAssigned
            ? `Assigned ${assignedCount} of ${items.length} items`
            : `Assigned ${assignedCount} of ${items.length} items — assign all items to continue`}
        </p>
        <Button fullWidth size="lg" disabled={!allAssigned} onClick={() => navigate('/split/summary')}>
          Next
        </Button>
      </footer>

      <BottomSheet open={addItemOpen} onClose={() => setAddItemOpen(false)} title="Add item manually">
        <div className="flex flex-col gap-md">
          <TextInputPill
            placeholder="Item name"
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
          />
          <TextInputPill
            inputMode="numeric"
            placeholder="Unit price (Rp)"
            value={itemPrice}
            onChange={(e) => setItemPrice(e.target.value.replace(/[^\d]/g, ''))}
          />
          <div className="flex items-center justify-between">
            <span className="font-body text-body-md">Quantity</span>
            <QuantityStepper value={itemQty} min={1} max={20} onChange={setItemQty} ariaLabel="Item quantity" />
          </div>
          <Button
            fullWidth
            size="lg"
            disabled={!itemName.trim() || parseRpInput(itemPrice) <= 0}
            onClick={handleAddManualItem}
          >
            Add item
          </Button>
        </div>
      </BottomSheet>
    </div>
  );
}
