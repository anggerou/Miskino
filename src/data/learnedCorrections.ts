export interface LearnedCorrectionsData {
  merchantAliases: Record<string, string>; // normalized raw -> corrected merchant
  itemCategories: Record<string, string>; // normalized item name -> categoryId
}

function storageKey(userId: string): string {
  return `miskino.learned_corrections.${userId || 'guest'}`;
}

export function getLearnedCorrections(userId = 'guest'): LearnedCorrectionsData {
  const empty: LearnedCorrectionsData = { merchantAliases: {}, itemCategories: {} };
  if (typeof window === 'undefined') return empty;
  try {
    const raw = window.localStorage.getItem(storageKey(userId));
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<LearnedCorrectionsData>;
    return {
      merchantAliases: parsed.merchantAliases ?? {},
      itemCategories: parsed.itemCategories ?? {},
    };
  } catch {
    return empty;
  }
}

export function recordCorrection(
  userId: string,
  patch: { rawMerchant?: string; correctedMerchant?: string; itemName?: string; categoryId?: string }
): void {
  if (typeof window === 'undefined') return;
  const data = getLearnedCorrections(userId);
  if (patch.rawMerchant && patch.correctedMerchant) {
    data.merchantAliases[patch.rawMerchant.trim().toLowerCase()] = patch.correctedMerchant.trim();
  }
  if (patch.itemName && patch.categoryId) {
    data.itemCategories[patch.itemName.trim().toLowerCase()] = patch.categoryId;
  }
  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

export function applyLearnedMerchant(rawMerchant: string, userId = 'guest'): string {
  const key = rawMerchant.trim().toLowerCase();
  const data = getLearnedCorrections(userId);
  return data.merchantAliases[key] ?? rawMerchant;
}

export function applyLearnedCategory(itemName: string, userId = 'guest'): string | undefined {
  const key = itemName.trim().toLowerCase();
  const data = getLearnedCorrections(userId);
  return data.itemCategories[key];
}

export function resetLearnedCorrections(userId = 'guest'): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(storageKey(userId));
  } catch {
    // ignore
  }
}
