import { getScannerV2Enabled, getSmartReaderConsent } from '../../config/featureFlags';
import { DeepSeekReceiptReader } from './DeepSeekReceiptReader';
import type { ReceiptReader } from './ReceiptReader';
import { ScannerV2ReceiptReader } from './ScannerV2ReceiptReader';
import { TesseractReceiptReader } from './TesseractReceiptReader';

let customReader: ReceiptReader | null = null;
const deepSeekReader = new DeepSeekReceiptReader();
const v1Reader = new TesseractReceiptReader();
const v2Reader = new ScannerV2ReceiptReader();

export function getReceiptReader(): ReceiptReader {
  if (customReader) return customReader;
  if (getSmartReaderConsent() !== 'offline_only') {
    return deepSeekReader;
  }
  return getScannerV2Enabled() ? v2Reader : v1Reader;
}

export function setReceiptReader(reader: ReceiptReader): void {
  customReader = reader;
}

export type { ReceiptReader } from './ReceiptReader';
