import { DeepSeekReceiptReader } from './DeepSeekReceiptReader';
import type { ReceiptReader } from './ReceiptReader';

let customReader: ReceiptReader | null = null;
const deepSeekReader = new DeepSeekReceiptReader();

export function getReceiptReader(): ReceiptReader {
  if (customReader) return customReader;
  return deepSeekReader;
}

export function setReceiptReader(reader: ReceiptReader): void {
  customReader = reader;
}

export type { ReceiptReader } from './ReceiptReader';
