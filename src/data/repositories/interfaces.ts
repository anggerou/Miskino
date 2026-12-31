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
  StorageBackendType,
  Transaction,
  TransactionType,
} from '../../domain/types';

export interface TransactionRepository {
  listAll(): Promise<Transaction[]>;
  listByMonth(monthIso: string): Promise<Transaction[]>;
  getById(id: string): Promise<Transaction | undefined>;
  save(tx: Transaction): Promise<void>;
  saveMany(txs: Transaction[]): Promise<void>;
  update(id: string, patch: Partial<Transaction>): Promise<void>;
  remove(id: string): Promise<void>;
}

export interface CategoryRepository {
  listAll(type?: TransactionType): Promise<Category[]>;
  save(category: Category): Promise<void>;
  saveMany(categories: Category[]): Promise<void>;
  remove(id: string): Promise<void>;
}

export interface BudgetRepository {
  listByMonth(monthIso: string): Promise<Budget[]>;
  listAll(): Promise<Budget[]>;
  upsert(budget: Budget): Promise<void>;
  remove(id: string): Promise<void>;
}

export interface PersonRepository {
  listAll(): Promise<Person[]>;
  getMe(): Promise<Person | undefined>;
  save(person: Person): Promise<void>;
  saveMany(people: Person[]): Promise<void>;
  remove(id: string): Promise<void>;
}

export interface SplitBillRepository {
  listAll(): Promise<SplitBill[]>;
  getById(id: string): Promise<SplitBill | undefined>;
  save(bill: SplitBill): Promise<void>;
  remove(id: string): Promise<void>;
}

export interface DebtRepository {
  listAll(direction?: DebtDirection): Promise<DebtRecord[]>;
  listBySplitBill(splitBillId: string): Promise<DebtRecord[]>;
  save(debt: DebtRecord): Promise<void>;
  saveMany(debts: DebtRecord[]): Promise<void>;
  markPaid(id: string, paid: boolean): Promise<void>;
  remove(id: string): Promise<void>;
}

export interface ReceiptImageRepository {
  getById(id: string): Promise<ReceiptImage | undefined>;
  save(image: ReceiptImage): Promise<void>;
  remove(id: string): Promise<void>;
}

export interface SettingsRepository {
  get(): Promise<AppSettings>;
  save(settings: AppSettings): Promise<void>;
  patch(partial: Partial<AppSettings>): Promise<AppSettings>;
}

export interface AppRepositories {
  backend: StorageBackendType;
  transactions: TransactionRepository;
  categories: CategoryRepository;
  budgets: BudgetRepository;
  people: PersonRepository;
  splitBills: SplitBillRepository;
  debts: DebtRepository;
  receiptImages: ReceiptImageRepository;
  settings: SettingsRepository;
  clearAll(): Promise<void>;
  exportAllJson(): Promise<ExportBundle>;
  importAllJson(bundle: ExportBundle): Promise<void>;
}

export const DEFAULT_SETTINGS: AppSettings = {
  id: 'default',
  userName: '',
  userEmail: '',
  currency: 'IDR',
  startingBalance: 0,
  onboardingCompleted: false,
  darkMode: 'light',
  dailyReminderEnabled: false,
  dailyReminderTime: '20:00',
  voiceLanguage: 'id-ID',
  hideBalances: false,
  wallets: [],
};
