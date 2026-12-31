import type { SupabaseClient } from '@supabase/supabase-js';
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
import { DEFAULT_SETTINGS, type AppRepositories } from '../interfaces';

/* eslint-disable @typescript-eslint/no-explicit-any */

function toTxRow(tx: Transaction) {
  return {
    id: tx.id,
    amount: Math.round(tx.amount),
    type: tx.type,
    category_id: tx.categoryId,
    merchant: tx.merchant ?? null,
    note: tx.note,
    date: tx.date,
    time: tx.time,
    source: tx.source,
    receipt_image_id: tx.receiptImageId ?? null,
    split_bill_id: tx.splitBillId ?? null,
    is_split_share: Boolean(tx.isSplitShare),
    original_bill_total: tx.originalBillTotal != null ? Math.round(tx.originalBillTotal) : null,
    line_items: tx.lineItems ?? null,
    created_at: tx.createdAt,
    updated_at: tx.updatedAt,
  };
}

function fromTxRow(r: any): Transaction {
  return {
    id: r.id,
    amount: Number(r.amount),
    type: r.type,
    categoryId: r.category_id,
    merchant: r.merchant ?? undefined,
    note: r.note ?? '',
    date: r.date,
    time: r.time ?? '00:00',
    source: r.source,
    receiptImageId: r.receipt_image_id ?? undefined,
    splitBillId: r.split_bill_id ?? undefined,
    isSplitShare: Boolean(r.is_split_share),
    originalBillTotal: r.original_bill_total != null ? Number(r.original_bill_total) : undefined,
    lineItems: r.line_items ?? undefined,
    createdAt: Number(r.created_at),
    updatedAt: Number(r.updated_at),
  };
}

function toCatRow(c: Category) {
  return {
    id: c.id,
    name: c.name,
    icon: c.icon,
    type: c.type,
    page: c.page,
    sort_order: c.sortOrder,
    is_custom: c.isCustom,
    archived: c.archived,
  };
}

function fromCatRow(r: any): Category {
  return {
    id: r.id,
    name: r.name,
    icon: r.icon,
    type: r.type,
    page: r.page,
    sortOrder: Number(r.sort_order),
    isCustom: Boolean(r.is_custom),
    archived: Boolean(r.archived),
  };
}

function toBudgetRow(b: Budget) {
  return {
    id: b.id,
    category_id: b.categoryId,
    month: b.month,
    limit_amount: Math.round(b.limitAmount),
    created_at: b.createdAt,
    updated_at: b.updatedAt,
  };
}

function fromBudgetRow(r: any): Budget {
  return {
    id: r.id,
    categoryId: r.category_id,
    month: r.month,
    limitAmount: Number(r.limit_amount),
    createdAt: Number(r.created_at),
    updatedAt: Number(r.updated_at),
  };
}

function toPersonRow(p: Person) {
  return {
    id: p.id,
    name: p.name,
    initials: p.initials,
    is_me: p.isMe,
    last_used_at: p.lastUsedAt,
  };
}

function fromPersonRow(r: any): Person {
  return {
    id: r.id,
    name: r.name,
    initials: r.initials,
    isMe: Boolean(r.is_me),
    lastUsedAt: Number(r.last_used_at),
  };
}

function toSplitRow(b: SplitBill) {
  return {
    id: b.id,
    merchant: b.merchant,
    date: b.date,
    receipt_image_id: b.receiptImageId ?? null,
    participant_ids: b.participantIds,
    items: b.items,
    assignments: b.assignments,
    tax_amount: Math.round(b.taxAmount),
    service_amount: Math.round(b.serviceAmount),
    discount_amount: Math.round(b.discountAmount),
    delivery_amount: Math.round(b.deliveryAmount),
    fee_split_mode: b.feeSplitMode,
    round_to_100: b.roundTo100,
    shares: b.shares,
    paid_by_person_id: b.paidByPersonId,
    record_mode: b.recordMode,
    manual_included_person_ids: b.manualIncludedPersonIds,
    track_debts: b.trackDebts,
    recorded_transaction_id: b.recordedTransactionId ?? null,
    created_at: b.createdAt,
  };
}

