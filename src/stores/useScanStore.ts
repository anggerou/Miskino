import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CompressedImageResult } from '../adapters/ocr/imageCompress';
import type { ParsedReceipt } from '../domain/receiptParser';

interface ScanState {
  compressed: CompressedImageResult | null;
  previewUrl: string | null;
  parsed: ParsedReceipt | null;
  sessionCount: number;
  setCaptured: (compressed: CompressedImageResult, previewUrl: string) => void;
  setParsed: (parsed: ParsedReceipt | null) => void;
  incrementSession: () => void;
  clearCapture: () => void;
}

export const useScanStore = create<ScanState>()(
  persist(
    (set, get) => ({
  compressed: null,
  previewUrl: null,
  parsed: null,
  sessionCount: 0,

  setCaptured(compressed, previewUrl) {
    const oldUrl = get().previewUrl;
    if (oldUrl && oldUrl !== previewUrl) {
      URL.revokeObjectURL(oldUrl);
    }
    set({ compressed, previewUrl, parsed: null });
  },

  setParsed(parsed) {
    set({ parsed });
  },

  incrementSession() {
    set((s) => ({ sessionCount: s.sessionCount + 1 }));
  },

  clearCapture() {
    const oldUrl = get().previewUrl;
    if (oldUrl) URL.revokeObjectURL(oldUrl);
    set({ compressed: null, previewUrl: null, parsed: null });
  },
    }),
    {
      name: 'miskino.scan.draft',
      partialize: (state) => ({ parsed: state.parsed, sessionCount: state.sessionCount }),
    }
  )
);
