import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BottomSheet, TopHeader } from '../../components/layout';
import {
  AvatarCircle,
  Badge,
  Button,
  Card,
  Chip,
  Icon,
  StepProgressBar,
  TextInputPill,
} from '../../components/ui';
import { formatRp } from '../../domain/money';
import { useDataStore } from '../../stores/useDataStore';
import { useSplitStore } from '../../stores/useSplitStore';
import { useUiStore } from '../../stores/useUiStore';

export function SplitPeoplePage() {
  const navigate = useNavigate();
  const showToast = useUiStore((s) => s.showToast);

  const people = useDataStore((s) => s.people);
  const addPerson = useDataStore((s) => s.addPerson);
  const participantIds = useSplitStore((s) => s.participantIds);
  const setParticipants = useSplitStore((s) => s.setParticipants);
  const items = useSplitStore((s) => s.items);
  const taxAmount = useSplitStore((s) => s.taxAmount);
  const serviceAmount = useSplitStore((s) => s.serviceAmount);
  const discountAmount = useSplitStore((s) => s.discountAmount);
  const deliveryAmount = useSplitStore((s) => s.deliveryAmount);

  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const [newName, setNewName] = useState('');

  const me = people.find((p) => p.isMe);
  const meId = me?.id ?? 'person_me';
  const ensuredSelected = participantIds.includes(meId)
    ? participantIds
    : [meId, ...participantIds];

  const billTotal =
    items.reduce((a, i) => a + i.lineTotal, 0) +
    taxAmount +
    serviceAmount +
    deliveryAmount -
    discountAmount;

  const recentFriends = people.filter((p) => !p.isMe && !ensuredSelected.includes(p.id));

  const toggleFriend = (id: string) => {
    if (id === meId) return;
    if (ensuredSelected.includes(id)) {
      setParticipants(ensuredSelected.filter((pid) => pid !== id));
    } else if (ensuredSelected.length >= 12) {
      showToast('Up to 12 people per bill', 'warning');
    } else {
      setParticipants([...ensuredSelected, id]);
    }
  };

  const applyPreset = async (targetCount: number) => {
    const friends = people.filter((p) => !p.isMe);
    const chosen = [meId, ...friends.slice(0, targetCount - 1).map((f) => f.id)];
    setParticipants(chosen);
    if (chosen.length < targetCount) {
      showToast(`Add ${targetCount - chosen.length} more friend(s) below`, 'info');
      setAddSheetOpen(true);
    }
  };

  const handleAddPerson = async () => {
    const clean = newName.trim();
    if (!clean) return;
    const p = await addPerson(clean);
    if (ensuredSelected.length < 12) {
      setParticipants([...ensuredSelected, p.id]);
    }
    setNewName('');
    setAddSheetOpen(false);
  };

  return (
    <div className="min-h-[100dvh] w-full px-page pt-safe pb-safe flex flex-col justify-between gap-lg">
      <div className="flex flex-col gap-md">
        <TopHeader
          title="Split bill"
          onBack={() => navigate(-1)}
          trailing={<Badge tone="neutral">{ensuredSelected.length} / 12</Badge>}
        />
        <StepProgressBar currentStep={0} />
      </div>

      <main className="flex-1 flex flex-col gap-xl">
        <div className="flex flex-col gap-xs">
          <h2 className="font-headline text-headline-lg-mobile">Who's joining?</h2>
          <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
            Add up to 12 people for this {formatRp(Math.max(0, billTotal))} receipt.
          </p>
        </div>

        {/* Presets */}
        <div className="flex flex-wrap gap-sm">
          <Chip icon="group" showCheckWhenSelected={false} onClick={() => void applyPreset(2)}>
            Just me and 1 friend
          </Chip>
          <Chip icon="groups" showCheckWhenSelected={false} onClick={() => void applyPreset(4)}>
            Group of 4
          </Chip>
        </div>

        {/* Selected Participants */}
        <section className="flex flex-col gap-md">
          <div className="flex flex-wrap gap-md">
            {ensuredSelected.map((pid) => {
              const p = people.find((x) => x.id === pid);
              const label = p?.isMe ? 'You' : p?.name ?? 'Friend';
              return (
                <div key={pid} className="flex flex-col items-center gap-xs">
                  <AvatarCircle
                    initials={p?.initials ?? (pid === meId ? 'YO' : 'FR')}
                    size="lg"
                    tone={p?.isMe ? 'primary' : 'dark'}
                    onRemove={pid === meId ? undefined : () => toggleFriend(pid)}
                    removeLabel={`Remove ${label}`}
                  />
                  <span className="font-label text-label-sm max-w-[64px] truncate">{label}</span>
                </div>
              );
            })}

            {ensuredSelected.length < 12 && (
              <button
                type="button"
                onClick={() => setAddSheetOpen(true)}
                className="flex flex-col items-center gap-xs"
              >
                <span className="w-14 h-14 rounded-full border border-dashed border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary inline-flex items-center justify-center">
                  <Icon name="person_add" size={22} />
                </span>
                <span className="font-label text-label-sm">Add person</span>
              </button>
            )}
          </div>
        </section>

        {/* Recent Friends */}
        {recentFriends.length > 0 && (
          <section className="flex flex-col gap-sm">
            <h3 className="font-title text-title-md">Recent friends</h3>
            <Card variant="secondary" className="p-0 overflow-hidden divide-y divide-light-outline dark:divide-dark-outline">
              {recentFriends.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => toggleFriend(f.id)}
                  className="w-full min-h-[56px] px-xl flex items-center justify-between gap-md text-left hover:bg-light-outline/40 dark:hover:bg-dark-outline/40"
                >
                  <div className="flex items-center gap-md">
                    <AvatarCircle initials={f.initials} size="sm" />
                    <span className="font-body text-body-lg">{f.name}</span>
                  </div>
                  <Icon name="add" size={20} />
                </button>
              ))}
            </Card>
          </section>
        )}
      </main>

      <footer className="pb-xs">
        <Button
          fullWidth
          size="lg"
          disabled={ensuredSelected.length < 2}
          onClick={() => {
            setParticipants(ensuredSelected);
            navigate('/split/items');
          }}
        >
          {ensuredSelected.length < 2 ? 'Add at least 1 friend' : 'Next'}
        </Button>
      </footer>

      <BottomSheet open={addSheetOpen} onClose={() => setAddSheetOpen(false)} title="Add person">
        <div className="flex flex-col gap-md">
          <TextInputPill
            placeholder="Friend's name (e.g. Sari)"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void handleAddPerson()}
          />
          <Button fullWidth size="lg" disabled={!newName.trim()} onClick={handleAddPerson}>
            Add to bill
          </Button>
        </div>
      </BottomSheet>
    </div>
  );
}