function fromSplitRow(r: any): SplitBill {
  return {
    id: r.id,
    merchant: r.merchant ?? '',
    date: r.date,
    receiptImageId: r.receipt_image_id ?? undefined,
    participantIds: r.participant_ids ?? [],
    items: r.items ?? [],
    assignments: r.assignments ?? [],
    taxAmount: Number(r.tax_amount ?? 0),
    serviceAmount: Number(r.service_amount ?? 0),
    discountAmount: Number(r.discount_amount ?? 0),
    deliveryAmount: Number(r.delivery_amount ?? 0),
    feeSplitMode: r.fee_split_mode,
    roundTo100: Boolean(r.round_to_100),
    shares: r.shares ?? [],
    paidByPersonId: r.paid_by_person_id,
    recordMode: r.record_mode,
    manualIncludedPersonIds: r.manual_included_person_ids ?? [],
    trackDebts: Boolean(r.track_debts),
    recordedTransactionId: r.recorded_transaction_id ?? undefined,
    createdAt: Number(r.created_at),
  };
}

function toDebtRow(d: DebtRecord) {
  return {
    id: d.id,
    split_bill_id: d.splitBillId,
    person_id: d.personId,
    direction: d.direction,
    amount: Math.round(d.amount),
    merchant: d.merchant,
    date: d.date,
    status: d.status,
    paid_at: d.paidAt ?? null,
    created_at: d.createdAt,
  };
}

function fromDebtRow(r: any): DebtRecord {
  return {
    id: r.id,
    splitBillId: r.split_bill_id,
    personId: r.person_id,
    direction: r.direction,
    amount: Number(r.amount),
    merchant: r.merchant ?? '',
    date: r.date,
    status: r.status,
    paidAt: r.paid_at != null ? Number(r.paid_at) : undefined,
    createdAt: Number(r.created_at),
  };
}

function toSettingsRow(s: AppSettings) {
  return {
    id: 'default',
    user_name: s.userName,
    user_email: s.userEmail,
    currency: s.currency,
    starting_balance: Math.round(s.startingBalance),
    onboarding_completed: s.onboardingCompleted,
    dark_mode: s.darkMode,
    daily_reminder_enabled: s.dailyReminderEnabled,
    daily_reminder_time: s.dailyReminderTime,
    voice_language: s.voiceLanguage,
    hide_balances: Boolean(s.hideBalances),
    wallets: s.wallets ?? [],
  };
}

function fromSettingsRow(r: any): AppSettings {
  return {
    id: 'default',
    userName: r.user_name ?? '',
    userEmail: r.user_email ?? '',
    currency: 'IDR',
    startingBalance: Number(r.starting_balance ?? 0),
    onboardingCompleted: Boolean(r.onboarding_completed),
    darkMode: r.dark_mode ?? 'light',
    dailyReminderEnabled: Boolean(r.daily_reminder_enabled),
    dailyReminderTime: r.daily_reminder_time ?? '20:00',
    voiceLanguage: r.voice_language ?? 'id-ID',
    hideBalances: Boolean(r.hide_balances),
    wallets: Array.isArray(r.wallets) ? r.wallets : [],
  };
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}

