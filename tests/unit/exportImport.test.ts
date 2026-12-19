import { describe, expect, it } from 'vitest';
import { DEFAULT_CATEGORIES } from '../../src/domain/categories';
import { parseImportJson, transactionsToCsv } from '../../src/domain/exportImport';
import type { Transaction } from '../../src/domain/types';

describe('exportImport', () => {
  it('exports CSV with proper escaping and integer Rp values', () => {
    const txs: Transaction[] = [
      {
        id: 'tx1',
        amount: 35000,
        type: 'expense',
        categoryId: 'cat_food',
        note: 'Nasi, telur & es teh',
        date: '2026-12-19',
        time: '12:30',
        source: 'tap',
        createdAt: 1,
        updatedAt: 1,
      },
    ];
    const csv = transactionsToCsv(txs, DEFAULT_CATEGORIES);
    expect(csv).toContain('Date,Time,Type,Category,Merchant,Note,Amount_IDR,Source,Is_Split_Share');
    expect(csv).toContain('2026-12-19,12:30,expense,Food,,"Nasi, telur & es teh",35000,tap,false');
  });

  it('validates and parses JSON backup bundles', () => {
    const valid = JSON.stringify({
      version: 1,
      exportedAt: '2026-12-19T00:00:00Z',
      app: 'Miskino',
      data: { transactions: [], categories: [], budgets: [], people: [], splitBills: [], debts: [], settings: null },
    });
    expect(parseImportJson(valid).app).toBe('Miskino');
    expect(() => parseImportJson('not json')).toThrow('Invalid JSON file');
    expect(() => parseImportJson('{}')).toThrow('valid Miskino backup');
  });
});
