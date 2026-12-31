import { toIsoDate, todayIso } from './dates';
import { generateId } from './money';
import type { Category, ReceiptLineItem } from './types';

export type ReceiptUncertainField = 'merchant' | 'date' | 'total' | 'items';

export type ParsedDocumentType = 'receipt' | 'payment' | 'unknown';

export interface ParsedReceipt {
  rawText: string;
  merchant: string;
  date: string; // 'YYYY-MM-DD'
  items: ReceiptLineItem[];
  taxAmount: number; // Integer Rp
  serviceAmount: number; // Integer Rp
  discountAmount: number; // Integer Rp (positive value, subtracted)
  deliveryAmount: number; // Integer Rp
  totalAmount: number; // Integer Rp — always derived from components when available
  suggestedCategoryId: string;
  uncertainFields: ReceiptUncertainField[];
  unreadable: boolean;
  /** Distinguishes an itemized shopping receipt from a payment/transfer proof. */
  documentType?: ParsedDocumentType;
  paymentMethod?: string | null;
  reference?: string | null;
}

const NOISE_HEADER_RE =
  /^(?:jl\.?|jalan|telp|tel|phone|hp|npwp|struk|nota|receipt|kasir|cashier|tgl|date|no\.|ref|www\.|http|\d)/i;

const SKIP_ITEM_RE =
  /(?:sub\s*total|subtotal|grand\s*total|total\s*bayar|total\s*belanja|\btotal\b|tunai|cash|debit|kredit|credit|qris|gopay|ovo|dana|shopeepay|kembali|change|kembalian|ppn|pb1|pajak|tax|service|sc\b|diskon|discount|promo|potongan|hemat|ongkir|delivery|pembulatan|rounding|jumlah\s*item|qty|item)/i;

const KNOWN_MERCHANT_CATS: { match: RegExp; categoryId: string }[] = [
  { match: /(indomaret|alfamart|alfamidi|superindo|hypermart|transmart|hero|ranch|farmers|circle\s*k)/i, categoryId: 'cat_groceries' },
  { match: /(kopi|coffee|kenangan|janji\s*jiwa|starbucks|fore|tuku|flash|point\s*coffee|chatime|mixue)/i, categoryId: 'cat_coffee' },
  { match: /(sate|warung|warteg|bakso|mie|resto|restaurant|padang|kfc|mcd|hokben|solaria|marugame|pizza|burger|bento|cafe|kafe|bakery)/i, categoryId: 'cat_food' },
  { match: /(apotek|kimia\s*farma|k24|century|guardian|watsons|klinik|hospital|rs\s)/i, categoryId: 'cat_health' },
  { match: /(spbu|pertamina|shell|bp\b|vivo|parkir|gojek|grab|bluebird)/i, categoryId: 'cat_transport' },
  { match: /(uniqlo|zara|h&m|ikea|ace\s*hardware|miniso|mr\.?\s*diy|gramedia|tokopedia|shopee)/i, categoryId: 'cat_shopping' },
  { match: /(pln|pdam|telkom|indihome|biznet)/i, categoryId: 'cat_bills' },
];

function parseRpNumber(raw: string): number {
  const cleaned = raw.replace(/[^\d.,]/g, '').trim();
  if (!cleaned) return 0;

  // Handle Indonesian thousands dots: 87.500 or 1.250.000
  if (/^\d{1,3}(?:\.\d{3})+$/.test(cleaned)) {
    return Number.parseInt(cleaned.replace(/\./g, ''), 10);
  }
  // Handle comma thousands: 87,500
  if (/^\d{1,3}(?:,\d{3})+$/.test(cleaned)) {
    return Number.parseInt(cleaned.replace(/,/g, ''), 10);
  }
  // Handle trailing decimal cents: 87.500,00 or 87500.00
  if (/^\d{1,3}(?:\.\d{3})+,\d{2}$/.test(cleaned)) {
    return Number.parseInt(cleaned.split(',')[0].replace(/\./g, ''), 10);
  }
  if (/^\d+,\d{2}$/.test(cleaned)) {
    return Number.parseInt(cleaned.split(',')[0], 10);
  }
  if (/^\d+\.\d{2}$/.test(cleaned)) {
    return Number.parseInt(cleaned.split('.')[0], 10);
  }

  const digits = cleaned.replace(/[^\d]/g, '');
  const val = Number.parseInt(digits, 10);
  return Number.isSafeInteger(val) && val > 0 ? val : 0;
}

