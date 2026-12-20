import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { compressReceiptImage } from '../../adapters/ocr/imageCompress';
import { Badge, Button, Icon, IconButton, PillSegmentedControl } from '../../components/ui';
import {
  captureVideoFrame,
  checkCameraSupport,
  mapCameraError,
  requestCameraStream,
  stopMediaStream,
  type CameraErrorInfo,
} from '../../lib/camera';
import { useScanStore } from '../../stores/useScanStore';
import { useUiStore } from '../../stores/useUiStore';

export function ScanCameraPage() {
  const navigate = useNavigate();
  const showToast = useUiStore((s) => s.showToast);
  const setCaptured = useScanStore((s) => s.setCaptured);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [camState, setCamState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [camError, setCamError] = useState<CameraErrorInfo | null>(null);
  const [flashOn, setFlashOn] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const [longReceipt, setLongReceipt] = useState(false);

  const stopCamera = useCallback(() => {
    stopMediaStream(streamRef.current);
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setFlashOn(false);
  }, []);

  const startCamera = useCallback(async () => {
    stopCamera();
    setCamState('loading');
    setCamError(null);

    const support = checkCameraSupport();
    if (!support.ok) {
      setCamError(support.error);
      setCamState('error');
      return;
    }

    try {
      const stream = await requestCameraStream();
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        videoRef.current.muted = true;
        await videoRef.current.play().catch(() => {});
      }
      const track = stream.getVideoTracks()[0];
      const caps = track?.getCapabilities?.() as { torch?: boolean } | undefined;
      setTorchSupported(Boolean(caps?.torch));
      setCamState('ready');
    } catch (err) {
      setCamError(mapCameraError(err));
      setCamState('error');
    }
  }, [stopCamera]);

  useEffect(() => {
    void startCamera();

    const onVisibility = () => {
      if (document.hidden) {
        stopCamera();
      } else {
        void startCamera();
      }
    };
    const onPageHide = () => stopCamera();

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      stopCamera();
    };
  }, [startCamera, stopCamera]);

  const toggleFlash = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track || !torchSupported) {
      showToast('Flash not supported on this device', 'info');
      return;
    }
    const next = !flashOn;
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      });
      setFlashOn(next);
    } catch {
      showToast('Could not toggle flash', 'warning');
    }
  };

  const handleBlob = async (blob: Blob) => {
    try {
      const compressed = await compressReceiptImage(blob);
      const previewUrl = URL.createObjectURL(compressed.blob);
      setCaptured(compressed, previewUrl);
      navigate('/scan/review');
    } catch {
      showToast('Could not load that image', 'warning');
    }
  };

  const handleCapture = async () => {
    const video = videoRef.current;
    if (!video || camState !== 'ready' || video.videoWidth === 0) {
      fileInputRef.current?.click();
      return;
    }
    const blob = await captureVideoFrame(video, 1600, 0.85);
    if (blob) await handleBlob(blob);
  };

  const handleModeChange = (next: 'tap' | 'voice' | 'scan') => {
    if (next === 'tap') navigate('/add', { replace: true });
    else if (next === 'voice') navigate('/add/voice', { replace: true });
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[#0A0A0A] text-white px-page pt-safe pb-safe flex flex-col justify-between gap-lg relative overflow-hidden">
      {/* Live Camera Video Background — always mounted so videoRef.current is ready before srcObject */}
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        className={`absolute inset-0 w-full h-full object-cover transition-opacity ${
          camState === 'ready' ? 'opacity-80' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Top Controls */}
      <header className="relative z-10 flex items-center justify-between gap-sm">
        <IconButton
          icon="close"
          variant="camera"
          aria-label="Close scanner"
          onClick={() => navigate('/')}
        />
        <PillSegmentedControl
          layoutId="scan-mode"
          variant="camera"
          ariaLabel="Input mode"
          value="scan"
          onChange={handleModeChange}
          options={[
            { value: 'tap', label: 'Tap' },
            { value: 'voice', label: 'Voice' },
            { value: 'scan', label: 'Scan' },
          ]}
        />
        {torchSupported ? (
          <IconButton
            icon={flashOn ? 'flash_on' : 'flash_off'}
            variant="camera"
            aria-label={flashOn ? 'Turn off flash' : 'Turn on flash'}
            onClick={toggleFlash}
          />
        ) : (
          <span className="w-11 h-11 shrink-0" aria-hidden="true" />
        )}
      </header>

      {/* Center Receipt Frame or Permission Fallback */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center gap-md">
        {camState === 'error' ? (
          <div className="rounded-[24px] bg-dark-surface-secondary border border-dark-outline p-2xl text-white flex flex-col items-center text-center gap-md w-full max-w-[330px]">
            <div className="w-14 h-14 rounded-full bg-warning-surface text-on-warning-surface inline-flex items-center justify-center">
              <Icon name="visibility_off" size={26} />
            </div>
            <div className="flex flex-col gap-xs">
              <h2 className="font-title text-title-md text-white">
                {camError?.title ?? 'Live camera unavailable'}
              </h2>
              <p className="font-body text-body-md text-dark-card-muted">
                {camError?.message ?? "Live camera isn't available here. Take a photo instead."}
              </p>
            </div>
            <Button
              fullWidth
              leadingIcon={<Icon name="photo_camera" size={18} />}
              onClick={() => fileInputRef.current?.click()}
            >
              Take a photo
            </Button>
            <Button
              fullWidth
              variant="ghost"
              className="!bg-white/10 !text-white hover:!bg-white/20"
              onClick={() => navigate('/add', { replace: true })}
            >
              Switch to tap
            </Button>
          </div>
        ) : (
          <>
            <p className="font-label text-label-md text-white/90 text-center bg-black/45 px-lg py-xs rounded-full backdrop-blur-sm">
              Place the receipt inside the frame
            </p>

            {/* Receipt Guide Frame */}
            <div
              className={`relative w-full max-w-[300px] ${
                longReceipt ? 'h-[430px]' : 'h-[360px]'
              } rounded-xl border-2 border-dashed border-white/40 transition-all duration-surface-enter flex items-end justify-center p-md`}
            >
              {/* Neon Lime Corner Brackets */}
              <span className="absolute -top-0.5 -left-0.5 w-8 h-8 border-t-4 border-l-4 border-primary rounded-tl-xl" />
              <span className="absolute -top-0.5 -right-0.5 w-8 h-8 border-t-4 border-r-4 border-primary rounded-tr-xl" />
              <span className="absolute -bottom-0.5 -left-0.5 w-8 h-8 border-b-4 border-l-4 border-primary rounded-bl-xl" />
              <span className="absolute -bottom-0.5 -right-0.5 w-8 h-8 border-b-4 border-r-4 border-primary rounded-br-xl" />

              {camState === 'loading' && (
                <Badge tone="dark">Starting camera...</Badge>
              )}
            </div>

            {/* Quality Helper Chips */}
            <div className="flex flex-wrap items-center justify-center gap-sm">
              <span className="inline-flex items-center gap-xs px-md py-1.5 rounded-full bg-black/50 backdrop-blur-sm text-label-sm text-white/90">
                <Icon name="zoom_in" size={14} />
                Move closer
              </span>
              <span className="inline-flex items-center gap-xs px-md py-1.5 rounded-full bg-black/50 backdrop-blur-sm text-label-sm text-white/90">
                <Icon name="wb_sunny" size={14} />
                Flat surface, good light
              </span>
            </div>
          </>
        )}
      </main>

      {/* Bottom Camera Controls */}
      <footer className="relative z-10 flex items-center justify-between gap-md pb-xs">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="min-h-[48px] px-md rounded-full bg-white/15 backdrop-blur-sm text-white inline-flex items-center gap-xs font-label text-label-md"
        >
          <Icon name="photo_library" size={20} />
          <span>Photos</span>
        </button>

        <button
          type="button"
          onClick={handleCapture}
          aria-label="Capture receipt"
          className="w-[72px] h-[72px] rounded-full border-4 border-white p-1 flex items-center justify-center active:scale-95 transition-transform"
        >
          <span className="w-full h-full rounded-full bg-primary" />
        </button>

        <button
          type="button"
          aria-pressed={longReceipt}
          onClick={() => setLongReceipt((v) => !v)}
          className={[
            'min-h-[48px] px-md rounded-full inline-flex items-center gap-xs font-label text-label-md transition-colors',
            longReceipt ? 'bg-primary text-on-primary' : 'bg-white/15 backdrop-blur-sm text-white',
          ].join(' ')}
        >
          <Icon name="height" size={18} />
          <span>Long</span>
        </button>
      </footer>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleBlob(file);
          e.target.value = '';
        }}
      />
    </div>
  );
}
