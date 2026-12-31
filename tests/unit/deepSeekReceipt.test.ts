import { describe, expect, it } from 'vitest';
import {
  computeReceiptTotal,
  mapDeepSeekToParsedReceipt,
} from '../../src/adapters/ocr/DeepSeekReceiptReader';
import type { Category } from '../../src/domain/types';

const categories: Category[] = [
  { id: 'cat_food', name: 'Food', icon: 'utensils', color: '#000' } as Category,
  { id: 'cat_groceries', name: 'Groceries', icon: 'shopping-cart', color: '#000' } as Category,
];

function payload(overrides: Record<string, unknown> = {}) {
  return {
    merchant: 'Indomaret',
    date: '2026-12-20',
    items: [
      { name: 'Aqua 1.5L', quantity: 2, unitPrice: 7500, subtotal: 15000 },
      { name: 'Roti', quantity: 1, unitPrice: 12000, subtotal: 12000 },
    ],
    discount: 2000,
    tax: 3000,
    serviceCharge: 1000,
    deliveryFee: 5000,
    total: null,
    suggestedCategory: 'cat_groceries',
    confidence: { merchant: 0.95, date: 0.9, total: 0.9, items: 0.95 },
    ...overrides,
  };
}

describe('computeReceiptTotal', () => {
  it('derives total from components', () => {
    expect(
      computeReceiptTotal({ itemsSum: 27000, discount: 2000, tax: 3000, serviceCharge: 1000, deliveryFee: 5000 })
    ).toBe(34000);
  });

  it('never returns a negative total', () => {
    expect(
      computeReceiptTotal({ itemsSum: 1000, discount: 5000, tax: 0, serviceCharge: 0, deliveryFee: 0 })
    ).toBe(0);
  });
});

describe('mapDeepSeekToParsedReceipt', () => {
  it('computes the final total from items + adjustments (not the AI total)', () => {
    const parsed = mapDeepSeekToParsedReceipt(payload() as never, categories);
    // 27000 - 2000 + 3000 + 1000 + 5000 = 34000
    expect(parsed.totalAmount).toBe(34000);
    expect(parsed.items).toHaveLength(2);
    expect(parsed.taxAmount).toBe(3000);
    expect(parsed.discountAmount).toBe(2000);
    expect(parsed.serviceAmount).toBe(1000);
    expect(parsed.deliveryAmount).toBe(5000);
    expect(parsed.uncertainFields).not.toContain('total');
  });

  it('ignores a hardcoded/printed total that disagrees with the components', () => {
    const parsed = mapDeepSeekToParsedReceipt(payload({ total: 999999 }) as never, categories);
    expect(parsed.totalAmount).toBe(34000);
    // mismatch => total flagged as uncertain
    expect(parsed.uncertainFields).toContain('total');
  });

  it('falls back to the printed total only when no items were extracted (receipt)', () => {
    const parsed = mapDeepSeekToParsedReceipt(
      payload({ documentType: 'receipt', items: [], total: 50000 }) as never,
      categories
    );
    expect(parsed.totalAmount).toBe(50000);
    expect(parsed.uncertainFields).toContain('items');
  });

  it('treats a payment proof as a payment with the stated amount and no items', () => {
    const parsed = mapDeepSeekToParsedReceipt(
      payload({
        documentType: 'payment',
        items: [],
        discount: null,
        tax: null,
        serviceCharge: null,
        deliveryFee: null,
        total: 75000,
        paymentMethod: 'OVO',
        reference: 'TRX-123',
        merchant: 'Kopi Kenangan',
      }) as never,
      categories
    );
    expect(parsed.documentType).toBe('payment');
    expect(parsed.totalAmount).toBe(75000);
    expect(parsed.items).toHaveLength(0);
    expect(parsed.paymentMethod).toBe('OVO');
    expect(parsed.reference).toBe('TRX-123');
    // Payment proofs have no line items, so 'items' should not be flagged as uncertain.
    expect(parsed.uncertainFields).not.toContain('items');
  });

  it('always recalculates the total for a receipt even if the AI total differs', () => {
    const parsed = mapDeepSeekToParsedReceipt(
      payload({ documentType: 'receipt', total: 1 }) as never,
      categories
    );
    expect(parsed.documentType).toBe('receipt');
    expect(parsed.totalAmount).toBe(34000);
  });
});
