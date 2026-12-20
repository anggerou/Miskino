export type CameraErrorCode =
  | 'insecure_context'
  | 'unsupported'
  | 'denied'
  | 'not_found'
  | 'not_readable'
  | 'overconstrained'
  | 'aborted'
  | 'unknown';

export interface CameraErrorInfo {
  code: CameraErrorCode;
  title: string;
  message: string;
}

export function checkCameraSupport(): { ok: true } | { ok: false; error: CameraErrorInfo } {
  if (typeof window !== 'undefined' && window.isSecureContext === false) {
    return {
      ok: false,
      error: {
        code: 'insecure_context',
        title: 'Secure connection required',
        message: 'Live camera requires HTTPS. Open this page over HTTPS, or take a photo instead.',
      },
    };
  }
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return {
      ok: false,
      error: {
        code: 'unsupported',
        title: 'Live camera unavailable',
        message: "Live camera isn't available here. Take a photo instead.",
      },
    };
  }
  return { ok: true };
}

export function mapCameraError(err: unknown): CameraErrorInfo {
  const name = err instanceof Error ? err.name : '';
  switch (name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
      return {
        code: 'denied',
        title: 'Camera access denied',
        message:
          'Allow camera access in Settings → Safari → Camera (or Settings → Savvr), or take a photo instead.',
      };
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return {
        code: 'not_found',
        title: 'No camera found',
        message: "We couldn't find a camera on this device. Take a photo or pick from your gallery instead.",
      };
    case 'NotReadableError':
    case 'TrackStartError':
      return {
        code: 'not_readable',
        title: 'Camera is in use',
        message: 'Another tab or app is using the camera. Close it and try again, or take a photo instead.',
      };
    case 'OverconstrainedError':
    case 'ConstraintNotSatisfiedError':
      return {
        code: 'overconstrained',
        title: 'Camera settings unsupported',
        message: "Live camera isn't available here. Take a photo instead.",
      };
    case 'SecurityError':
    case 'TypeError':
      return {
        code: 'insecure_context',
        title: 'Secure connection required',
        message: 'Live camera requires HTTPS. Open this page over HTTPS, or take a photo instead.',
      };
    case 'AbortError':
      return {
        code: 'aborted',
        title: 'Camera interrupted',
        message: 'Camera startup was interrupted. Try again or take a photo instead.',
      };
    default:
      return {
        code: 'unknown',
        title: 'Live camera unavailable',
        message: "Live camera isn't available here. Take a photo instead.",
      };
  }
}

export const CAMERA_CONSTRAINT_CHAIN: MediaStreamConstraints[] = [
  {
    video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
    audio: false,
  },
  {
    video: { facingMode: { ideal: 'environment' } },
    audio: false,
  },
  {
    video: true,
    audio: false,
  },
];

export async function requestCameraStream(
  getUserMediaFn?: (c: MediaStreamConstraints) => Promise<MediaStream>
): Promise<MediaStream> {
  const gum =
    getUserMediaFn ??
    ((c: MediaStreamConstraints) => navigator.mediaDevices.getUserMedia(c));

  let lastErr: unknown;
  for (let i = 0; i < CAMERA_CONSTRAINT_CHAIN.length; i++) {
    try {
      return await gum(CAMERA_CONSTRAINT_CHAIN[i]);
    } catch (err) {
      lastErr = err;
      const name = err instanceof Error ? err.name : '';
      // Only retry with relaxed constraints on OverconstrainedError / TypeError
      if (name !== 'OverconstrainedError' && name !== 'ConstraintNotSatisfiedError') {
        throw err;
      }
    }
  }
  throw lastErr;
}

export function stopMediaStream(stream: MediaStream | null): void {
  if (!stream) return;
  stream.getTracks().forEach((t) => {
    try {
      t.stop();
    } catch {
      // ignore
    }
  });
}

export async function captureVideoFrame(
  video: HTMLVideoElement,
  maxLongSide = 1600,
  quality = 0.85
): Promise<Blob | null> {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) return null;

  const scale = Math.min(1, maxLongSide / Math.max(vw, vh));
  const w = Math.max(1, Math.round(vw * scale));
  const h = Math.max(1, Math.round(vh * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.width = 0;
    canvas.height = 0;
    return null;
  }

  ctx.drawImage(video, 0, 0, w, h);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', quality)
  );
  canvas.width = 0;
  canvas.height = 0;
  return blob;
}
