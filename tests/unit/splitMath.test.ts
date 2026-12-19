import { describe, expect, it } from 'vitest';
import {
  allocateIntegerByWeights,
  calculateSplitShares,
  computeRecordingPlan,
} from '../../src/domain/splitMath';
import type { SplitBill } from '../../src/domain/types';

describe('splitMath', () => {
  it('allocates uneven integer Rp totals deterministically with zero remainder loss', () => {
    const split = allocateIntegerByWeights(10000, [1, 1, 1]);
    expect(split).toEqual([3334, 3333, 3333]);
    expect(split.reduce((a, b) => a + b, 0)).toBe(10000);
  });

  it('handles proportional PB1 + service - discount with nearest Rp 100 rounding reconciled exactly', () => {
    const res = calculateSplitShares({
      participantIds: ['me', 'rina', 'dimas'],
      items: [
        { id: 'i1', name: 'Nasi goreng spesial', qty: 1, unitPrice: 28000, lineTotal: 28000 },
        { id: 'i2', name: 'Es teh manis', qty: 3, unitPrice: 5000, lineTotal: 15000 },
        { id: 'i3', name: 'Sharing platter', qty: 1, unitPrice: 120000, lineTotal: 120000 },
      ],
      assignments: [
        { itemId: 'i1', mode: 'qty', byPerson: { me: 1 } },
        { itemId: 'i2', mode: 'qty', byPerson: { me: 1, rina: 1, dimas: 1 } },
        { itemId: 'i3', mode: 'amount', byPerson: { me: 50000, rina: 40000, dimas: 30000 } },
      ],
      taxAmount: 16300,
      serviceAmount: 8150,
      discountAmount: 10000,
      deliveryAmount: 5000,
      feeSplitMode: 'proportional',
      roundTo100: true,
      remainderPersonId: 'me',
    });

    expect(res.isFullyAssigned).toBe(true);
    expect(res.reconciled).toBe(true);
    expect(res.shares.reduce((a, s) => a + s.total, 0)).toBe(res.grandTotal);
    expect(res.shares.every((s) => Number.isInteger(s.total))).toBe(true);
  });

  it('supports equal fee splitting and percent shared items', () => {
    const res = calculateSplitShares({
      participantIds: ['me', 'sari', 'budi'],
      items: [{ id: 'i1', name: 'Pizza', qty: 1, unitPrice: 99000, lineTotal: 99000 }],
      assignments: [{ itemId: 'i1', mode: 'percent', byPerson: { me: 50, sari: 30, budi: 20 } }],
      taxAmount: 10000,
      serviceAmount: 0,
      discountAmount: 0,
      deliveryAmount: 0,
      feeSplitMode: 'equal',
      roundTo100: false,
    });

    expect(res.reconciled).toBe(true);
    expect(res.shares.reduce((a, s) => a + s.total, 0)).toBe(109000);
  });

  it('flags unassigned items accurately', () => {
    const res = calculateSplitShares({
      participantIds: ['me', 'sari'],
      items: [{ id: 'i1', name: 'Es teh manis', qty: 3, unitPrice: 5000, lineTotal: 15000 }],
      assignments: [{ itemId: 'i1', mode: 'qty', byPerson: { me: 1 } }],
      taxAmount: 0,
      serviceAmount: 0,
      discountAmount: 0,
      deliveryAmount: 0,
      feeSplitMode: 'proportional',
      roundTo100: false,
    });

    expect(res.isFullyAssigned).toBe(false);
    expect(res.unassignedItemIds).toEqual(['i1']);
    expect(res.reconciled).toBe(false);
  });

  it('creates receivables when I pay my share and payables when a friend pays', () => {
    const baseBill: SplitBill = {
      id: 'sb_1',
      merchant: 'Sate Senayan',
      date: '2026-12-19',
      participantIds: ['me', 'sari', 'dimas'],
      items: [],
      assignments: [],
      taxAmount: 0,
      serviceAmount: 0,
      discountAmount: 0,
      deliveryAmount: 0,
      feeSplitMode: 'proportional',
      roundTo100: true,
      shares: [
        { personId: 'me', itemsSubtotal: 42500, feeAdjustment: 0, roundingAdjustment: 0, total: 42500 },
        { personId: 'sari', itemsSubtotal: 25000, feeAdjustment: 0, roundingAdjustment: 0, total: 25000 },
        { personId: 'dimas', itemsSubtotal: 20000, feeAdjustment: 0, roundingAdjustment: 0, total: 20000 },
      ],
      paidByPersonId: 'me',
      recordMode: 'my_share',
      manualIncludedPersonIds: [],
      trackDebts: true,
      createdAt: Date.now(),
    };

    const iPaidPlan = computeRecordingPlan(baseBill, 'me');
    expect(iPaidPlan.personalAmountToRecord).toBe(42500);
    expect(iPaidPlan.debtsToCreate).toHaveLength(2);
    expect(iPaidPlan.debtsToCreate.every((d) => d.direction === 'owed_to_me')).toBe(true);
    expect(iPaidPlan.debtsToCreate.reduce((a, d) => a + d.amount, 0)).toBe(45000);

    const friendPaidPlan = computeRecordingPlan(
      { ...baseBill, paidByPersonId: 'sari', recordMode: 'manual', manualIncludedPersonIds: ['me'] },
      'me'
    );
    expect(friendPaidPlan.personalAmountToRecord).toBe(42500);
    expect(friendPaidPlan.debtsToCreate).toHaveLength(1);
    expect(friendPaidPlan.debtsToCreate[0]).toMatchObject({
      personId: 'sari',
      direction: 'i_owe',
      amount: 42500,
    });

    const fullAmountPlan = computeRecordingPlan({ ...baseBill, recordMode: 'full_amount' }, 'me');
    expect(fullAmountPlan.personalAmountToRecord).toBe(87500);
    expect(fullAmountPlan.debtsToCreate).toHaveLength(0);
  });
});