export function createSupabaseRepositories(client: SupabaseClient): AppRepositories {
  const check = (error: { message: string } | null) => {
    if (error) throw new Error(`Supabase error: ${error.message}`);
  };

  const repos: AppRepositories = {
    backend: 'supabase',

    transactions: {
      async listAll() {
        const { data, error } = await client
          .from('transactions')
          .select('*')
          .order('date', { ascending: false })
          .order('created_at', { ascending: false });
        check(error);
        return (data ?? []).map(fromTxRow);
      },
      async listByMonth(monthIso: string) {
        const { data, error } = await client
          .from('transactions')
          .select('*')
          .like('date', `${monthIso}-%`)
          .order('date', { ascending: false })
          .order('created_at', { ascending: false });
        check(error);
        return (data ?? []).map(fromTxRow);
      },
      async getById(id: string) {
        const { data, error } = await client
          .from('transactions')
          .select('*')
          .eq('id', id)
          .maybeSingle();
        check(error);
        return data ? fromTxRow(data) : undefined;
      },
      async save(tx: Transaction) {
        const { error } = await client.from('transactions').upsert(toTxRow(tx));
        check(error);
      },
      async saveMany(txs: Transaction[]) {
        if (!txs.length) return;
        const { error } = await client.from('transactions').upsert(txs.map(toTxRow));
        check(error);
      },
      async update(id: string, patch: Partial<Transaction>) {
        const existing = await repos.transactions.getById(id);
        if (!existing) return;
        const merged: Transaction = { ...existing, ...patch, updatedAt: Date.now() };
        const { error } = await client.from('transactions').upsert(toTxRow(merged));
        check(error);
      },
      async remove(id: string) {
        const { error } = await client.from('transactions').delete().eq('id', id);
        check(error);
      },
    },

    categories: {
      async listAll(type?: TransactionType) {
        let q = client.from('categories').select('*').eq('archived', false);
        if (type) q = q.eq('type', type);
        const { data, error } = await q.order('sort_order', { ascending: true });
        check(error);
        return (data ?? []).map(fromCatRow);
      },
      async save(category: Category) {
        const { error } = await client.from('categories').upsert(toCatRow(category));
        check(error);
      },
      async saveMany(categories: Category[]) {
        if (!categories.length) return;
        const { error } = await client.from('categories').upsert(categories.map(toCatRow));
        check(error);
      },
      async remove(id: string) {
        const { error } = await client.from('categories').delete().eq('id', id);
        check(error);
      },
    },

    budgets: {
      async listByMonth(monthIso: string) {
        const { data, error } = await client.from('budgets').select('*').eq('month', monthIso);
        check(error);
        return (data ?? []).map(fromBudgetRow);
      },
      async listAll() {
        const { data, error } = await client.from('budgets').select('*');
        check(error);
        return (data ?? []).map(fromBudgetRow);
      },
      async upsert(budget: Budget) {
        const { error } = await client.from('budgets').upsert(toBudgetRow(budget));
        check(error);
      },
      async remove(id: string) {
        const { error } = await client.from('budgets').delete().eq('id', id);
        check(error);
      },
    },

    people: {
      async listAll() {
        const { data, error } = await client
          .from('people')
          .select('*')
          .order('is_me', { ascending: false })
          .order('last_used_at', { ascending: false });
        check(error);
        return (data ?? []).map(fromPersonRow);
      },
      async getMe() {
        const { data, error } = await client.from('people').select('*').eq('is_me', true).limit(1).maybeSingle();
        check(error);
        return data ? fromPersonRow(data) : undefined;
      },
      async save(person: Person) {
        const { error } = await client.from('people').upsert(toPersonRow(person));
        check(error);
      },
      async saveMany(people: Person[]) {
        if (!people.length) return;
        const { error } = await client.from('people').upsert(people.map(toPersonRow));
        check(error);
      },
      async remove(id: string) {
        const { error } = await client.from('people').delete().eq('id', id);
        check(error);
      },
    },

    splitBills: {
      async listAll() {
        const { data, error } = await client
          .from('split_bills')
          .select('*')
          .order('created_at', { ascending: false });
        check(error);
        return (data ?? []).map(fromSplitRow);
      },
      async getById(id: string) {
        const { data, error } = await client
          .from('split_bills')
          .select('*')
          .eq('id', id)
          .maybeSingle();
        check(error);
        return data ? fromSplitRow(data) : undefined;
      },
      async save(bill: SplitBill) {
        const { error } = await client.from('split_bills').upsert(toSplitRow(bill));
        check(error);
      },
      async remove(id: string) {
        const { error } = await client.from('split_bills').delete().eq('id', id);
        check(error);
      },
    },

    debts: {
      async listAll(direction?: DebtDirection) {
        let q = client.from('debts').select('*');
        if (direction) q = q.eq('direction', direction);
        const { data, error } = await q.order('created_at', { ascending: false });
        check(error);
        const rows = (data ?? []).map(fromDebtRow);
        return rows.sort((a, b) => (a.status === b.status ? b.createdAt - a.createdAt : a.status === 'pending' ? -1 : 1));
      },
      async listBySplitBill(splitBillId: string) {
        const { data, error } = await client.from('debts').select('*').eq('split_bill_id', splitBillId);
        check(error);
        return (data ?? []).map(fromDebtRow);
      },
      async save(debt: DebtRecord) {
        const { error } = await client.from('debts').upsert(toDebtRow(debt));
        check(error);
      },
      async saveMany(debts: DebtRecord[]) {
        if (!debts.length) return;
        const { error } = await client.from('debts').upsert(debts.map(toDebtRow));
        check(error);
      },
      async markPaid(id: string, paid: boolean) {
        const { error } = await client
          .from('debts')
          .update({ status: paid ? 'paid' : 'pending', paid_at: paid ? Date.now() : null })
          .eq('id', id);
        check(error);
      },
      async remove(id: string) {
        const { error } = await client.from('debts').delete().eq('id', id);
        check(error);
      },
    },

    receiptImages: {
      async getById(id: string) {
        const { data, error } = await client
          .from('receipt_images')
          .select('*')
          .eq('id', id)
          .maybeSingle();
        check(error);
        if (!data) return undefined;

        let blob: Blob;
        if (data.storage_path) {
          const dl = await client.storage.from('receipts').download(data.storage_path);
          if (!dl.error && dl.data) {
            blob = dl.data;
          } else if (data.data_url) {
            blob = await dataUrlToBlob(data.data_url);
          } else {
            return undefined;
          }
        } else if (data.data_url) {
          blob = await dataUrlToBlob(data.data_url);
        } else {
          return undefined;
        }

        return {
          id: data.id,
          blob,
          mimeType: data.mime_type,
          width: Number(data.width ?? 0),
          height: Number(data.height ?? 0),
          sizeBytes: Number(data.size_bytes ?? blob.size),
          createdAt: Number(data.created_at),
        };
      },
      async save(image: ReceiptImage) {
        const path = `${image.id}.jpg`;
        let storagePath: string | null = null;
        let dataUrl: string | null = null;

        const upload = await client.storage
          .from('receipts')
          .upload(path, image.blob, { contentType: image.mimeType, upsert: true });

        if (!upload.error) {
          storagePath = path;
        } else {
          dataUrl = await blobToDataUrl(image.blob);
        }

        const { error } = await client.from('receipt_images').upsert({
          id: image.id,
          storage_path: storagePath,
          data_url: dataUrl,
          mime_type: image.mimeType,
          width: image.width,
          height: image.height,
          size_bytes: image.sizeBytes,
          created_at: image.createdAt,
        });
        check(error);
      },
      async remove(id: string) {
        const { data } = await client
          .from('receipt_images')
          .select('storage_path')
          .eq('id', id)
          .maybeSingle();
        if (data?.storage_path) {
          await client.storage.from('receipts').remove([data.storage_path]);
        }
        const { error } = await client.from('receipt_images').delete().eq('id', id);
        check(error);
      },
    },

    settings: {
      async get() {
        const { data, error } = await client
          .from('app_settings')
          .select('*')
          .eq('id', 'default')
          .maybeSingle();
        check(error);
        return data ? fromSettingsRow(data) : { ...DEFAULT_SETTINGS };
      },
      async save(settings: AppSettings) {
        const { error } = await client.from('app_settings').upsert(toSettingsRow(settings));
        check(error);
      },
      async patch(partial: Partial<AppSettings>) {
        const current = await repos.settings.get();
        const next: AppSettings = { ...current, ...partial, id: 'default' };
        await repos.settings.save(next);
        return next;
      },
    },

    async clearAll() {
      await client.from('debts').delete().neq('id', '');
      await client.from('split_bills').delete().neq('id', '');
      await client.from('transactions').delete().neq('id', '');
      await client.from('budgets').delete().neq('id', '');
      await client.from('receipt_images').delete().neq('id', '');
      await client.from('people').delete().neq('id', '');
      await client.from('categories').delete().neq('id', '');
      await client.from('app_settings').delete().neq('id', '');
    },

    async exportAllJson(): Promise<ExportBundle> {
      const [transactions, categories, budgets, people, splitBills, debts, settings] =
        await Promise.all([
          repos.transactions.listAll(),
          repos.categories.listAll(),
          repos.budgets.listAll(),
          repos.people.listAll(),
          repos.splitBills.listAll(),
          repos.debts.listAll(),
          repos.settings.get(),
        ]);
      return {
        version: 1,
        exportedAt: new Date().toISOString(),
        app: 'Miskino',
        data: { transactions, categories, budgets, people, splitBills, debts, settings },
      };
    },

    async importAllJson(bundle: ExportBundle) {
      if (bundle.data.categories?.length) await repos.categories.saveMany(bundle.data.categories);
      if (bundle.data.people?.length) await repos.people.saveMany(bundle.data.people);
      if (bundle.data.transactions?.length) await repos.transactions.saveMany(bundle.data.transactions);
      if (bundle.data.budgets?.length) {
        for (const b of bundle.data.budgets) await repos.budgets.upsert(b);
      }
      if (bundle.data.splitBills?.length) {
        for (const s of bundle.data.splitBills) await repos.splitBills.save(s);
      }
      if (bundle.data.debts?.length) await repos.debts.saveMany(bundle.data.debts);
      if (bundle.data.settings) await repos.settings.save(bundle.data.settings);
    },
  };

  return repos;
}
