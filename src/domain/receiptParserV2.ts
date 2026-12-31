import { toIsoDate, todayIso } from './dates';
import { generateId } from './money';
import type { ParsedReceipt, ReceiptUncertainField } from './receiptParser';
import type { Category, ReceiptLineItem } from './types';

const INDONESIAN_MERCHANTS: { name: string; categoryId: string }[] = [
  { name: 'Indomaret', categoryId: 'cat_groceries' },
  { name: 'Alfamart', categoryId: 'cat_groceries' },
  { name: 'Alfamidi', categoryId: 'cat_groceries' },
  { name: 'Superindo', categoryId: 'cat_groceries' },
  { name: 'Hypermart', categoryId: 'cat_groceries' },
  { name: 'Transmart', categoryId: 'cat_groceries' },
  { name: 'Circle K', categoryId: 'cat_groceries' },
  { name: 'Starbucks', categoryId: 'cat_coffee' },
  { name: 'Kopi Kenangan', categoryId: 'cat_coffee' },
  { name: 'Fore Coffee', categoryId: 'cat_coffee' },
  { name: 'Janji Jiwa', categoryId: 'cat_coffee' },
  { name: 'Kopi Tuku', categoryId: 'cat_coffee' },
  { name: 'Gojek', categoryId: 'cat_transport' },
  { name: 'Grab', categoryId: 'cat_transport' },
  { name: 'ShopeeFood', categoryId: 'cat_food' },
  { name: 'HokBen', categoryId: 'cat_food' },
  { name: 'Solaria', categoryId: 'cat_food' },
  { name: 'Sate Senayan', categoryId: 'cat_food' },
  { name: 'KFC', categoryId: 'cat_food' },
  { name: "McDonald's", categoryId: 'cat_food' },
  { name: 'Uniqlo', categoryId: 'cat_shopping' },
  { name: 'Guardian', categoryId: 'cat_health' },
  { name: 'Kimia Farma', categoryId: 'cat_health' },
];

const NOISE_HEADER_RE =
  /^(?:jl\.?|jalan|telp|tel|phone|hp|npwp|struk|nota|receipt|kasir|cashier|tgl|date|no\.|ref|www\.|http|\d)/i;

const PAYMENT_OR_SUBTOTAL_RE =
  /\b(?:tunai|cash|kembali|kembalian|change|sub\s*total|subtotal|debit|kredit|credit|qris|gopay|ovo|dana|shopeepay)\b/i;

const TOTAL_PRIORITY_RE =
  /\b(?:grand\s*total|total\s*bayar|total\s*belanja|tagihan|jumlah\s*bayar|\btotal\b|\bjumlah\b)\b/i;

const MONTH_MAP: Record<string, number> = {
  jan: 1, januari: 1, january: 1,
  feb: 2, februari: 2, february: 2,
  mar: 3, maret: 3, march: 3,
  apr: 4, april: 4,
  mei: 5, may: 5,
  jun: 6, juni: 6, june: 6,
  jul: 7, juli: 7, july: 7,
  agu: 8, ags: 8, agustus: 8, aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  okt: 10, oktober: 10, oct: 10, october: 10,
  nov: 11, november: 11,
  des: 12, desember: 12, dec: 12, december: 12,
};

export function fixOcrDigits(raw: string): string {
  return raw
    .replace(/[Oo]/g, '0')
    .replace(/[lI|]/g, '1')
    .replace(/[Ss]/g, '5')
    .replace(/B/g, '8')
    .replace(/Z/g, '2');
}

export function parseIndonesianRp(raw: string): number {
  const fixed = fixOcrDigits(raw).replace(/^(?:rp|idr)\.?\s*/i, '').trim();
  const cleaned = fixed.replace(/[^\d.,]/g, '');
  if (!cleaned) return 0;

  if (/^\d{1,3}(?:\.\d{3})+$/.test(cleaned)) {
    return Number.parseInt(cleaned.replace(/\./g, ''), 10);
  }
  if (/^\d{1,3}(?:,\d{3})+$/.test(cleaned)) {
    return Number.parseInt(cleaned.replace(/,/g, ''), 10);
  }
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

export function parseIndonesianDate(lines: string[], now: Date = new Date()): { date: string; found: boolean } {
  const joined = lines.join('\n');
  const maxTime = now.getTime() + 86400000; // +1 day
  const minTime = now.getTime() - 5 * 365 * 86400000; // -5 years

  const isValidRange = (d: Date) =>
    !Number.isNaN(d.getTime()) && d.getTime() <= maxTime && d.getTime() >= minTime;

  // YYYY-MM-DD
  let m = joined.match(/\b(20\d{2})[-/](\d{1,2})[-/](\d{1,2})\b/);
  if (m) {
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (isValidRange(d)) return { date: toIsoDate(d), found: true };
  }

  // DD/MM/YYYY or DD-MM-YY
  m = joined.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](20\d{2}|\d{2})\b/);
  if (m) {
    let year = Number(m[3]);
    if (year < 100) year += 2000;
    const month = Number(m[2]);
    const day = Number(m[1]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const d = new Date(year, month - 1, day);
      if (isValidRange(d)) return { date: toIsoDate(d), found: true };
    }
  }

  // DD MMM YYYY (e.g. 20 Des 2026)
  m = joined.match(/\b(\d{1,2})\s+([A-Za-z]{3,9})\s+(20\d{2}|\d{2})\b/);
  if (m) {
    const month = MONTH_MAP[m[2].toLowerCase()];
    let year = Number(m[3]);
    if (year < 100) year += 2000;
    if (month) {
      const d = new Date(year, month - 1, Number(m[1]));
      if (isValidRange(d)) return { date: toIsoDate(d), found: true };
    }
  }

  return { date: todayIso(now), found: false };
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

