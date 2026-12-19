import { DEFAULT_CATEGORIES } from '../../domain/categories';
import { makeInitials } from '../../domain/money';
import { db } from '../db';
import { getSupabaseClient, isSupabaseConfigured } from '../supabaseClient';
import { createDexieRepositories } from './dexie/DexieRepositories';
import { createSupabaseRepositories } from './supabase/SupabaseRepositories';
import { DEFAULT_SETTINGS, type AppRepositories } from './interfaces';

let activeUserId = 'guest';

export function getActiveUserId(): string {
  return activeUserId;
}

export function setActiveUserId(userId: string): void {
  activeUserId = userId || 'guest';
}

const forcedBackend = import.meta.env.VITE_STORAGE_BACKEND as string | undefined;

function buildRepositories(): AppRepositories {
  if (forcedBackend === 'dexie') {
    return createDexieRepositories(db, () => activeUserId);
  }
  if (forcedBackend === 'supabase' || (forcedBackend !== 'dexie' && isSupabaseConfigured())) {
    if (isSupabaseConfigured()) {
      return createSupabaseRepositories(getSupabaseClient());
    }
  }
  return createDexieRepositories(db, () => activeUserId);
}

export const repositories: AppRepositories = buildRepositories();

/**
 * Seeds ONLY essential default categories, default settings, and the "Me" person row
 * for the active user. Never inserts fake transactions or demo balances automatically.
 */
export async function ensureSeededDefaults(
  repos: AppRepositories = repositories,
  userNameOverride?: string,
  userEmailOverride?: string
): Promise<void> {
  const existingCats = await repos.categories.listAll();
  if (existingCats.length === 0) {
    const userId = getActiveUserId();
    // Scope default category IDs per non-guest user so multiple local accounts never collide on PK
    const scopedCats =
      userId === 'guest'
        ? DEFAULT_CATEGORIES
        : DEFAULT_CATEGORIES.map((c) => ({ ...c, id: `${userId}_${c.id}` }));
    await repos.categories.saveMany(scopedCats);
  }

  const settings = await repos.settings.get();
  await repos.settings.save({
    ...DEFAULT_SETTINGS,
    ...settings,
    userName: settings.userName || userNameOverride || '',
    userEmail: settings.userEmail || userEmailOverride || '',
  });

  const me = await repos.people.getMe();
  if (!me) {
    const userId = getActiveUserId();
    const name = settings.userName.trim() || userNameOverride?.trim() || 'You';
    await repos.people.save({
      id: userId === 'guest' ? 'person_me' : `${userId}_person_me`,
      name,
      initials: makeInitials(name),
      isMe: true,
      lastUsedAt: Date.now(),
    });
  }
}

export type { AppRepositories } from './interfaces';
