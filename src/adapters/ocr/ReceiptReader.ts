import type { ParsedReceipt } from '../../domain/receiptParser';
import type { Category } from '../../domain/types';

/**
 * Adapter interface for receipt OCR / reading.
 * Swap TesseractReceiptReader for a cloud Vision AI implementation in `src/adapters/ocr/index.ts`.
 */
export interface ReceiptReader {
  readonly name: string;
  read(
    image: Blob,
    categories: Category[],
    onProgress?: (progressPct: number) => void
  ): Promise<ParsedReceipt>;
}
