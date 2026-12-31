import { compressReceiptImage } from './imageCompress';
import type { ReceiptReader } from './ReceiptReader';
import { ScannerV2ReceiptReader } from './ScannerV2ReceiptReader';
import type { ParsedReceipt, ReceiptUncertainField } from '../../domain/receiptParser';
import { applyLearnedMerchant } from '../../data/learnedCorrections';
import { todayIso } from '../../domain/dates';
import { generateId } from '../../domain/money';
import type { Category, ReceiptLineItem } from '../../domain/types';

interface ProxyReceiptPayload {
  merchant: string | null;
  date: string | null;
  items: Array<{ name: string; quantity: number; unitPrice: number; subtotal: number }>;
  discount: number | null;
  tax: number | null;
  serviceCharge: number | null;
  deliveryFee: number | null;
  total: number | null;
  suggestedCategory: string | null;
  confidence: { merchant: number; date: number; total: number; items: number };
}

/**
 * Total is always DERIVED from the receipt components:
 *   total = Σ items − discount + tax + serviceCharge + deliveryFee
 * The AI-reported `total` is only used as a cross-check (and as a fallback when
 * no line items could be extracted at all). This avoids trusting a single
 * hard-coded number.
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
  data: ProxyReceiptPayload,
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
  const aiTotal = data.total !== null && data.total !== undefined ? Math.max(0, Math.round(data.total)) : null;

  const itemsSum = items.reduce((acc, i) => acc + i.lineTotal, 0);
  const computedTotal = computeReceiptTotal({
    itemsSum,
    discount: discountAmount,
    tax: taxAmount,
    serviceCharge: serviceAmount,
    deliveryFee: deliveryAmount,
  });

  // Prefer the calculated total whenever we have components (line items).
  // Only fall back to the AI/printed total when nothing could be itemized.
  const totalAmount = items.length > 0 ? computedTotal : aiTotal ?? 0;

  // Cross-check calculated total against the printed total (if the AI read one).
  const reconciled =
    items.length === 0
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
  if (items.length === 0 || (data.confidence?.items ?? 1) < 0.7) {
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
  };
}

export class DeepSeekReceiptReader implements ReceiptReader {
  readonly name = 'deepseek-vision-proxy';
  private fallback = new ScannerV2ReceiptReader();

  async read(
    image: Blob,
    categories: Category[],
    onProgress?: (progressPct: number) => void
  ): Promise<ParsedReceipt> {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return this.fallback.read(image, categories, onProgress);
    }

    try {
      onProgress?.(15);
      const compressed = await compressReceiptImage(image, 1600, 0.85);
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const str = String(reader.result);
          const idx = str.indexOf(',');
          resolve(idx >= 0 ? str.slice(idx + 1) : str);
        };
        reader.onerror = () => reject(new Error('Failed to encode image'));
        reader.readAsDataURL(compressed.blob);
      });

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
        console.warn(
          `[scan] DeepSeek scan failed (HTTP ${res.status}); falling back to on-device OCR.` +
            (res.status === 503 ? ' Is DEEPSEEK_API_KEY set?' : '')
        );
        return this.fallback.read(image, categories, onProgress);
      }

      const json = (await res.json()) as { ok?: boolean; receipt?: ProxyReceiptPayload };
      if (!json.ok || !json.receipt) {
        console.warn('[scan] DeepSeek returned no receipt data; falling back to on-device OCR.');
        return this.fallback.read(image, categories, onProgress);
      }

      onProgress?.(100);
      return mapDeepSeekToParsedReceipt(json.receipt, categories);
    } catch {
      return this.fallback.read(image, categories, onProgress);
    }
  }
}
