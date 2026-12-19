import type { Category, ExportBundle, Transaction } from './types';

function csvEscape(value: string | number | boolean | undefined): string {
  const s = String(value ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function transactionsToCsv(transactions: Transaction[], categories: Category[]): string {
  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const header = 'Date,Time,Type,Category,Merchant,Note,Amount_IDR,Source,Is_Split_Share';
  const rows = transactions.map((tx) =>
    [
      tx.date,
      tx.time,
      tx.type,
      catMap.get(tx.categoryId) ?? tx.categoryId,
      tx.merchant ?? '',
      tx.note,
      tx.amount,
      tx.source,
      tx.isSplitShare ? 'true' : 'false',
    ]
      .map(csvEscape)
      .join(',')
  );
  return [header, ...rows].join('\n');
}

export function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseImportJson(raw: string): ExportBundle {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('Invalid JSON file');
  }
  if (!parsed || typeof parsed !== 'object' || !('data' in parsed)) {
    throw new Error('File is not a valid Miskino backup');
  }
  const bundle = parsed as Partial<ExportBundle>;
  if (!bundle.data || !Array.isArray(bundle.data.transactions)) {
    throw new Error('Backup is missing transactions list');
  }
  return {
    version: bundle.version ?? 1,
    exportedAt: bundle.exportedAt ?? new Date().toISOString(),
    app: 'Miskino',
    data: {
      transactions: bundle.data.transactions ?? [],
      categories: bundle.data.categories ?? [],
      budgets: bundle.data.budgets ?? [],
      people: bundle.data.people ?? [],
      splitBills: bundle.data.splitBills ?? [],
      debts: bundle.data.debts ?? [],
      settings: bundle.data.settings ?? null,
    },
  };
}
