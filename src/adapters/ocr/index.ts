import type { ReceiptReader } from './ReceiptReader';
import { TesseractReceiptReader } from './TesseractReceiptReader';

let activeReader: ReceiptReader = new TesseractReceiptReader();

export function getReceiptReader(): ReceiptReader {
  return activeReader;
}

export function setReceiptReader(reader: ReceiptReader): void {
  activeReader = reader;
}

export type { ReceiptReader } from './ReceiptReader';