function extractTrailingAmount(line: string): number {
  const m = line.match(/(?:-?\s*(?:rp\.?\s*)?)(\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{2})?|\d{3,9}(?:[.,]\d{2})?)\s*$/i);
  if (!m) return 0;
  return parseRpNumber(m[1]);
}

function extractDateFromText(lines: string[], now: Date): { date: string; found: boolean } {
  const joined = lines.join('\n');

  // YYYY-MM-DD or YYYY/MM/DD
  let m = joined.match(/\b(20\d{2})[-/](\d{1,2})[-/](\d{1,2})\b/);
  if (m) {
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (!Number.isNaN(d.getTime())) return { date: toIsoDate(d), found: true };
  }

  // DD/MM/YYYY or DD-MM-YY or DD.MM.YYYY
  m = joined.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](20\d{2}|\d{2})\b/);
  if (m) {
    let year = Number(m[3]);
    if (year < 100) year += 2000;
    const month = Number(m[2]);
    const day = Number(m[1]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return { date: toIsoDate(new Date(year, month - 1, day)), found: true };
    }
  }

  return { date: todayIso(now), found: false };
}

function extractMerchant(lines: string[]): { merchant: string; found: boolean } {
  for (const raw of lines.slice(0, 6)) {
    const line = raw.replace(/\s+/g, ' ').trim();
    if (line.length < 3 || line.length > 40) continue;
    if (NOISE_HEADER_RE.test(line)) continue;
    if (!/[a-zA-Z]{2,}/.test(line)) continue;
    // Reject heavily punctuated OCR noise lines
    const alphaNumCount = (line.match(/[a-zA-Z0-9]/g) ?? []).length;
    if (alphaNumCount / line.replace(/\s/g, '').length < 0.75) continue;
    // Skip lines that look purely like item prices
    if (extractTrailingAmount(line) >= 1000 && line.split(' ').length >= 3) continue;
    const titled = line
      .toLowerCase()
      .replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
    return { merchant: titled, found: true };
  }
  return { merchant: '', found: false };
}

function inferCategory(merchant: string, items: ReceiptLineItem[], categories: Category[]): string {
  const combined = `${merchant} ${items.map((i) => i.name).join(' ')}`;
  for (const rule of KNOWN_MERCHANT_CATS) {
    if (rule.match.test(combined) && categories.some((c) => c.id === rule.categoryId)) {
      return rule.categoryId;
    }
  }
  return categories.find((c) => c.id === 'cat_food')?.id ?? 'cat_other';
}

