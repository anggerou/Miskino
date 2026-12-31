import { compressReceiptImage, type CompressedImageResult } from './imageCompress';
import type { ReceiptReader } from './ReceiptReader';
import type {
  ParsedDocumentType,
  ParsedReceipt,
  ReceiptUncertainField,
} from '../../domain/receiptParser';
import { applyLearnedMerchant } from '../../data/learnedCorrections';
import { todayIso } from '../../domain/dates';
import { generateId } from '../../domain/money';
import type { Category, ReceiptLineItem } from '../../domain/types';

/** Shape returned by `/api/scan-receipt` (DeepSeek Vision extraction). */
export interface DeepSeekReceiptPayload {
  documentType?: ParsedDocumentType;
  merchant: string | null;
  date: string | null;
  items: Array<{ name: string; quantity: number; unitPrice: number; subtotal: number }>;
  discount: number | null;
  tax: number | null;
  serviceCharge: number | null;
  deliveryFee: number | null;
  total: number | null;
  paymentMethod?: string | null;
  reference?: string | null;
  suggestedCategory: string | null;
  confidence: { merchant: number; date: number; total: number; items: number };
}

/**
 * Grand total is always DERIVED from the receipt components:
 *   total = Σ items − discount + tax + serviceCharge + deliveryFee
 * The AI-reported `total` is only used as a cross-check (and as a fallback when
 * no line items could be extracted at all, e.g. a payment proof), never trusted blindly.
 */
export function computeReceiptTotal(params: {
  itemsSum: number;
  discount: number;
  tax: number;
  serviceCharge: number;
  deliveryFee: number;
}): number {
  const { itemsSum, discount, tax, serviceCharge, deliveryFee } = params;
  return Math.max(0, itemsSum - discount + tax + serviceCharge + deliveryFee);
}

export function mapDeepSeekToParsedReceipt(
  data: DeepSeekReceiptPayload,
  categories: Category[],
  now: Date = new Date()
): ParsedReceipt {
  const items: ReceiptLineItem[] = (data.items ?? []).map((it) => {
    const qty = Math.max(1, Math.round(it.quantity || 1));
    const lineTotal = Math.max(0, Math.round(it.subtotal || 0));
    const unitPrice = Math.max(0, Math.round(it.unitPrice || lineTotal / qty));
    return {
      id: generateId('item'),
      name: it.name.trim(),
      qty,
      unitPrice,
      lineTotal,
      categoryId: data.suggestedCategory ?? 'cat_food',
    };
  });

  const taxAmount = Math.max(0, Math.round(data.tax ?? 0));
  const serviceAmount = Math.max(0, Math.round(data.serviceCharge ?? 0));
  const discountAmount = Math.max(0, Math.round(data.discount ?? 0));
  const deliveryAmount = Math.max(0, Math.round(data.deliveryFee ?? 0));
  const aiTotal =
    data.total !== null && data.total !== undefined ? Math.max(0, Math.round(data.total)) : null;

  const itemsSum = items.reduce((acc, i) => acc + i.lineTotal, 0);
  const computedTotal = computeReceiptTotal({
    itemsSum,
    discount: discountAmount,
    tax: taxAmount,
    serviceCharge: serviceAmount,
    deliveryFee: deliveryAmount,
  });

  const documentType: ParsedDocumentType =
    data.documentType ?? (items.length > 0 ? 'receipt' : aiTotal && aiTotal > 0 ? 'payment' : 'unknown');

  // Receipts: total is calculated from the components whenever line items exist.
  // Payment proofs: there are no components, so the stated amount IS the total.
  const totalAmount =
    documentType === 'payment'
      ? aiTotal ?? 0
      : items.length > 0
        ? computedTotal
        : aiTotal ?? 0;

  const reconciled =
    documentType === 'payment'
      ? totalAmount > 0
      : items.length === 0
        ? aiTotal !== null && aiTotal > 0
        : aiTotal === null || Math.abs(computedTotal - aiTotal) <= 100;

  const uncertainFields: ReceiptUncertainField[] = [];
  const rawMerchant = data.merchant?.trim() ?? '';
  const merchant = rawMerchant ? applyLearnedMerchant(rawMerchant) : 'Unknown merchant';
  if (!rawMerchant || (data.confidence?.merchant ?? 1) < 0.7) uncertainFields.push('merchant');

  let date = todayIso(now);
  let dateValid = false;
  if (data.date && /^\d{4}-\d{2}-\d{2}$/.test(data.date)) {
    const d = new Date(`${data.date}T12:00:00Z`);
    const maxTime = now.getTime() + 86400000;
    const minTime = now.getTime() - 5 * 365 * 86400000;
    if (!Number.isNaN(d.getTime()) && d.getTime() <= maxTime && d.getTime() >= minTime) {
      date = data.date;
      dateValid = true;
    }
  }
  if (!dateValid || (data.confidence?.date ?? 0) < 0.7) uncertainFields.push('date');
  if (totalAmount <= 0 || !reconciled || (data.confidence?.total ?? 1) < 0.75) {
    uncertainFields.push('total');
  }
  // Payment proofs have no line items, so the "items" uncertainty is not meaningful there.
  if (documentType !== 'payment' && (items.length === 0 || (data.confidence?.items ?? 1) < 0.7)) {
    uncertainFields.push('items');
  }

  const suggestedCategoryId =
    (data.suggestedCategory && categories.some((c) => c.id === data.suggestedCategory)
      ? data.suggestedCategory
      : categories.find((c) => c.id === 'cat_food')?.id) ?? 'cat_other';

  return {
    rawText: JSON.stringify(data),
    merchant,
    date,
    items,
    taxAmount,
    serviceAmount,
    discountAmount,
    deliveryAmount,
    totalAmount,
    suggestedCategoryId,
    uncertainFields,
    unreadable: totalAmount <= 0 && items.length === 0,
    documentType,
    paymentMethod: data.paymentMethod ?? null,
    reference: data.reference ?? null,
  };
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const str = String(reader.result);
      const idx = str.indexOf(',');
      resolve(idx >= 0 ? str.slice(idx + 1) : str);
    };
    reader.onerror = () => reject(new Error('Failed to encode image'));
    reader.readAsDataURL(blob);
  });
}

