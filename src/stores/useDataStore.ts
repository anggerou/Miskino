import { create } from 'zustand';
import { DEFAULT_CATEGORIES } from '../domain/categories';
import { generateId, makeInitials } from '../domain/money';
import type {
  AppSettings,
  Budget,
  Category,
  DebtRecord,
  ExportBundle,
  Person,
  ReceiptImage,
  SplitBill,
  Transaction,
  Wallet,
  WalletKind,
} from '../domain/types';
import { DEFAULT_SETTINGS } from '../data/repositories/interfaces';
import { ensureSeededDefaults, repositories, setActiveUserId } from '../data/repositories';
import { loadSampleData } from '../data/seed';
import { useUiStore } from './useUiStore';

interface DataState {
  initialized: boolean;
  loading: boolean;
  error: string | null;
  backend: 'supabase' | 'dexie';
  transactions: Transaction[];
  categories: Category[];
  budgets: Budget[];
  people: Person[];
  splitBills: SplitBill[];
  debts: DebtRecord[];
  settings: AppSettings;

  init: () => Promise<void>;
  initForUser: (userId: string, userName?: string, userEmail?: string) => Promise<void>;
  resetStore: () => void;
  refresh: () => Promise<void>;
  addTransaction: (tx: Transaction) => Promise<void>;
  addTransactions: (txs: Transaction[]) => Promise<void>;
  updateTransaction: (id: string, patch: Partial<Transaction>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  addCategory: (input: Pick<Category, 'name' | 'icon' | 'type'>) => Promise<Category>;
  upsertBudget: (budget: Budget) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;
  addPerson: (name: string) => Promise<Person>;
  saveSplitResult: (bill: SplitBill, tx: Transaction | null, debts: DebtRecord[]) => Promise<void>;
  markDebtPaid: (id: string, paid: boolean) => Promise<void>;
  saveReceiptImage: (img: ReceiptImage) => Promise<void>;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  addWallet: (input: { name: string; kind: WalletKind; balance: number; last4?: string }) => Promise<Wallet>;
  updateWallet: (
    id: string,
    patch: Partial<Pick<Wallet, 'name' | 'kind' | 'balance' | 'last4'>>
  ) => Promise<void>;
  deleteWallet: (id: string) => Promise<void>;
  exportBundle: () => Promise<ExportBundle>;
  importBundle: (bundle: ExportBundle) => Promise<void>;
  loadDemoData: () => Promise<void>;
  clearAllData: () => Promise<void>;
}

function sortTxs(rows: Transaction[]): Transaction[] {
  return [...rows].sort((a, b) =>
    a.date === b.date ? b.createdAt - a.createdAt : b.date.localeCompare(a.date)
  );
}

export const useDataStore = create<DataState>((set, get) => ({
  initialized: false,
  loading: false,
  error: null,
  backend: repositories.backend,
  transactions: [],
  categories: DEFAULT_CATEGORIES,
  budgets: [],
  people: [],
  splitBills: [],
  debts: [],
  settings: { ...DEFAULT_SETTINGS },

  async init() {
    if (get().initialized || get().loading) return;
    await get().initForUser('guest');
  },

  async initForUser(userId, userName, userEmail) {
    if (get().loading) return;
    set({ loading: true, error: null });
    try {
      setActiveUserId(userId);
      await ensureSeededDefaults(repositories, userName, userEmail);
      await get().refresh();
      const s = get().settings;
      if (s.darkMode) {
        useUiStore.getState().setTheme(s.darkMode);
      }
      set({ initialized: true, loading: false });
    } catch (err) {
      set({
        loading: false,
        initialized: true,
        error: err instanceof Error ? err.message : 'Failed to load data',
      });
    }
  },

  resetStore() {
    set({
      initialized: false,
      loading: false,
      error: null,
      transactions: [],
      categories: DEFAULT_CATEGORIES,
      budgets: [],
      people: [],
      splitBills: [],
      debts: [],
      settings: { ...DEFAULT_SETTINGS },
    });
  },

  async refresh() {
    const [transactions, categories, budgets, people, splitBills, debts, settings] =
      await Promise.all([
        repositories.transactions.listAll(),
        repositories.categories.listAll(),
        repositories.budgets.listAll(),
        repositories.people.listAll(),
        repositories.splitBills.listAll(),
        repositories.debts.listAll(),
        repositories.settings.get(),
      ]);
    set({
      transactions: sortTxs(transactions),
      categories: categories.length ? categories : DEFAULT_CATEGORIES,
      budgets,
      people,
      splitBills,
      debts,
      settings,
      backend: repositories.backend,
      error: null,
    });
  },

  async addTransaction(tx) {
    await repositories.transactions.save(tx);
    set((state) => ({ transactions: sortTxs([tx, ...state.transactions.filter((t) => t.id !== tx.id)]) }));
  },

  async addTransactions(txs) {
    await repositories.transactions.saveMany(txs);
    set((state) => {
      const ids = new Set(txs.map((t) => t.id));
      return { transactions: sortTxs([...txs, ...state.transactions.filter((t) => !ids.has(t.id))]) };
    });
  },

  async updateTransaction(id, patch) {
    await repositories.transactions.update(id, patch);
    set((state) => ({
      transactions: sortTxs(
        state.transactions.map((t) => (t.id === id ? { ...t, ...patch, updatedAt: Date.now() } : t))
      ),
    }));
  },

  async deleteTransaction(id) {
    await repositories.transactions.remove(id);
    set((state) => ({ transactions: state.transactions.filter((t) => t.id !== id) }));
  },

  async addCategory(input) {
    const existing = get().categories.filter((c) => c.type === input.type);
    const maxSort = existing.reduce((m, c) => Math.max(m, c.sortOrder), 0);
    const cat: Category = {
      id: generateId('cat'),
      name: input.name.trim(),
      icon: input.icon,
      type: input.type,
      page: input.type === 'expense' ? 2 : 1,
      sortOrder: maxSort + 1,
      isCustom: true,
      archived: false,
    };
    await repositories.categories.save(cat);
    set((state) => ({ categories: [...state.categories, cat] }));
    return cat;
  },

  async upsertBudget(budget) {
    await repositories.budgets.upsert(budget);
    set((state) => ({
      budgets: [...state.budgets.filter((b) => b.id !== budget.id), budget],
    }));
  },

  async deleteBudget(id) {
    await repositories.budgets.remove(id);
    set((state) => ({ budgets: state.budgets.filter((b) => b.id !== id) }));
  },

  async addPerson(name) {
    const clean = name.trim();
    const person: Person = {
      id: generateId('person'),
      name: clean,
      initials: makeInitials(clean),
      isMe: false,
      lastUsedAt: Date.now(),
    };
    await repositories.people.save(person);
    set((state) => ({ people: [...state.people, person] }));
    return person;
  },

  async saveSplitResult(bill, tx, debts) {
    if (tx) await repositories.transactions.save(tx);
    await repositories.splitBills.save(bill);
    if (debts.length) await repositories.debts.saveMany(debts);
    set((state) => ({
      splitBills: [bill, ...state.splitBills.filter((b) => b.id !== bill.id)],
      transactions: tx
        ? sortTxs([tx, ...state.transactions.filter((t) => t.id !== tx.id)])
        : state.transactions,
      debts: [...debts, ...state.debts],
    }));
  },

  async markDebtPaid(id, paid) {
    await repositories.debts.markPaid(id, paid);
    set((state) => ({
      debts: state.debts.map((d) =>
        d.id === id ? { ...d, status: paid ? 'paid' : 'pending', paidAt: paid ? Date.now() : undefined } : d
      ),
    }));
  },

  async saveReceiptImage(img) {
    await repositories.receiptImages.save(img);
  },

  async updateSettings(patch) {
    const next = await repositories.settings.patch(patch);
    set({ settings: next });
    if (patch.userName !== undefined) {
      const me = get().people.find((p) => p.isMe);
      const name = patch.userName.trim() || 'You';
      if (me) {
        const updatedMe: Person = { ...me, name, initials: makeInitials(name) };
        await repositories.people.save(updatedMe);
        set((state) => ({
          people: state.people.map((p) => (p.id === me.id ? updatedMe : p)),
        }));
      }
    }
    if (patch.darkMode) {
      useUiStore.getState().setTheme(patch.darkMode);
    }
  },

  async addWallet(input) {
    const now = Date.now();
    const wallet: Wallet = {
      id: generateId('wallet'),
      name: input.name.trim() || 'Wallet',
      kind: input.kind,
      balance: Math.round(input.balance) || 0,
      last4: input.last4?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    };
    await get().updateSettings({ wallets: [...(get().settings.wallets ?? []), wallet] });
    return wallet;
  },

  async updateWallet(id, patch) {
    const now = Date.now();
    const wallets = (get().settings.wallets ?? []).map((w) =>
      w.id === id ? { ...w, ...patch, updatedAt: now } : w
    );
    await get().updateSettings({ wallets });
  },

  async deleteWallet(id) {
    const wallets = (get().settings.wallets ?? []).filter((w) => w.id !== id);
    await get().updateSettings({ wallets });
  },

  exportBundle: () => repositories.exportAllJson(),

  async importBundle(bundle) {
    await repositories.importAllJson(bundle);
    await get().refresh();
  },

  async loadDemoData() {
    set({ loading: true });
    await loadSampleData(repositories);
    await get().refresh();
    set({ loading: false });
  },

  async clearAllData() {
    set({ loading: true });
    await repositories.clearAll();
    await ensureSeededDefaults(repositories);
    await get().refresh();
    set({ loading: false });
  },
}));
