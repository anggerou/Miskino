import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TopHeader } from '../../components/layout';
import { Button, Card } from '../../components/ui';
import { isStandalonePwa } from '../../lib/navigation';
import { getNewTabNavigationEnabled } from '../../config/featureFlags';
import { getReceiptReader } from '../../adapters/ocr';
import { useDataStore } from '../../stores/useDataStore';
import { useUiStore } from '../../stores/useUiStore';

function detectWasmSimd(): boolean {
  try {
    return (
      typeof WebAssembly === 'object' &&
      WebAssembly.validate(
        new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])
      )
    );
  } catch {
    return false;
  }
}

function detectIosVersion(ua: string): string {
  const m = ua.match(/OS (\d+[_\d]*)/i);
  return m ? m[1].replace(/_/g, '.') : 'Non-iOS / Unknown';
}

export function CameraDebugPage() {
  const navigate = useNavigate();
  const showToast = useUiStore((s) => s.showToast);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [camResult, setCamResult] = useState<string>('Not run yet');
  const [tracksInfo, setTracksInfo] = useState<string>('—');
  const [videoSize, setVideoSize] = useState<string>('—');
  const [captureResult, setCaptureResult] = useState<string>('Not run yet');
  const [ocrResult, setOcrResult] = useState<string>('Not run yet');

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const envInfo = {
    isSecureContext: typeof window !== 'undefined' ? String(window.isSecureContext) : 'n/a',
    protocol: typeof location !== 'undefined' ? location.protocol : 'n/a',
    origin: typeof location !== 'undefined' ? location.origin : 'n/a',
    mediaDevices: typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices) ? 'present' : 'MISSING',
    getUserMedia:
      typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getUserMedia === 'function'
        ? 'present'
        : 'MISSING',
    standalonePwa: String(isStandalonePwa()),
    newTabFlag: String(getNewTabNavigationEnabled()),
    iosVersion: detectIosVersion(ua),
    wasm: typeof WebAssembly === 'object' ? 'supported' : 'MISSING',
    wasmSimd: detectWasmSimd() ? 'supported' : 'NOT supported (needs non-SIMD fallback)',
    userAgent: ua,
  };

  const stopStream = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };

  const runCameraTest = async () => {
    stopStream();
    setCamResult('Requesting camera...');
    setTracksInfo('—');
    setVideoSize('—');

    if (!navigator.mediaDevices?.getUserMedia) {
      setCamResult('FAIL: navigator.mediaDevices.getUserMedia is undefined');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      const tracks = stream.getVideoTracks();
      setTracksInfo(
        tracks
          .map((t) => `${t.label || 'video'} (${t.readyState}) ${JSON.stringify(t.getSettings?.() ?? {})}`)
          .join('\n')
      );
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setVideoSize(`${videoRef.current.videoWidth}x${videoRef.current.videoHeight}`);
      }
      setCamResult('PASS: Stream active and playing');
    } catch (err) {
      const e = err as Error;
      setCamResult(`FAIL: ${e?.name || 'Error'} — ${e?.message || String(err)}`);
    }
  };

  const runCaptureAndOcrTest = async () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) {
      setCaptureResult('FAIL: No active video frame. Run Camera Test first.');
      return;
    }
    try {
      const canvas = document.createElement('canvas');
      canvas.width = Math.min(video.videoWidth, 800);
      canvas.height = Math.round((video.videoHeight / video.videoWidth) * canvas.width);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context unavailable');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.85));
      canvas.width = 0;
      canvas.height = 0;
      if (!blob) throw new Error('canvas.toBlob returned null');
      setCaptureResult(`PASS: ${blob.type}, ${blob.size} bytes`);

      setOcrResult('Scanning with DeepSeek...');
      const reader = getReceiptReader();
      const categories = useDataStore.getState().categories;
      const parsed = await reader.read(blob, categories);
      setOcrResult(
        `PASS: ${parsed.merchant} — total ${parsed.totalAmount} — ${parsed.items.length} item(s)`
      );
    } catch (err) {
      const e = err as Error;
      setOcrResult(`FAIL: ${e?.name || 'Error'} — ${e?.message || String(err)}`);
    }
  };

  const copyReport = async () => {
    const report = JSON.stringify(
      { ...envInfo, camResult, tracksInfo, videoSize, captureResult, ocrResult },
      null,
      2
    );
    try {
      await navigator.clipboard.writeText(report);
      showToast('Diagnostics report copied', 'success');
    } catch {
      showToast('Could not copy to clipboard', 'warning');
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface px-page pt-safe pb-safe flex flex-col gap-lg">
      <TopHeader
        title="Camera diagnostics"
        onBack={() => {
          stopStream();
          navigate('/settings');
        }}
      />

      <Card variant="secondary" className="flex flex-col gap-xs text-label-md">
        {Object.entries(envInfo).map(([k, v]) => (
          <div key={k} className="flex justify-between gap-md border-b border-light-outline dark:border-dark-outline py-1 last:border-none">
            <span className="font-semibold shrink-0">{k}</span>
            <span className="text-right break-all text-light-on-surface-muted dark:text-dark-on-surface-muted">{v}</span>
          </div>
        ))}
      </Card>

      <div className="flex flex-col gap-sm">
        <Button fullWidth onClick={() => void runCameraTest()}>
          Run live getUserMedia test
        </Button>
        <Button fullWidth variant="secondary" onClick={() => void runCaptureAndOcrTest()}>
          Run test capture + AI scan
        </Button>
        <Button fullWidth variant="dark" onClick={() => void copyReport()}>
          Copy report
        </Button>
      </div>

      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        className="w-full h-48 rounded-[24px] bg-black object-cover"
      />

      <Card variant="secondary" className="flex flex-col gap-xs text-label-md">
        <div><strong>Camera:</strong> {camResult}</div>
        <div><strong>Video size:</strong> {videoSize}</div>
        <div><strong>Tracks:</strong> <pre className="whitespace-pre-wrap text-label-sm">{tracksInfo}</pre></div>
        <div><strong>Capture:</strong> {captureResult}</div>
        <div><strong>OCR:</strong> {ocrResult}</div>
      </Card>
    </div>
  );
}
