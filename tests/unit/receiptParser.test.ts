import { describe, expect, it } from 'vitest';
import { DEFAULT_CATEGORIES } from '../../src/domain/categories';
import { parseReceiptText } from '../../src/domain/receiptParser';

const NOW = new Date('2026-12-19T12:00:00+07:00');

describe('receiptParser', () => {
  it('parses an Indomaret receipt with quantities and date', () => {
    const sample = `
      INDOMARET
      Jl. Sudirman No. 12 Jakarta
      18/12/2026 13:15
      Indomie Goreng x3 10.500
      Ultra Milk 1L 21.000
      Tolak Angin Box 24.500
      Tissue Paseo 16.500
      Aqua 1.5L x2 15.000
      TOTAL 87.500
      TUNAI 100.000
      KEMBALI 12.500
    `;

    const res = parseReceiptText(sample, DEFAULT_CATEGORIES, NOW);
    expect(res.unreadable).toBe(false);
    expect(res.merchant).toBe('Indomaret');
    expect(res.date).toBe('2026-12-18');
    expect(res.totalAmount).toBe(87500);
    expect(res.items.length).toBe(5);
    expect(res.suggestedCategoryId).toBe('cat_groceries');
    expect(res.uncertainFields).not.toContain('total');
  });

  it('parses restaurant PB1 tax, service charge, and promo discount', () => {
    const sample = `
      Sate Senayan
      2026-12-19
      Nasi Goreng Spesial 28.000
      Es Teh Manis x3 15.000
      PB1 10% 4.300
      Service 5% 2.150
      Diskon Promo 5.000
      Grand Total Rp 44.450
    `;

    const res = parseReceiptText(sample, DEFAULT_CATEGORIES, NOW);
    expect(res.unreadable).toBe(false);
    expect(res.taxAmount).toBe(4300);
    expect(res.serviceAmount).toBe(2150);
    expect(res.discountAmount).toBe(5000);
    expect(res.totalAmount).toBe(44450);
    expect(res.suggestedCategoryId).toBe('cat_food');
  });

  it('marks unreadable gibberish cleanly', () => {
    const res = parseReceiptText('### blurry image ... ---', DEFAULT_CATEGORIES, NOW);
    expect(res.unreadable).toBe(true);
    expect(res.uncertainFields).toContain('total');
    expect(res.uncertainFields).toContain('merchant');
  });

  it('flags total as uncertain when items sum differs from total', () => {
    const sample = `
      Warung Maju
      Nasi Campur 25.000
      TOTAL 40.000
    `;
    const res = parseReceiptText(sample, DEFAULT_CATEGORIES, NOW);
    expect(res.unreadable).toBe(false);
    expect(res.uncertainFields).toContain('total');
  });
});
