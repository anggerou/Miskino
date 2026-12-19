import 'fake-indexeddb/auto';
import { describe, expect, it, beforeEach } from 'vitest';
import { MiskinoDB } from '../../src/data/db';
import { createDexieRepositories } from '../../src/data/repositories/dexie/DexieRepositories';
import { ensureSeededDefaults } from '../../src/data/repositories';
import { loadSampleData } from '../../src/data/seed';

describe('DexieRepositories', () => {
  let testDb: MiskinoDB;

  beforeEach(async () => {
    testDb = new MiskinoDB(`miskino_test_${Date.now()}_${Math.random()}`);
  });

  it('seeds only default categories, settings, and Me (no fake transactions)', async () => {
    const repos = createDexieRepositories(testDb);
    await ensureSeededDefaults(repos);

    const txs = await repos.transactions.listAll();
    const cats = await repos.categories.listAll();
    const me = await repos.people.getMe();

    expect(txs).toHaveLength(0);
    expect(cats.length).toBe(20); // 14 expense + 6 income
    expect(me?.isMe).toBe(true);
  });

  it('keeps DebtRecord entries strictly isolated from Transaction totals', async () => {
    const repos = createDexieRepositories(testDb);
    await ensureSeededDefaults(repos);
    await loadSampleData(repos);

    const expenses = (await repos.transactions.listAll()).filter((t) => t.type === 'expense');
    const debts = await repos.debts.listAll('owed_to_me');
    const splitBill = (await repos.splitBills.listAll())[0];

    expect(debts.length).toBe(2);
    expect(splitBill.shares.reduce((a, s) => a + s.total, 0)).toBe(
      splitBill.items.reduce((a, i) => a + i.lineTotal, 0) +
        splitBill.taxAmount +
        splitBill.serviceAmount +
        splitBill.deliveryAmount -
        splitBill.discountAmount
    );

    const splitTx = expenses.find((t) => t.isSplitShare);
    const myShare = splitBill.shares.find((s) => s.personId === 'person_me')?.total;
    expect(splitTx?.amount).toBe(myShare);

    // Mark a debt paid
    await repos.debts.markPaid(debts[0].id, true);
    const updated = await repos.debts.listAll('owed_to_me');
    expect(updated.find((d) => d.id === debts[0].id)?.status).toBe('paid');
  });

  it('exports and imports JSON bundle cleanly', async () => {
    const repos = createDexieRepositories(testDb);
    await ensureSeededDefaults(repos);
    await loadSampleData(repos);

    const bundle = await repos.exportAllJson();
    expect(bundle.app).toBe('Miskino');

    await repos.clearAll();
    expect(await repos.transactions.listAll()).toHaveLength(0);

    await repos.importAllJson(bundle);
    expect((await repos.transactions.listAll()).length).toBe(bundle.data.transactions.length);
  });
});
