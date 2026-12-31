import { describe, expect, it } from 'vitest';
import {
  fixOcrDigits,
  matchMerchantFuzzy,
  parseIndonesianDate,
  parseIndonesianRp,
  parseReceiptTextV2,
  reconcileReceiptMath,
} from '../../src/domain/receiptParserV2';
import type { Category } from '../../src/domain/types';

const CATEGORIES: Category[] = [
  { id: 'cat_groceries', name: 'Groceries', icon: 'shopping_basket', type: 'expense', isDefault: true, sortOrder: 1 },
  { id: 'cat_food', name: 'Food', icon: 'restaurant', type: 'expense', isDefault: true, sortOrder: 2 },
  { id: 'cat_coffee', name: 'Coffee', icon: 'local_cafe', type: 'expense', isDefault: true, sortOrder: 3 },
];

describe('receiptParserV2', () => {
  it('parses Indonesian Rupiah formats and fixes OCR digit confusions', () => {
    expect(fixOcrDigits('Rp l2.5OO')).toBe('Rp 12.500');
    expect(parseIndonesianRp('Rp 1.250.000')).toBe(1250000);
    expect(parseIndonesianRp('12.500,00')).toBe(12500);
    expect(parseIndonesianRp('l2.5OO')).toBe(12500);
  });

  it('parses Indonesian and English dates and rejects out-of-range dates', () => {
    const now = new Date('2026-12-20T12:00:00Z');
    expect(parseIndonesianDate(['20 Des 2026'], now)).toEqual({ date: '2026-12-20', found: true });
    expect(parseIndonesianDate(['20/12/2026'], now)).toEqual({ date: '2026-12-20', found: true });
    // Future date rejected
    expect(parseIndonesianDate(['25/12/2028'], now).found).toBe(false);
  });

  it('fuzzy matches Indonesian merchants despite OCR typos', () => {
    const m = matchMerchantFuzzy(['JL. SUDIRMAN NO 1', 'IND0MARET SUDIRMAN']);
    expect(m.found).toBe(true);
    expect(m.merchant).toBe('Indomaret');
    expect(m.categoryId).toBe('cat_groceries');
  });

  it('ignores Tunai/Kembali/Subtotal and reconciles total by math', () => {
    const raw = `
INDOMARET
20/12/2026
Indomie Goreng x3 10.500
Ultra Milk 1L 21.000
Subtotal 31.500
Total Bayar 31.500
Tunai 50.000
Kembali 18.500
`;
    const res = parseReceiptTextV2(raw, CATEGORIES, new Date('2026-12-20T12:00:00Z'));
    expect(res.merchant).toBe('Indomaret');
    expect(res.totalAmount).toBe(31500);
    expect(res.items).toHaveLength(2);
    expect(res.uncertainFields).not.toContain('total');
  });

  it('flags total in uncertainFields when math does not reconcile', () => {
    const raw = `
Kopi Kenangan
20/12/2026
Kopi Susu 18.000
Total 99.000
`;
    const res = parseReceiptTextV2(raw, CATEGORIES, new Date('2026-12-20T12:00:00Z'));
    expect(res.totalAmount).toBe(99000);
    expect(res.uncertainFields).toContain('total');
    expect(reconcileReceiptMath(res.items, 0, 0, 0, 0, 99000).reconciled).toBe(false);
  });

  it('handles multi-line qty@price items and ignores dates, queue numbers, modifiers and payment lines', () => {
    const raw = `
Kopi Konnichiwa Tomang
Tanggal : 29-12-2026
Matcha Latte R
1x @30.000 30.000
Normal
1x @0
1 item
Grand Total : 30.000
OVO : 30.000
- Thank You -
Nomor antrian
20
Tunggu nomor kamu dipanggil
`;
    const res = parseReceiptTextV2(raw, CATEGORIES, new Date('2026-12-29T12:00:00Z'));
    expect(res.merchant).toBe('Kopi Konnichiwa Tomang');
    expect(res.date).toBe('2026-12-29');
    expect(res.items).toHaveLength(1);
    expect(res.items[0]).toMatchObject({ name: 'Matcha Latte R', qty: 1, lineTotal: 30000 });
    expect(res.totalAmount).toBe(30000);
    expect(res.uncertainFields).not.toContain('total');
    expect(res.uncertainFields).not.toContain('items');
  });
});
