import Dexie, { type Table } from 'dexie';
import type {
  AppSettings,
  AuthSession,
  Budget,
  Category,
  DebtRecord,
  LocalUser,
  Person,
  ReceiptImage,
  SplitBill,
  Transaction,
} from '../domain/types';

export class MiskinoDB extends Dexie {
  transactions!: Table<Transaction, string>;
  categories!: Table<Category, string>;
  budgets!: Table<Budget, string>;
  people!: Table<Person, string>;
  splitBills!: Table<SplitBill, string>;
  debts!: Table<DebtRecord, string>;
  receiptImages!: Table<ReceiptImage, string>;
  settings!: Table<AppSettings, string>;
  users!: Table<LocalUser, string>;
  authSessions!: Table<AuthSession, string>;

  constructor(dbName = 'miskino_db') {
    super(dbName);
    this.version(1).stores({
      transactions: 'id, date, type, categoryId, source, splitBillId, receiptImageId, createdAt',
      categories: 'id, type, page, sortOrder, archived',
      budgets: 'id, month, categoryId',
      people: 'id, isMe, lastUsedAt',
      splitBills: 'id, date, createdAt',
      debts: 'id, splitBillId, personId, direction, status, date',
      receiptImages: 'id, createdAt',
      settings: 'id',
    });

    this.version(2)
      .stores({
        transactions:
          'id, userId, date, type, categoryId, source, splitBillId, receiptImageId, createdAt',
        categories: 'id, userId, type, page, sortOrder, archived',
        budgets: 'id, userId, month, categoryId',
        people: 'id, userId, isMe, lastUsedAt',
        splitBills: 'id, userId, date, createdAt',
        debts: 'id, userId, splitBillId, personId, direction, status, date',
        receiptImages: 'id, userId, createdAt',
        settings: 'id, userId',
        users: 'id, &email, createdAt',
        authSessions: 'id, userId',
      })
      .upgrade(async (tx) => {
        const assignGuest = async (tableName: string) => {
          await tx
            .table(tableName)
            .toCollection()
            .modify((row: { userId?: string }) => {
              if (!row.userId) row.userId = 'guest';
            });
        };

        await Promise.all([
          assignGuest('transactions'),
          assignGuest('categories'),
          assignGuest('budgets'),
          assignGuest('people'),
          assignGuest('splitBills'),
          assignGuest('debts'),
          assignGuest('receiptImages'),
        ]);

        // Re-key legacy 'default' settings row to 'guest_default' so each user has isolated settings
        const oldSettings = await tx.table('settings').get('default');
        if (oldSettings) {
          await tx.table('settings').put({
            ...oldSettings,
            id: 'guest_default',
            userId: 'guest',
          });
          await tx.table('settings').delete('default');
        }
      });
  }
}

export const db = new MiskinoDB();
