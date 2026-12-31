import { useNavigate } from 'react-router-dom';
import { TopHeader } from '../../components/layout';
import { Button, Card, Icon } from '../../components/ui';
import { useScanStore } from '../../stores/useScanStore';

export function ScanErrorPage() {
  const navigate = useNavigate();
  const previewUrl = useScanStore((s) => s.previewUrl);
  const scanError = useScanStore((s) => s.scanError);

  return (
    <div className="min-h-[100dvh] w-full px-page pt-safe pb-safe flex flex-col justify-between gap-lg">
      <TopHeader title="Scan receipt" onClose={() => navigate('/')} />

      <main className="flex-1 flex flex-col items-center justify-center text-center gap-xl">
        {previewUrl && (
          <div className="w-40 h-52 rounded-xl overflow-hidden border border-light-outline dark:border-dark-outline bg-light-surface-secondary dark:bg-dark-surface-secondary">
            <img src={previewUrl} alt="Unreadable receipt" className="w-full h-full object-cover opacity-75" />
          </div>
        )}
        <Card variant="warning" className="flex flex-col items-center text-center gap-sm w-full">
          <Icon name="visibility_off" size={28} />
          <h2 className="font-headline text-headline-md">We couldn't read this one clearly</h2>
          <p className="font-body text-body-md">
            Your photo is still attached. You can try another shot or type the amount yourself.
          </p>
          {scanError && (
            <p className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted break-words">
              {scanError}
            </p>
          )}
        </Card>
      </main>

      <footer className="flex flex-col gap-sm pb-xs">
        <Button fullWidth size="lg" onClick={() => navigate('/scan', { replace: true })}>
          Try again
        </Button>
        <Button
          fullWidth
          size="lg"
          variant="secondary"
          onClick={() => navigate('/add', { replace: true })}
        >
          Enter manually
        </Button>
      </footer>
    </div>
  );
}
