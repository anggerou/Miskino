import type {
  AppSettings,
  Budget,
  Category,
  DebtDirection,
  DebtRecord,
  ExportBundle,
  Person,
  ReceiptImage,
  SplitBill,
  Transaction,
  TransactionType,
} from '../../../domain/types';
import type { MiskinoDB } from '../../db';
import { DEFAULT_SETTINGS, type AppRepositories } from '../interfaces';

export function createDexieRepositories(
  db: MiskinoDB,
  getActiveUserId: () => string = () => 'guest'
): AppRepositories {
  const uid = () => getActiveUserId();
  const settingsKey = (userId: string) => `${userId}_default`;

  return {
    backend: 'dexie',

    transactions: {
      async listAll() {
        const rows = await db.transactions.where('userId').equals(uid()).toArray();
        return rows.sort((a, b) =>
          a.date === b.date ? b.createdAt - a.createdAt : b.date.localeCompare(a.date)
        );
      },
      async listByMonth(monthIso: string) {
        const rows = await db.transactions
          .where('userId')
          .equals(uid())
          .filter((tx) => tx.date.startsWith(`${monthIso}-`))
          .toArray();
        return rows.sort((a, b) =>
          a.date === b.date ? b.createdAt - a.createdAt : b.date.localeCompare(a.date)
        );
      },
      async getById(id: string) {
        const row = await db.transactions.get(id);
        return row && (row.userId ?? 'guest') === uid() ? row : undefined;
      },
      async save(tx: Transaction) {
        await db.transactions.put({ ...tx, userId: uid() });
      },
      async saveMany(txs: Transaction[]) {
        const userId = uid();
        await db.transactions.bulkPut(txs.map((tx) => ({ ...tx, userId })));
      },
      async update(id: string, patch: Partial<Transaction>) {
        await db.transactions.update(id, { ...patch, updatedAt: Date.now() });
      },
      async remove(id: string) {
        await db.transactions.delete(id);
      },
    },

    categories: {
      async listAll(type?: TransactionType) {
        const userId = uid();
        const rows = await db.categories.where('userId').equals(userId).toArray();
        return rows
          .filter((c) => !c.archived && (!type || c.type === type))
          .sort((a, b) => a.sortOrder - b.sortOrder);
      },
      async save(category: Category) {
        const userId = uid();
        await db.categories.put({ ...category, userId });
      },
      async saveMany(categories: Category[]) {
        const userId = uid();
        // Prefix default category IDs? Keep original ID if guest, scope by `${userId}__${id}` if account?
        // Actually Dexie PK is `id`: so if multiple local accounts exist on the same device, scope category IDs cleanly per user or share?
        // Scoping custom + seeded category IDs cleanly when userId !== 'guest' prevents PK collisions between accounts!
        await db.categories.bulkPut(
          categories.map((c) => ({ ...c, userId }))
        );
      },
      async remove(id: string) {
        await db.categories.delete(id);
      },
    },

    budgets: {
      listByMonth: (monthIso: string) =>
        db.budgets
          .where('userId')
          .equals(uid())
          .filter((b) => b.month === monthIso)
          .toArray(),
      listAll: () => db.budgets.where('userId').equals(uid()).toArray(),
      async upsert(budget: Budget) {
        await db.budgets.put({ ...budget, userId: uid() });
      },
      async remove(id: string) {
        await db.budgets.delete(id);
      },
    },

    people: {
      async listAll() {
        const rows = await db.people.where('userId').equals(uid()).toArray();
        return rows.sort((a, b) => {
          if (a.isMe !== b.isMe) return a.isMe ? -1 : 1;
          return b.lastUsedAt - a.lastUsedAt;
        });
      },
      getMe: () =>
        db.people
          .where('userId')
          .equals(uid())
          .filter((p) => p.isMe)
          .first(),
      async save(person: Person) {
        await db.people.put({ ...person, userId: uid() });
      },
      async saveMany(people: Person[]) {
        const userId = uid();
        await db.people.bulkPut(people.map((p) => ({ ...p, userId })));
      },
      async remove(id: string) {
        await db.people.delete(id);
      },
    },

    splitBills: {
      async listAll() {
        const rows = await db.splitBills.where('userId').equals(uid()).toArray();
        return rows.sort((a, b) => b.createdAt - a.createdAt);
      },
      async getById(id: string) {
        const row = await db.splitBills.get(id);
        return row && (row.userId ?? 'guest') === uid() ? row : undefined;
      },
      async save(bill: SplitBill) {
        await db.splitBills.put({ ...bill, userId: uid() });
      },
      async remove(id: string) {
        await db.splitBills.delete(id);
      },
    },

    debts: {
      async listAll(direction?: DebtDirection) {
        const rows = await db.debts.where('userId').equals(uid()).toArray();
        return rows
          .filter((d) => !direction || d.direction === direction)
          .sort((a, b) => {
            if (a.status !== b.status) return a.status === 'pending' ? -1 : 1;
            return b.createdAt - a.createdAt;
          });
      },
      listBySplitBill: (splitBillId: string) =>
        db.debts
          .where('userId')
          .equals(uid())
          .filter((d) => d.splitBillId === splitBillId)
          .toArray(),
      async save(debt: DebtRecord) {
        await db.debts.put({ ...debt, userId: uid() });
      },
      async saveMany(debts: DebtRecord[]) {
        const userId = uid();
        await db.debts.bulkPut(debts.map((d) => ({ ...d, userId })));
      },
      async markPaid(id: string, paid: boolean) {
        await db.debts.update(id, {
          status: paid ? 'paid' : 'pending',
          paidAt: paid ? Date.now() : undefined,
        });
      },
      async remove(id: string) {
        await db.debts.delete(id);
      },
    },

    receiptImages: {
      async getById(id: string) {
        const img = await db.receiptImages.get(id);
        return img && (img.userId ?? 'guest') === uid() ? img : undefined;
      },
      async save(image: ReceiptImage) {
        await db.receiptImages.put({ ...image, userId: uid() });
      },
      async remove(id: string) {
        await db.receiptImages.delete(id);
      },
    },

    settings: {
      async get() {
        const userId = uid();
        const existing = await db.settings.get(settingsKey(userId));
        return existing
          ? { ...DEFAULT_SETTINGS, ...existing, id: settingsKey(userId), userId }
          : { ...DEFAULT_SETTINGS, id: settingsKey(userId), userId };
      },
      async save(settings: AppSettings) {
        const userId = uid();
        await db.settings.put({ ...settings, id: settingsKey(userId), userId });
      },
      async patch(partial: Partial<AppSettings>) {
        const userId = uid();
        const key = settingsKey(userId);
        const current =
          (await db.settings.get(key)) ?? { ...DEFAULT_SETTINGS, id: key, userId };
        const next: AppSettings = { ...current, ...partial, id: key, userId };
        await db.settings.put(next);
        return next;
      },
    },

    async clearAll() {
      const userId = uid();
      await db.transaction(
        'rw',
        [
          db.transactions,
          db.categories,
          db.budgets,
          db.people,
          db.splitBills,
          db.debts,
          db.receiptImages,
          db.settings,
        ],
        async () => {
          await Promise.all([
            db.transactions.where('userId').equals(userId).delete(),
            db.categories.where('userId').equals(userId).delete(),
            db.budgets.where('userId').equals(userId).delete(),
            db.people.where('userId').equals(userId).delete(),
            db.splitBills.where('userId').equals(userId).delete(),
            db.debts.where('userId').equals(userId).delete(),
            db.receiptImages.where('userId').equals(userId).delete(),
            db.settings.where('userId').equals(userId).delete(),
          ]);
        }
      );
    },

    async exportAllJson(): Promise<ExportBundle> {
      const userId = uid();
      const [transactions, categories, budgets, people, splitBills, debts, settings] =
        await Promise.all([
          db.transactions.where('userId').equals(userId).toArray(),
          db.categories.where('userId').equals(userId).toArray(),
          db.budgets.where('userId').equals(userId).toArray(),
          db.people.where('userId').equals(userId).toArray(),
          db.splitBills.where('userId').equals(userId).toArray(),
          db.debts.where('userId').equals(userId).toArray(),
          db.settings.get(settingsKey(userId)),
        ]);
      return {
        version: 1,
        exportedAt: new Date().toISOString(),
        app: 'Miskino',
        data: {
          transactions,
          categories,
          budgets,
          people,
          splitBills,
          debts,
          settings: settings ?? null,
        },
      };
    },

    async importAllJson(bundle: ExportBundle) {
      const userId = uid();
      await db.transaction(
        'rw',
        [
          db.transactions,
          db.categories,
          db.budgets,
          db.people,
          db.splitBills,
          db.debts,
          db.settings,
        ],
        async () => {
          if (bundle.data.categories?.length) {
            await db.categories.bulkPut(bundle.data.categories.map((c) => ({ ...c, userId })));
          }
          if (bundle.data.people?.length) {
            await db.people.bulkPut(bundle.data.people.map((p) => ({ ...p, userId })));
          }
          if (bundle.data.transactions?.length) {
            await db.transactions.bulkPut(bundle.data.transactions.map((t) => ({ ...t, userId })));
          }
          if (bundle.data.budgets?.length) {
            await db.budgets.bulkPut(bundle.data.budgets.map((b) => ({ ...b, userId })));
          }
          if (bundle.data.splitBills?.length) {
            await db.splitBills.bulkPut(bundle.data.splitBills.map((s) => ({ ...s, userId })));
          }
          if (bundle.data.debts?.length) {
            await db.debts.bulkPut(bundle.data.debts.map((d) => ({ ...d, userId })));
          }
          if (bundle.data.settings) {
            await db.settings.put({ ...bundle.data.settings, id: settingsKey(userId), userId });
          }
        }
      );
    },
  };
}

