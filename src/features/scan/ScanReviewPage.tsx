import { useNavigate } from 'react-router-dom';
import { TopHeader } from '../../components/layout';
import { Button } from '../../components/ui';
import { useScanStore } from '../../stores/useScanStore';

export function ScanReviewPage() {
  const navigate = useNavigate();
  const previewUrl = useScanStore((s) => s.previewUrl);

  if (!previewUrl) {
    return (
      <div className="min-h-[100dvh] w-full px-page pt-safe pb-safe flex flex-col justify-between">
        <TopHeader title="Check photo" onBack={() => navigate('/scan', { replace: true })} />
        <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted text-center">
          No photo captured yet.
        </p>
        <Button fullWidth size="lg" onClick={() => navigate('/scan', { replace: true })}>
          Back to camera
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] w-full px-page pt-safe pb-safe flex flex-col justify-between gap-lg">
      <TopHeader title="Check photo" onBack={() => navigate('/scan', { replace: true })} />

      <main className="flex-1 flex flex-col items-center justify-center gap-lg">
        <div className="w-full h-[420px] rounded-xl overflow-hidden bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline">
          <img src={previewUrl} alt="Captured receipt" className="w-full h-full object-contain" />
        </div>
        <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted text-center max-w-[280px]">
          Make sure the total and items are easy to read.
        </p>
      </main>

      <footer className="grid grid-cols-2 gap-md pb-xs">
        <Button variant="secondary" size="lg" onClick={() => navigate('/scan', { replace: true })}>
          Retake
        </Button>
        <Button size="lg" onClick={() => navigate('/scan/processing', { replace: true })}>
          Use photo
        </Button>
      </footer>
    </div>
  );
}
