import { parseReceiptText, type ParsedReceipt } from '../../domain/receiptParser';
import type { Category } from '../../domain/types';
import type { ReceiptReader } from './ReceiptReader';

export class TesseractReceiptReader implements ReceiptReader {
  readonly name = 'tesseract-ind-eng';

  async read(
    image: Blob,
    categories: Category[],
    onProgress?: (progressPct: number) => void
  ): Promise<ParsedReceipt> {
    const { createWorker } = await import('tesseract.js');
    onProgress?.(10);

    const worker = await createWorker(['ind', 'eng'], 1, {
      logger: (m) => {
        if (m.status === 'recognizing text' && typeof m.progress === 'number') {
          onProgress?.(Math.min(98, 20 + Math.round(m.progress * 78)));
        }
      },
    });

    try {
      const {
        data: { text },
      } = await worker.recognize(image);
      onProgress?.(100);
      return parseReceiptText(text ?? '', categories);
    } finally {
      await worker.terminate();
    }
  }
}