/** Keep the base64 payload comfortably below serverless request-body limits. */
const MAX_BASE64_CHARS = 1_200_000;

async function compressForUpload(image: Blob): Promise<CompressedImageResult> {
  let compressed = await compressReceiptImage(image, 1280, 0.78);
  let base64 = await blobToBase64(compressed.blob);

  const presets: Array<[number, number]> = [
    [1024, 0.72],
    [900, 0.64],
    [720, 0.55],
  ];
  for (const [maxEdge, quality] of presets) {
    if (base64.length <= MAX_BASE64_CHARS) break;
    compressed = await compressReceiptImage(image, maxEdge, quality);
    base64 = await blobToBase64(compressed.blob);
  }
  return compressed;
}

export class DeepSeekReceiptReader implements ReceiptReader {
  readonly name = 'deepseek-vision';

  async read(
    image: Blob,
    categories: Category[],
    onProgress?: (progressPct: number) => void
  ): Promise<ParsedReceipt> {
    onProgress?.(15);
    const compressed = await compressForUpload(image);
    const base64 = await blobToBase64(compressed.blob);

    onProgress?.(45);
    const res = await fetch('/api/scan-receipt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mimeType: compressed.mimeType === 'image/png' ? 'image/png' : 'image/jpeg',
        imageBase64: base64,
      }),
    });

    if (!res.ok) {
      let detail = '';
      try {
        const body = (await res.json()) as { error?: string };
        if (body?.error) detail = ` — ${body.error}`;
      } catch {
        // non-JSON error body
      }
      throw new Error(`DeepSeek scan failed: HTTP ${res.status}${detail}`);
    }

    const json = (await res.json()) as { ok?: boolean; receipt?: DeepSeekReceiptPayload };
    if (!json.ok || !json.receipt) {
      throw new Error('DeepSeek scan returned no receipt data');
    }

    onProgress?.(100);
    return mapDeepSeekToParsedReceipt(json.receipt, categories);
  }
}
