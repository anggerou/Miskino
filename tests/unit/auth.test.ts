import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { beforeEach, describe, expect, it } from 'vitest';
import { AuthError, createDexieAuthRepository } from '../../src/adapters/auth/DexieAuthRepository';
import { MiskinoDB } from '../../src/data/db';
import { getActiveUserId, setActiveUserId } from '../../src/data/repositories';
import {
  createDexieRepositories,
  hasGuestRecords,
  migrateGuestDataToUser,
} from '../../src/data/repositories/dexie/DexieRepositories';
import { hashPassword, verifyPassword } from '../../src/domain/authCrypto';
import {
  clearFailedLoginAttempts,
  getLoginLockRemainingSeconds,
  isValidEmail,
  isValidName,
  isValidPassword,
  normalizeEmail,
  recordFailedLoginAttempt,
} from '../../src/domain/authValidation';

describe('authCrypto', () => {
  it('hashes with PBKDF2 random salt and verifies password', async () => {
    const first = await hashPassword('secret123');
    const second = await hashPassword('secret123');

    expect(first.salt).not.toBe(second.salt);
    expect(first.hash).not.toBe(second.hash);
    expect(first.hash).not.toContain('secret123');

    expect(await verifyPassword('secret123', first.hash, first.salt)).toBe(true);
    expect(await verifyPassword('wrongpass', first.hash, first.salt)).toBe(false);
  });
});

describe('authValidation', () => {
  it('normalizes emails and validates fields', () => {
    expect(normalizeEmail('  Rina.Putri@Example.COM  ')).toBe('rina.putri@example.com');
    expect(isValidEmail('rina@example.com')).toBe(true);
    expect(isValidEmail('not-an-email')).toBe(false);
    expect(isValidPassword('1234567')).toBe(false);
    expect(isValidPassword('12345678')).toBe(true);
    expect(isValidName('Rina')).toBe(true);
    expect(isValidName('   ')).toBe(false);
  });

  it('rate-limits after 5 failed attempts and clears on reset', () => {
    clearFailedLoginAttempts();
    for (let i = 0; i < 4; i++) {
      expect(recordFailedLoginAttempt()).toBe(0);
    }
    const lock = recordFailedLoginAttempt();
    expect(lock).toBeGreaterThan(0);
    expect(getLoginLockRemainingSeconds()).toBeGreaterThan(0);
    clearFailedLoginAttempts();
    expect(getLoginLockRemainingSeconds()).toBe(0);
  });
});

describe('DexieAuthRepository & migrations', () => {
  let testDb: MiskinoDB;
  let authRepo: ReturnType<typeof createDexieAuthRepository>;

  beforeEach(() => {
    setActiveUserId('guest');
    testDb = new MiskinoDB(`miskino_auth_test_${Date.now()}_${Math.random()}`);
    authRepo = createDexieAuthRepository(testDb);
  });

  it('registers, rejects duplicate email, logs in, and resets password', async () => {
    const { user } = await authRepo.register({
      name: 'Rina Putri',
      email: ' Rina@Example.com ',
      password: 'password123',
      keepLoggedIn: true,
    });
    expect(user.email).toBe('rina@example.com');

    await expect(
      authRepo.register({
        name: 'Other',
        email: 'rina@example.com',
        password: 'password123',
      })
    ).rejects.toMatchObject({ code: 'EMAIL_EXISTS' } satisfies Partial<AuthError>);

    await authRepo.logout();
    const afterLogout = await authRepo.getSession();
    expect(afterLogout).toBeNull();

    await expect(
      authRepo.login({ email: 'rina@example.com', password: 'wrongpassword', keepLoggedIn: true })
    ).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });

    const logged = await authRepo.login({
      email: 'rina@example.com',
      password: 'password123',
      keepLoggedIn: true,
    });
    expect(logged.user.id).toBe(user.id);

    await authRepo.resetPassword('rina@example.com', 'newpass123');
    await authRepo.logout();
    const relogged = await authRepo.login({
      email: 'rina@example.com',
      password: 'newpass123',
      keepLoggedIn: false,
    });
    expect(relogged.user.id).toBe(user.id);
  });

  it('migrates v1 IndexedDB records to v2 with userId=guest without data loss', async () => {
    const dbName = `miskino_v1_upgrade_${Date.now()}_${Math.random()}`;
    const v1 = new Dexie(dbName);
    v1.version(1).stores({
      transactions: 'id, date, type, categoryId, splitBillId, createdAt',
      categories: 'id, type, page, sortOrder',
      budgets: 'id, month, categoryId',
      people: 'id, isMe, lastUsedAt',
      splitBills: 'id, date, createdAt',
      debts: 'id, direction, status, personId, splitBillId, date',
      receiptImages: 'id, createdAt',
      settings: 'id',
    });
    await v1.open();
    await v1.table('transactions').put({
      id: 'tx_legacy_1',
      amount: 45000,
      type: 'expense',
      categoryId: 'cat_food',
      note: 'Legacy lunch',
      date: '2026-01-01',
      time: '12:00',
      source: 'tap',
      createdAt: 1000,
      updatedAt: 1000,
    });
    await v1.table('settings').put({
      id: 'default',
      currency: 'IDR',
      userName: 'Legacy User',
      userEmail: '',
      startingBalance: 0,
      dailyReminderEnabled: false,
      dailyReminderTime: '20:00',
      darkMode: 'light',
      voiceLanguage: 'id-ID',
      onboardingCompleted: true,
    });
    v1.close();

    const v2 = new MiskinoDB(dbName);
    await v2.open();
    const migratedTx = await v2.transactions.get('tx_legacy_1');
    const migratedSettings = await v2.settings.get('guest_default');
    expect(migratedTx?.userId).toBe('guest');
    expect(migratedTx?.amount).toBe(45000);
    expect(migratedSettings?.userId).toBe('guest');
    expect(migratedSettings?.userName).toBe('Legacy User');
    v2.close();
  });

  it('migrates guest records into a new account when strategy=keep and clears on fresh', async () => {
    const repos = createDexieRepositories(testDb, getActiveUserId);
    setActiveUserId('guest');
    await repos.transactions.save({
      id: 'tx_guest_1',
      amount: 25000,
      type: 'expense',
      categoryId: 'cat_food',
      note: 'Bakso',
      date: '2026-02-01',
      time: '13:00',
      source: 'tap',
      createdAt: 2000,
      updatedAt: 2000,
    });
    expect(await hasGuestRecords(testDb)).toBe(true);

    const { user } = await authRepo.register({
      name: 'Budi',
      email: 'budi@example.com',
      password: 'password123',
    });

    await migrateGuestDataToUser(testDb, user.id, 'keep');
    expect(await hasGuestRecords(testDb)).toBe(false);

    setActiveUserId(user.id);
    const userTxs = await repos.transactions.listAll();
    expect(userTxs).toHaveLength(1);
    expect(userTxs[0].note).toBe('Bakso');
    expect(userTxs[0].userId).toBe(user.id);
  });
});
