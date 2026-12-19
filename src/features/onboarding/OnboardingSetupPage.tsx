import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TopHeader } from '../../components/layout';
import { Badge, Button, Card, TextInputPill } from '../../components/ui';
import { parseRpInput } from '../../domain/money';
import { useDataStore } from '../../stores/useDataStore';

export function OnboardingSetupPage() {
  const navigate = useNavigate();
  const settings = useDataStore((s) => s.settings);
  const updateSettings = useDataStore((s) => s.updateSettings);

  const [name, setName] = useState(settings.userName);
  const [startingBalance, setStartingBalance] = useState(
    settings.startingBalance ? String(settings.startingBalance) : ''
  );
  const [saving, setSaving] = useState(false);

  const finish = async (skipValues = false) => {
    setSaving(true);
    try {
      await updateSettings({
        userName: skipValues ? settings.userName : name.trim(),
        startingBalance: skipValues ? 0 : parseRpInput(startingBalance),
        currency: 'IDR',
        onboardingCompleted: true,
      });
      navigate('/', { replace: true });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full px-page pt-safe pb-safe flex flex-col justify-between gap-xl">
      <TopHeader title="Quick setup" onBack={() => navigate(-1)} />

      <main className="flex-1 flex flex-col gap-xl pt-md">
        <div className="flex flex-col gap-xs">
          <h1 className="font-headline text-headline-lg-mobile">Make Miskino yours</h1>
          <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
            Everything here is optional and can be changed later in Settings.
          </p>
        </div>

        <Card variant="secondary" className="flex flex-col gap-lg">
          <label className="flex flex-col gap-xs">
            <span className="font-label text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Your name (optional)
            </span>
            <TextInputPill
              placeholder="e.g. Rina"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="bg-light-surface dark:bg-dark-surface"
            />
          </label>

          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Currency
            </span>
            <Badge tone="primary">IDR (Rp)</Badge>
          </div>

          <label className="flex flex-col gap-xs">
            <span className="font-label text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Starting balance in Rp (optional)
            </span>
            <TextInputPill
              inputMode="numeric"
              placeholder="e.g. 2500000"
              value={startingBalance}
              onChange={(e) => setStartingBalance(e.target.value.replace(/[^\d]/g, ''))}
              className="bg-light-surface dark:bg-dark-surface tabular-nums"
            />
          </label>
        </Card>
      </main>

      <footer className="flex flex-col gap-sm pb-xs">
        <Button fullWidth size="lg" disabled={saving} onClick={() => void finish(false)}>
          {saving ? 'Saving...' : 'Start tracking'}
        </Button>
        <Button
          fullWidth
          size="lg"
          variant="secondary"
          disabled={saving}
          onClick={() => void finish(true)}
        >
          Skip for now
        </Button>
      </footer>
    </div>
  );
}
