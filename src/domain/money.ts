/**
 * Pure integer Rupiah utilities. No floating-point money values are stored.
 */

export function ensureIntRp(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value);
}

export function formatRp(amount: number): string {
  const intVal = ensureIntRp(Math.abs(amount));
  const formatted = intVal.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `Rp\u00A0${formatted}`;
}

export function formatSignedRp(amount: number, type: 'income' | 'expense' | 'neutral'): string {
  const prefix = type === 'income' ? '+' : type === 'expense' ? '-' : amount < 0 ? '-' : '';
  return `${prefix}${formatRp(amount)}`;
}

export function parseRpInput(raw: string): number {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return 0;
  const parsed = Number.parseInt(digits, 10);
  if (!Number.isSafeInteger(parsed) || parsed < 0) return 0;
  return parsed;
}

export function roundToNearest100(amount: number): number {
  return Math.round(ensureIntRp(amount) / 100) * 100;
}

export function makeInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return 'YO';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
