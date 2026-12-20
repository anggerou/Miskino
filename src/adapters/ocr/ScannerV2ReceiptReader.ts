import { parseReceiptTextV2 } from '../../domain/receiptParserV2';
import type { ParsedReceipt } from '../../domain/receiptParser';
import type { Category } from '../../domain/types';
import { preprocessReceiptImage } from './imagePreprocess';
import type { ReceiptReader } from './ReceiptReader';

export class ScannerV2ReceiptReader implements ReceiptReader {
  readonly name = 'scanner-v2-ind-eng';

  async read(
    image: Blob,
    categories: Category[],
    onProgress?: (progressPct: number) => void
  ): Promise<ParsedReceipt> {
    const { createWorker } = await import('tesseract.js');
    onProgress?.(10);

    const enhanced = await preprocessReceiptImage(image, 'enhanced', 1600);
    onProgress?.(20);

    const worker = await createWorker(['ind', 'eng'], 1, {
      logger: (m) => {
        if (m.status === 'recognizing text' && typeof m.progress === 'number') {
          onProgress?.(Math.min(90, 20 + Math.round(m.progress * 65)));
        }
      },
    });

    try {
      await worker.setParameters({ tessedit_pageseg_mode: '6' as never });
      const pass1 = await worker.recognize(enhanced);
      const parsed1 = parseReceiptTextV2(pass1.data.text ?? '', categories);

      // Second pass with adaptive binarization only if pass 1 is weak or total is uncertain
      if (parsed1.unreadable || parsed1.uncertainFields.includes('total')) {
        onProgress?.(85);
        const binarized = await preprocessReceiptImage(image, 'binarized', 1600);
        const pass2 = await worker.recognize(binarized);
        const parsed2 = parseReceiptTextV2(pass2.data.text ?? '', categories);

        const score1 = (parsed1.unreadable ? 0 : 1) + (parsed1.uncertainFields.includes('total') ? 0 : 2);
        const score2 = (parsed2.unreadable ? 0 : 1) + (parsed2.uncertainFields.includes('total') ? 0 : 2);
        onProgress?.(100);
        return score2 > score1 ? parsed2 : parsed1;
      }

      onProgress?.(100);
      return parsed1;
    } finally {
      await worker.terminate();
    }
  }
}
