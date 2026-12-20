import { describe, expect, it, vi } from 'vitest';
import {
  CAMERA_CONSTRAINT_CHAIN,
  checkCameraSupport,
  mapCameraError,
  requestCameraStream,
} from '../../src/lib/camera';

describe('camera helper (iOS 16 compatibility)', () => {
  it('maps each DOMException error.name to the right user message', () => {
    const err = (name: string) => Object.assign(new Error(name), { name });

    expect(mapCameraError(err('NotAllowedError')).code).toBe('denied');
    expect(mapCameraError(err('NotAllowedError')).message).toContain('Settings');
    expect(mapCameraError(err('NotFoundError')).code).toBe('not_found');
    expect(mapCameraError(err('NotReadableError')).code).toBe('not_readable');
    expect(mapCameraError(err('OverconstrainedError')).code).toBe('overconstrained');
    expect(mapCameraError(err('SecurityError')).code).toBe('insecure_context');
    expect(mapCameraError(err('TypeError')).code).toBe('insecure_context');
    expect(mapCameraError(err('AbortError')).code).toBe('aborted');
  });

  it('retries with relaxed constraints on OverconstrainedError until { video: true } succeeds', async () => {
    const fakeStream = { getTracks: () => [] } as unknown as MediaStream;
    const overconstrained = Object.assign(new Error('Overconstrained'), { name: 'OverconstrainedError' });

    const gum = vi
      .fn()
      .mockRejectedValueOnce(overconstrained)
      .mockRejectedValueOnce(overconstrained)
      .mockResolvedValueOnce(fakeStream);

    const result = await requestCameraStream(gum);
    expect(result).toBe(fakeStream);
    expect(gum).toHaveBeenCalledTimes(3);
    expect(gum).toHaveBeenNthCalledWith(1, CAMERA_CONSTRAINT_CHAIN[0]);
    expect(gum).toHaveBeenNthCalledWith(2, CAMERA_CONSTRAINT_CHAIN[1]);
    expect(gum).toHaveBeenNthCalledWith(3, CAMERA_CONSTRAINT_CHAIN[2]);
  });

  it('does not retry on NotAllowedError', async () => {
    const denied = Object.assign(new Error('Denied'), { name: 'NotAllowedError' });
    const gum = vi.fn().mockRejectedValue(denied);

    await expect(requestCameraStream(gum)).rejects.toThrow('Denied');
    expect(gum).toHaveBeenCalledTimes(1);
  });

  it('checkCameraSupport distinguishes insecure context and does not require ImageCapture', () => {
    const origWindow = globalThis.window;
    const origNav = globalThis.navigator;

    Object.defineProperty(globalThis, 'window', {
      value: { isSecureContext: false },
      configurable: true,
    });
    const insecure = checkCameraSupport();
    expect(insecure.ok).toBe(false);
    if (!insecure.ok) expect(insecure.error.code).toBe('insecure_context');

    Object.defineProperty(globalThis, 'window', {
      value: { isSecureContext: true },
      configurable: true,
    });
    Object.defineProperty(globalThis, 'navigator', {
      value: { mediaDevices: { getUserMedia: vi.fn() } },
      configurable: true,
    });
    expect(checkCameraSupport().ok).toBe(true);

    Object.defineProperty(globalThis, 'window', { value: origWindow, configurable: true });
    Object.defineProperty(globalThis, 'navigator', { value: origNav, configurable: true });
  });
});
