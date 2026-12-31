import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { getReceiptReader } from '../../adapters/ocr';
import { TopHeader } from '../../components/layout';
import { ProgressBar } from '../../components/ui';
import { useDataStore } from '../../stores/useDataStore';
import { useScanStore } from '../../stores/useScanStore';

export function ScanProcessingPage() {
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const compressed = useScanStore((s) => s.compressed);
  const previewUrl = useScanStore((s) => s.previewUrl);
  const setParsed = useScanStore((s) => s.setParsed);
  const setScanError = useScanStore((s) => s.setScanError);
  const categories = useDataStore((s) => s.categories);

  const [progress, setProgress] = useState(5);

  useEffect(() => {
    if (!compressed) {
      navigate('/scan', { replace: true });
      return;
    }

    let cancelled = false;
    async function runScan() {
      setScanError(null);
      try {
        const reader = getReceiptReader();
        const result = await reader.read(compressed!.blob, categories, (pct) => {
          if (!cancelled) setProgress(pct);
        });
        if (cancelled) return;
        setParsed(result);
        if (result.unreadable) {
          setScanError('No readable total or items were found in that photo.');
          navigate('/scan/error', { replace: true });
        } else {
          navigate('/scan/result', { replace: true });
        }
      } catch (err) {
        if (!cancelled) {
          setScanError(err instanceof Error ? err.message : String(err));
          navigate('/scan/error', { replace: true });
        }
      }
    }

    void runScan();
    return () => {
      cancelled = true;
    };
  }, [compressed, categories, navigate, setParsed, setScanError]);

  return (
    <div className="min-h-[100dvh] w-full px-page pt-safe pb-safe flex flex-col justify-between gap-lg">
      <TopHeader title="Almost done" onClose={() => navigate('/scan', { replace: true })} />

      <main className="flex-1 flex flex-col items-center justify-center gap-xl">
        <div className="relative w-full max-w-[300px] h-[360px] rounded-xl overflow-hidden bg-light-surface-secondary dark:bg-dark-surface-secondary border border-light-outline dark:border-dark-outline">
          {previewUrl && (
            <img src={previewUrl} alt="Scanning receipt" className="w-full h-full object-cover opacity-85" />
          )}
          {!reducedMotion && (
            <motion.div
              aria-hidden="true"
              className="absolute inset-x-0 h-1 bg-primary shadow-[0_0_20px_rgba(198,255,61,0.9)]"
              animate={{ top: ['4%', '94%', '4%'] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            />
          )}
        </div>

        <div className="flex flex-col items-center text-center gap-sm w-full max-w-[280px]">
          <h2 className="font-headline text-headline-md">Reading your receipt...</h2>
          <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
            Sending it to DeepSeek AI to find the store, items, and total
          </p>
          <ProgressBar value={progress} ariaLabel="Receipt reading progress" className="mt-sm" />
          <span className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
            {progress}%
          </span>
        </div>
      </main>

      <div className="h-4" />
    </div>
  );
}