export function matchMerchantFuzzy(lines: string[]): { merchant: string; categoryId?: string; found: boolean } {
  const topLines = lines.slice(0, 6).map((l) => l.replace(/\s+/g, ' ').trim());

  // 1. Fuzzy match against known Indonesian merchants
  let best: { name: string; categoryId: string; score: number } | null = null;
  for (const line of topLines) {
    if (NOISE_HEADER_RE.test(line)) continue;
    const lower = line.toLowerCase();
    for (const m of INDONESIAN_MERCHANTS) {
      const target = m.name.toLowerCase();
      if (lower.includes(target)) {
        return { merchant: m.name, categoryId: m.categoryId, found: true };
      }
      const dist = levenshtein(lower.slice(0, target.length), target);
      const maxLen = Math.max(target.length, 1);
      const sim = 1 - dist / maxLen;
      if (sim >= 0.72 && (!best || sim > best.score)) {
        best = { name: m.name, categoryId: m.categoryId, score: sim };
      }
    }
  }
  if (best) {
    return { merchant: best.name, categoryId: best.categoryId, found: true };
  }

  // 2. Fallback to cleanest top line
  for (const line of topLines) {
    if (line.length < 3 || line.length > 40) continue;
    if (NOISE_HEADER_RE.test(line)) continue;
    if (!/[a-zA-Z]{2,}/.test(line)) continue;
    const titled = line.toLowerCase().replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
    return { merchant: titled, found: true };
  }

  return { merchant: '', found: false };
}

export function reconcileReceiptMath(
  items: ReceiptLineItem[],
  taxAmount: number,
  serviceAmount: number,
  discountAmount: number,
  deliveryAmount: number,
  totalAmount: number
): { reconciled: boolean; totalAmount: number } {
  if (items.length === 0 || totalAmount <= 0) {
    return { reconciled: totalAmount > 0, totalAmount };
  }
  const itemsSum = items.reduce((acc, i) => acc + i.lineTotal, 0);
  const expected = itemsSum - discountAmount + taxAmount + serviceAmount + deliveryAmount;
  if (Math.abs(expected - totalAmount) <= 100) {
    return { reconciled: true, totalAmount };
  }
  return { reconciled: false, totalAmount };
}

