import type { IconName } from '../components/ui/Icon';

export type StorageBackendType = 'supabase' | 'dexie';
export type TransactionType = 'expense' | 'income';
export type TransactionSource = 'tap' | 'voice' | 'scan' | 'split';
export type FeeSplitMode = 'proportional' | 'equal';
export type SplitRecordMode = 'my_share' | 'full_amount' | 'manual';
export type DebtDirection = 'owed_to_me' | 'i_owe';
export type DebtStatus = 'pending' | 'paid';
export type ThemePreference = 'light' | 'dark' | 'system';
export type VoiceLanguage = 'id-ID' | 'en-US';

export interface ReceiptLineItem {
  id: string;
  name: string;
  qty: number;
  unitPrice: number; // Integer Rp
  lineTotal: number; // Integer Rp (qty * unitPrice)
  categoryId?: string;
  uncertain?: boolean;
}

export interface Transaction {
  id: string;
  userId?: string;
  amount: number; // Integer Rp >= 0
  type: TransactionType;
  categoryId: string;
  merchant?: string;
  note: string;
  date: string; // 'YYYY-MM-DD'
  time: string; // 'HH:mm'
  source: TransactionSource;
  receiptImageId?: string;
  splitBillId?: string;
  isSplitShare?: boolean;
  originalBillTotal?: number; // Integer Rp
  lineItems?: ReceiptLineItem[];
  createdAt: number;
  updatedAt: number;
}

export interface Category {
  id: string;
  userId?: string;
  name: string;
  icon: IconName;
  type: TransactionType;
  page: 1 | 2;
  sortOrder: number;
  isCustom: boolean;
  archived: boolean;
}

export interface Budget {
  id: string; // `${month}_${categoryId}`
  userId?: string;
  categoryId: string;
  month: string; // 'YYYY-MM'
  limitAmount: number; // Integer Rp
  createdAt: number;
  updatedAt: number;
}

export interface Person {
  id: string;
  userId?: string;
  name: string;
  initials: string; // Max 2 chars
  isMe: boolean;
  lastUsedAt: number;
}

export interface SplitAssignment {
  itemId: string;
  mode: 'qty' | 'equal' | 'amount' | 'percent';
  /**
   * - qty: integer item count assigned per personId (sum === item.qty)
   * - equal: 1 for each person sharing the item
   * - amount: integer Rp assigned per personId (sum === item.lineTotal)
   * - percent: integer percentage (0..100) or basis points per personId
   */
  byPerson: Record<string, number>;
}

export interface SplitPersonShare {
  personId: string;
  itemsSubtotal: number; // Integer Rp
  feeAdjustment: number; // Integer Rp (tax + service + delivery - discount)
  roundingAdjustment: number; // Integer Rp from nearest Rp 100 rounding
  total: number; // Integer Rp
}

export interface SplitBill {
  id: string;
  userId?: string;
  merchant: string;
  date: string; // 'YYYY-MM-DD'
  receiptImageId?: string;
  participantIds: string[];
  items: ReceiptLineItem[];
  assignments: SplitAssignment[];
  taxAmount: number; // Integer Rp >= 0
  serviceAmount: number; // Integer Rp >= 0
  discountAmount: number; // Integer Rp >= 0 (subtracted)
  deliveryAmount: number; // Integer Rp >= 0
  feeSplitMode: FeeSplitMode;
  roundTo100: boolean;
  shares: SplitPersonShare[];
  paidByPersonId: string;
  recordMode: SplitRecordMode;
  manualIncludedPersonIds: string[];
  trackDebts: boolean;
  recordedTransactionId?: string;
  createdAt: number;
}

/**
 * Receivables and payables live strictly outside Transaction rows
 * so they never inflate personal expense/budget/insight statistics.
 */
export interface DebtRecord {
  id: string;
  userId?: string;
  splitBillId: string;
  personId: string;
  direction: DebtDirection;
  amount: number; // Integer Rp > 0
  merchant: string;
  date: string; // 'YYYY-MM-DD'
  status: DebtStatus;
  paidAt?: number;
  createdAt: number;
}

export interface ReceiptImage {
  id: string;
  userId?: string;
  blob: Blob;
  mimeType: string;
  width: number;
  height: number;
  sizeBytes: number;
  createdAt: number;
}

export type WalletKind = 'cash' | 'bank' | 'ewallet' | 'card' | 'other';

export interface Wallet {
  id: string;
  userId?: string;
  name: string;
  kind: WalletKind;
  balance: number; // Integer Rp (current nominal saldo, may be negative for credit cards)
  last4?: string; // Optional last 4 digits for cards/bank accounts
  createdAt: number;
  updatedAt: number;
}

export interface AppSettings {
  id: string; // 'default' or `${userId}_default`
  userId?: string;
  userName: string;
  userEmail: string;
  currency: 'IDR';
  startingBalance: number; // Integer Rp
  onboardingCompleted: boolean;
  darkMode: ThemePreference;
  dailyReminderEnabled: boolean;
  dailyReminderTime: string; // 'HH:mm'
  voiceLanguage: VoiceLanguage;
  /** When true, balance amounts are masked across the dashboard. */
  hideBalances: boolean;
  /** Multiple wallets / bank accounts / cards shown as a stacked deck on the home screen. */
  wallets: Wallet[];
}

export interface ExportBundle {
  version: number;
  exportedAt: string;
  app: 'Miskino';
  data: {
    transactions: Transaction[];
    categories: Category[];
    budgets: Budget[];
    people: Person[];
    splitBills: SplitBill[];
    debts: DebtRecord[];
    settings: AppSettings | null;
  };
}

export interface LocalUser {
  id: string;
  name: string;
  email: string; // normalized lowercase
  passwordHash: string;
  passwordSalt: string;
  webauthnCredentialId?: string;
  createdAt: number;
  updatedAt: number;
}

export type AuthMode = 'account' | 'guest';

export interface AuthSession {
  id: 'current';
  userId: string; // user.id or 'guest'
  mode: AuthMode;
  keepLoggedIn: boolean;
  createdAt: number;
}

export interface LastAuthHint {
  userId: string;
  name: string;
  email: string;
  hasFaceId: boolean;
}
