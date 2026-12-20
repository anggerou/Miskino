import { describe, expect, it } from 'vitest';
import { buildRemindText, buildSplitSummaryText } from '../../src/domain/shareCard';
import type { DebtRecord, Person, SplitBill } from '../../src/domain/types';

describe('shareCard', () => {
  it('formats copyable split summary text with Miskino footer', () => {
    const people: Person[] = [
      { id: 'me', name: 'Rina', initials: 'RN', isMe: true, lastUsedAt: 1 },
      { id: 'sari', name: 'Sari', initials: 'SR', isMe: false, lastUsedAt: 1 },
    ];
    const bill: SplitBill = {
      id: 'sb1',
      merchant: 'Sate Senayan',
      date: '2026-12-19',
      participantIds: ['me', 'sari'],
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
      ],
      paidByPersonId: 'me',
      recordMode: 'my_share',
      manualIncludedPersonIds: [],
      trackDebts: true,
      createdAt: 1,
    };

    const text = buildSplitSummaryText(bill, people);
    expect(text).toContain('Sate Senayan');
    expect(text).toContain('Total: Rp\u00A067.500');
    expect(text).toContain('You: Rp\u00A042.500');
    expect(text).toContain('Sari: Rp\u00A025.000');
    expect(text).toContain('Shared with Miskino');
  });

  it('formats friendly debt reminder message', () => {
    const debt: DebtRecord = {
      id: 'd1',
      splitBillId: 'sb1',
      personId: 'sari',
      direction: 'owed_to_me',
      amount: 25000,
      merchant: 'Sate Senayan',
      date: '2026-12-19',
      status: 'pending',
      createdAt: 1,
    };
    const msg = buildRemindText(debt, 'Sari');
    expect(msg).toContain('Sari');
    expect(msg).toContain('Rp\u00A025.000');
    expect(msg).toContain('Sate Senayan');
  });
});