export function parseReceiptText(
  rawText: string,
  categories: Category[],
  now: Date = new Date()
): ParsedReceipt {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const { merchant, found: merchantFound } = extractMerchant(lines);
  const { date, found: dateFound } = extractDate(lines, now);

  let taxAmount = 0;
  let serviceAmount = 0;
  let discountAmount = 0;
  let deliveryAmount = 0;
  let grandTotal = 0;
  let explicitTotalFound = false;
  const items: ReceiptLineItem[] = [];

  for (const line of lines) {
    const amt = extractTrailingAmount(line);
    if (amt <= 0) continue;

    // Tax (PB1 / PPN / Tax)
    if (/\b(?:pb\s*1|ppn|pajak|tax)\b/i.test(line)) {
      taxAmount += amt;
      continue;
    }
    // Service charge
    if (/\b(?:service|svc|sc)\b/i.test(line)) {
      serviceAmount += amt;
      continue;
    }
    // Discount / Promo
    if (/\b(?:diskon|discount|promo|potongan|voucher|hemat)\b/i.test(line)) {
      discountAmount += amt;
      continue;
    }
    // Delivery / Ongkir
    if (/\b(?:ongkir|delivery|biaya\s*kirim)\b/i.test(line)) {
      deliveryAmount += amt;
      continue;
    }
    // Grand Total / Total Bayar (prefer explicit grand total)
    if (/(?:grand\s*total|total\s*bayar|total\s*belanja|total\s*tagihan|amount\s*due|\btotal\b)/i.test(line) && !/sub\s*total|subtotal/i.test(line)) {
      if (amt >= grandTotal) {
        grandTotal = amt;
        explicitTotalFound = true;
      }
      continue;
    }
    // Skip non-item summary lines
    if (SKIP_ITEM_RE.test(line)) continue;

    // Parse item quantity & name
    let qty = 1;
    let namePart = line
      .replace(/(?:-?\s*(?:rp\.?\s*)?)(\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{2})?|\d{3,9}(?:[.,]\d{2})?)\s*$/i, '')
      .trim();

    // Pattern: "2x Aqua 1.5L" or "2 x Aqua"
    const prefixQty = namePart.match(/^(\d{1,2})\s*[xX*]\s+(.+)/);
    // Pattern: "Indomie Goreng x3" or "Indomie Goreng 3 x 3.500"
    const midQty = namePart.match(/^(.+?)\s+[xX*]?\s*(\d{1,2})\s*(?:pcs|x|@)?\s*(?:\d{1,3}(?:[.,]\d{3})+)?$/i);
    const suffixQty = namePart.match(/^(.+?)\s+[xX*](\d{1,2})$/);

    if (prefixQty) {
      qty = Math.max(1, Number.parseInt(prefixQty[1], 10));
      namePart = prefixQty[2].trim();
    } else if (suffixQty) {
      qty = Math.max(1, Number.parseInt(suffixQty[2], 10));
      namePart = suffixQty[1].trim();
    } else if (midQty && midQty[1].length >= 2 && /[xX*@]/.test(namePart)) {
      qty = Math.max(1, Number.parseInt(midQty[2], 10));
      namePart = midQty[1].trim();
    }

    namePart = namePart.replace(/\s+\d{1,3}(?:[.,]\d{3})+$/, '').replace(/[@*xX\s]+$/, '').trim();
    if (namePart.length < 2 || !/[a-zA-Z]/.test(namePart)) continue;
    if (amt < 100 || amt > 50_000_000) continue;

    items.push({
      id: generateId('item'),
      name: namePart,
      qty,
      unitPrice: Math.round(amt / qty),
      lineTotal: amt,
    });
  }

  const itemsSum = items.reduce((acc, i) => acc + i.lineTotal, 0);
  const netFees = taxAmount + serviceAmount + deliveryAmount - discountAmount;
  const computedTotal = Math.max(0, itemsSum + netFees);

  let totalAmount = explicitTotalFound ? grandTotal : computedTotal;
  const uncertainFields: ReceiptUncertainField[] = [];

  if (!merchantFound) uncertainFields.push('merchant');
  if (!dateFound) uncertainFields.push('date');
  if (!explicitTotalFound) {
    uncertainFields.push('total');
  } else if (items.length > 0 && Math.abs(grandTotal - computedTotal) > 500) {
    uncertainFields.push('total');
  }
  if (items.length === 0) uncertainFields.push('items');

  const unreadable = totalAmount <= 0 && items.length === 0;
  if (totalAmount <= 0 && itemsSum > 0) totalAmount = itemsSum;

  const suggestedCategoryId = inferCategory(merchant, items, categories);
  const itemsWithCats = items.map((it) => ({
    ...it,
    categoryId: inferCategory(it.name, [it], categories) || suggestedCategoryId,
  }));

  return {
    rawText,
    merchant: merchant || 'Unknown store',
    date,
    items: itemsWithCats,
    taxAmount,
    serviceAmount,
    discountAmount,
    deliveryAmount,
    totalAmount,
    suggestedCategoryId,
    uncertainFields,
    unreadable,
  };
}

function extractDate(lines: string[], now: Date): { date: string; found: boolean } {
  return extractDateFromText(lines, now);
}
