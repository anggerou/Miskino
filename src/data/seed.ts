import { DEFAULT_CATEGORIES } from '../domain/categories';
import { currentMonthIso, todayIso, yesterdayIso } from '../domain/dates';
import { calculateSplitShares } from '../domain/splitMath';
import type { Budget, DebtRecord, Person, SplitAssignment, SplitBill, Transaction } from '../domain/types';
import type { AppRepositories } from './repositories/interfaces';

/**
 * Optional demo seed data triggered ONLY from the "Load sample data" button in Settings.
 */
export async function loadSampleData(repos: AppRepositories): Promise<void> {
  const now = Date.now();
  const today = todayIso();
  const yesterday = yesterdayIso();
  const month = currentMonthIso();

  await repos.categories.saveMany(DEFAULT_CATEGORIES);

  const me: Person = { id: 'person_me', name: 'Rina', initials: 'RN', isMe: true, lastUsedAt: now };
  const friends: Person[] = [
    { id: 'person_sari', name: 'Sari', initials: 'SR', isMe: false, lastUsedAt: now - 1000 },
    { id: 'person_dimas', name: 'Dimas', initials: 'DM', isMe: false, lastUsedAt: now - 2000 },
    { id: 'person_budi', name: 'Budi', initials: 'BD', isMe: false, lastUsedAt: now - 3000 },
    { id: 'person_ayu', name: 'Ayu', initials: 'AY', isMe: false, lastUsedAt: now - 4000 },
  ];
  await repos.people.saveMany([me, ...friends]);

  const items = [
    { id: 'si_1', name: 'Nasi goreng spesial', qty: 1, unitPrice: 28000, lineTotal: 28000 },
    { id: 'si_2', name: 'Sate ayam', qty: 1, unitPrice: 20000, lineTotal: 20000 },
    { id: 'si_3', name: 'Mie goreng', qty: 1, unitPrice: 15000, lineTotal: 15000 },
    { id: 'si_4', name: 'Es teh manis', qty: 3, unitPrice: 5000, lineTotal: 15000 },
  ];
  const assignments: SplitAssignment[] = [
    { itemId: 'si_1', mode: 'qty', byPerson: { person_me: 1 } },
    { itemId: 'si_2', mode: 'qty', byPerson: { person_sari: 1 } },
    { itemId: 'si_3', mode: 'qty', byPerson: { person_dimas: 1 } },
    { itemId: 'si_4', mode: 'qty', byPerson: { person_me: 1, person_sari: 1, person_dimas: 1 } },
  ];
  const calc = calculateSplitShares({
    participantIds: ['person_me', 'person_sari', 'person_dimas'],
    items,
    assignments,
    taxAmount: 7800,
    serviceAmount: 3900,
    discountAmount: 2200,
    deliveryAmount: 0,
    feeSplitMode: 'proportional',
    roundTo100: true,
    remainderPersonId: 'person_me',
  });

  const splitId = 'split_sample_sate';
  const splitTxId = 'tx_sample_sate';
  const myShare = calc.shares.find((s) => s.personId === 'person_me')?.total ?? 0;
  const splitBill: SplitBill = {
    id: splitId,
    merchant: 'Sate Senayan',
    date: today,
    participantIds: ['person_me', 'person_sari', 'person_dimas'],
    items,
    assignments,
    taxAmount: 7800,
    serviceAmount: 3900,
    discountAmount: 2200,
    deliveryAmount: 0,
    feeSplitMode: 'proportional',
    roundTo100: true,
    shares: calc.shares,
    paidByPersonId: 'person_me',
    recordMode: 'my_share',
    manualIncludedPersonIds: [],
    trackDebts: true,
    recordedTransactionId: splitTxId,
    createdAt: now - 3600_000,
  };
  await repos.splitBills.save(splitBill);

  const sampleTxs: Transaction[] = [
    {
      id: 'tx_sample_salary',
      amount: 8500000,
      type: 'income',
      categoryId: 'cat_salary',
      note: 'Monthly salary',
      date: yesterday,
      time: '09:00',
      source: 'tap',
      createdAt: now - 86_400_000,
      updatedAt: now - 86_400_000,
    },
    {
      id: 'tx_sample_pln',
      amount: 350000,
      type: 'expense',
      categoryId: 'cat_bills',
      note: 'PLN electricity',
      date: yesterday,
      time: '10:15',
      source: 'tap',
      createdAt: now - 80_000_000,
      updatedAt: now - 80_000_000,
    },
    {
      id: 'tx_sample_kopi',
      amount: 28000,
      type: 'expense',
      categoryId: 'cat_coffee',
      merchant: 'Kopi Kenangan',
      note: 'Kopi Kenangan',
      date: yesterday,
      time: '15:20',
      source: 'voice',
      createdAt: now - 70_000_000,
      updatedAt: now - 70_000_000,
    },
    {
      id: 'tx_sample_goride',
      amount: 22000,
      type: 'expense',
      categoryId: 'cat_transport',
      note: 'GoRide to office',
      date: today,
      time: '08:45',
      source: 'tap',
      createdAt: now - 14_400_000,
      updatedAt: now - 14_400_000,
    },
    {
      id: splitTxId,
      amount: myShare,
      type: 'expense',
      categoryId: 'cat_food',
      merchant: 'Sate Senayan',
      note: 'Sate Senayan',
      date: today,
      time: '12:30',
      source: 'split',
      splitBillId: splitId,
      isSplitShare: true,
      originalBillTotal: calc.grandTotal,
      createdAt: now - 3600_000,
      updatedAt: now - 3600_000,
    },
  ];
  await repos.transactions.saveMany(sampleTxs);

  const sampleDebts: DebtRecord[] = calc.shares
    .filter((s) => s.personId !== 'person_me' && s.total > 0)
    .map((s, idx) => ({
      id: `debt_sample_${s.personId}`,
      splitBillId: splitId,
      personId: s.personId,
      direction: 'owed_to_me' as const,
      amount: s.total,
      merchant: 'Sate Senayan',
      date: today,
      status: 'pending' as const,
      createdAt: now - 3500_000 + idx,
    }));
  await repos.debts.saveMany(sampleDebts);

  const sampleBudgets: Budget[] = [
    { id: `${month}_cat_food`, categoryId: 'cat_food', month, limitAmount: 1500000, createdAt: now, updatedAt: now },
    { id: `${month}_cat_transport`, categoryId: 'cat_transport', month, limitAmount: 800000, createdAt: now, updatedAt: now },
    { id: `${month}_cat_shopping`, categoryId: 'cat_shopping', month, limitAmount: 1000000, createdAt: now, updatedAt: now },
    { id: `${month}_cat_bills`, categoryId: 'cat_bills', month, limitAmount: 1700000, createdAt: now, updatedAt: now },
  ];
  for (const b of sampleBudgets) await repos.budgets.upsert(b);

  await repos.settings.patch({
    userName: 'Rina Putri',
    userEmail: 'rina.putri@email.com',
    onboardingCompleted: true,
  });
}