export function parseReceiptTextV2(
  rawText: string,
  categories: Category[],
  now: Date = new Date()
): ParsedReceipt {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const merchantMatch = matchMerchantFuzzy(lines);
  const dateMatch = parseIndonesianDate(lines, now);

  let taxAmount = 0;
  let serviceAmount = 0;
  let discountAmount = 0;
  let deliveryAmount = 0;
  let grandTotal = 0;
  let explicitTotalFound = false;
  const items: ReceiptLineItem[] = [];

  // Lines that are clearly NOT product items, even though they may end in a number.
  const DATE_LINE_RE = /^(?:tanggal|tgl|date)?\s*[:\-]?\s*\d{1,2}[-/.]\d{1,2}(?:[-/.]\d{2,4})?$/i;
  const NON_ITEM_RE =
    /\b(?:tanggal|tgl|date|waktu|time|kasir|cashier|antrian|queue|nomor|nomer|no\.?\s*(?:trans|struk|order|nota|ref|pesanan)?|item|items|jumlah\s*item|thank|terima\s*kasih|npwp|telp|tel\b|phone|hp|wa|www|http|instagram|member|poin|point|voucher|promo|order|pesanan|meja|table|normal|less\s*sugar|hot|iced|large|small|regular)\b/i;

  let pendingName: string | null = null;

  for (const line of lines) {
    if (DATE_LINE_RE.test(line)) {
      pendingName = null;
      continue;
    }

    const amtMatch = line.match(/(?:-?\s*(?:rp|idr)?\.?\s*)([0-9OoIl|SsBZ][0-9OoIl|SsBZ.,]{1,14})\s*$/i);
    if (!amtMatch) {
      // A line without an amount may be the product name for the next quantity line.
      const candidate = line.replace(/^[^A-Za-z0-9]+/, '').trim();
      if (
        candidate.length >= 2 &&
        candidate.length <= 40 &&
        /[A-Za-z]{2,}/.test(candidate) &&
        !NON_ITEM_RE.test(candidate)
      ) {
        pendingName = candidate;
      } else {
        pendingName = null;
      }
      continue;
    }

    const amt = parseIndonesianRp(amtMatch[1]);
    if (amt <= 0) continue;

    if (/\b(?:pb\s*1|ppn|pajak|tax)\b/i.test(line)) {
      taxAmount += amt;
      pendingName = null;
      continue;
    }
    if (/\b(?:service|svc|sc)\b/i.test(line)) {
      serviceAmount += amt;
      pendingName = null;
      continue;
    }
    if (/\b(?:diskon|discount|promo|potongan|hemat)\b/i.test(line)) {
      discountAmount += amt;
      pendingName = null;
      continue;
    }
    if (/\b(?:ongkir|delivery|biaya\s*layanan)\b/i.test(line)) {
      deliveryAmount += amt;
      pendingName = null;
      continue;
    }
    if (TOTAL_PRIORITY_RE.test(line) && !PAYMENT_OR_SUBTOTAL_RE.test(line)) {
      grandTotal = amt;
      explicitTotalFound = true;
      pendingName = null;
      continue;
    }
    if (PAYMENT_OR_SUBTOTAL_RE.test(line)) {
      pendingName = null;
      continue;
    }

    const namePart = line.slice(0, amtMatch.index).trim();

    // Quantity/unit-price-only lines like "1x @30.000" or "@30.000" take their name from the previous line.
    const priceOnly = namePart.match(/^(?:(\d+)\s*[xX*]\s*)?@?\s*[0-9OoIl|SsBZ.,]*$/);
    if (priceOnly) {
      if (!pendingName) continue;
      const qty = Math.max(1, Number.parseInt(priceOnly[1] ?? '1', 10) || 1);
      items.push({
        id: generateId('item'),
        name: pendingName,
        qty,
        unitPrice: Math.max(0, Math.round(amt / qty)),
        lineTotal: amt,
        categoryId: merchantMatch.categoryId ?? 'cat_food',
      });
      pendingName = null;
      continue;
    }

    if (NON_ITEM_RE.test(namePart)) continue;
    if (namePart.length < 2) continue;

    const qtyMatch = namePart.match(/^(\d+)\s*[xX*]\s+(.+)$/) ?? namePart.match(/^(.+?)\s+[xX*]?\s*(\d+)$/);
    let qty = 1;
    let name = namePart;
    if (qtyMatch) {
      if (/^\d+$/.test(qtyMatch[1])) {
        qty = Math.max(1, Number.parseInt(qtyMatch[1], 10));
        name = qtyMatch[2].trim();
      } else {
        name = qtyMatch[1].trim();
        qty = Math.max(1, Number.parseInt(qtyMatch[2], 10));
      }
    }
    if (!/[A-Za-z]{2,}/.test(name)) continue;

    items.push({
      id: generateId('item'),
      name,
      qty,
      unitPrice: Math.round(amt / qty),
      lineTotal: amt,
      categoryId: merchantMatch.categoryId ?? 'cat_food',
    });
    pendingName = null;
  }

  const itemsSum = items.reduce((s, i) => s + i.lineTotal, 0);
  const computedTotal = Math.max(0, itemsSum - discountAmount + taxAmount + serviceAmount + deliveryAmount);
  const rawTotal = explicitTotalFound ? grandTotal : computedTotal;
  const { reconciled } = reconcileReceiptMath(
    items,
    taxAmount,
    serviceAmount,
    discountAmount,
    deliveryAmount,
    rawTotal
  );

  const uncertainFields: ReceiptUncertainField[] = [];
  if (!merchantMatch.found) uncertainFields.push('merchant');
  if (!dateMatch.found) uncertainFields.push('date');
  if (!explicitTotalFound || !reconciled) uncertainFields.push('total');
  if (items.length === 0) uncertainFields.push('items');

  const unreadable = rawTotal <= 0 && items.length === 0;
  const suggestedCategoryId =
    (merchantMatch.categoryId && categories.some((c) => c.id === merchantMatch.categoryId)
      ? merchantMatch.categoryId
      : categories.find((c) => c.id === 'cat_food')?.id) ?? 'cat_other';

  return {
    rawText,
    merchant: merchantMatch.merchant || 'Unknown merchant',
    date: dateMatch.date,
    items,
    taxAmount,
    serviceAmount,
    discountAmount,
    deliveryAmount,
    totalAmount: rawTotal,
    suggestedCategoryId,
    uncertainFields,
    unreadable,
  };
}