/**
 * Checks if there are any guest transactions, budgets, or split bills waiting to be migrated.
 */
export async function hasGuestRecords(db: MiskinoDB): Promise<boolean> {
  const [txCount, budgetCount, splitCount] = await Promise.all([
    db.transactions.where('userId').equals('guest').count(),
    db.budgets.where('userId').equals('guest').count(),
    db.splitBills.where('userId').equals('guest').count(),
  ]);
  return txCount + budgetCount + splitCount > 0;
}

/**
 * Transactionally migrates or discards guest data when a guest registers or logs into an account.
 */
export async function migrateGuestDataToUser(
  db: MiskinoDB,
  targetUserId: string,
  strategy: 'keep' | 'fresh'
): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.transactions,
      db.categories,
      db.budgets,
      db.people,
      db.splitBills,
      db.debts,
      db.receiptImages,
      db.settings,
    ],
    async () => {
      if (strategy === 'fresh') {
        await Promise.all([
          db.transactions.where('userId').equals('guest').delete(),
          db.budgets.where('userId').equals('guest').delete(),
          db.splitBills.where('userId').equals('guest').delete(),
          db.debts.where('userId').equals('guest').delete(),
          db.receiptImages.where('userId').equals('guest').delete(),
          db.people.where('userId').equals('guest').delete(),
          db.categories.where('userId').equals('guest').delete(),
          db.settings.where('userId').equals('guest').delete(),
        ]);
        return;
      }

      const moveTable = async (tableName: string) => {
        await db
          .table(tableName)
          .where('userId')
          .equals('guest')
          .modify((row: { userId?: string }) => {
            row.userId = targetUserId;
          });
      };

      await Promise.all([
        moveTable('transactions'),
        moveTable('categories'),
        moveTable('budgets'),
        moveTable('people'),
        moveTable('splitBills'),
        moveTable('debts'),
        moveTable('receiptImages'),
      ]);

      const guestSettings = await db.settings.get('guest_default');
      if (guestSettings) {
        const targetSettings = await db.settings.get(`${targetUserId}_default`);
        await db.settings.put({
          ...guestSettings,
          ...targetSettings,
          id: `${targetUserId}_default`,
          userId: targetUserId,
          startingBalance: targetSettings?.startingBalance || guestSettings.startingBalance,
          onboardingCompleted:
            Boolean(targetSettings?.onboardingCompleted) || Boolean(guestSettings.onboardingCompleted),
        });
        await db.settings.delete('guest_default');
      }
    }
  );
}
