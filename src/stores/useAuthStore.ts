import { create } from 'zustand';
import { authRepository } from '../adapters/auth';
import { db } from '../data/db';
import { setActiveUserId } from '../data/repositories';
import { hasGuestRecords, migrateGuestDataToUser } from '../data/repositories/dexie/DexieRepositories';
import type { AuthSession, LastAuthHint, LocalUser } from '../domain/types';
import { useDataStore } from './useDataStore';

interface AuthState {
  initialized: boolean;
  loading: boolean;
  session: AuthSession | null;
  user: LocalUser | null;
  lastHint: LastAuthHint | null;
  pendingMigration: boolean;

  initAuth: () => Promise<void>;
  register: (input: {
    name: string;
    email: string;
    password: string;
    keepLoggedIn?: boolean;
  }) => Promise<{ hasGuestData: boolean }>;
  login: (input: {
    email: string;
    password: string;
    keepLoggedIn: boolean;
  }) => Promise<{ hasGuestData: boolean }>;
  loginWithUserId: (userId: string, keepLoggedIn?: boolean) => Promise<{ hasGuestData: boolean }>;
  continueAsGuest: () => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string, newPassword: string) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  deleteAccount: () => Promise<void>;
  setWebAuthnCredential: (credentialId: string | undefined) => Promise<void>;
  clearLastHint: () => Promise<void>;
  completeGuestMigration: (strategy: 'keep' | 'fresh') => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  initialized: false,
  loading: false,
  session: null,
  user: null,
  lastHint: null,
  pendingMigration: false,

  async initAuth() {
    if (get().initialized || get().loading) return;
    set({ loading: true });
    try {
      const [authResult, lastHint] = await Promise.all([
        authRepository.getSession(),
        authRepository.getLastHint(),
      ]);
      if (authResult?.session) {
        const { session, user } = authResult;
        const hasGuestData =
          session.mode === 'account' ? await hasGuestRecords(db) : false;
        set({
          session,
          user,
          lastHint,
          pendingMigration: hasGuestData,
          initialized: true,
          loading: false,
        });
        if (!hasGuestData) {
          await useDataStore
            .getState()
            .initForUser(session.userId, user?.name, user?.email);
        }
      } else {
        set({
          session: null,
          user: null,
          lastHint,
          pendingMigration: false,
          initialized: true,
          loading: false,
        });
      }
    } catch {
      set({
        session: null,
        user: null,
        initialized: true,
        loading: false,
      });
    }
  },

  async register(input) {
    set({ loading: true });
    try {
      const { session, user } = await authRepository.register(input);
      if (!user) throw new Error('Account creation failed');
      const hasGuestData = await hasGuestRecords(db);
      set({
        session,
        user,
        lastHint: {
          userId: user.id,
          name: user.name,
          email: user.email,
          hasFaceId: Boolean(user.webauthnCredentialId),
        },
        pendingMigration: hasGuestData,
        loading: false,
      });
      if (!hasGuestData) {
        await useDataStore.getState().initForUser(user.id, user.name, user.email);
      }
      return { hasGuestData };
    } catch (err) {
      set({ loading: false });
      throw err;
    }
  },

  async login(input) {
    set({ loading: true });
    try {
      const { session, user } = await authRepository.login(input);
      if (!user) throw new Error('Login failed');
      const hasGuestData = await hasGuestRecords(db);
      set({
        session,
        user,
        lastHint: {
          userId: user.id,
          name: user.name,
          email: user.email,
          hasFaceId: Boolean(user.webauthnCredentialId),
        },
        pendingMigration: hasGuestData,
        loading: false,
      });
      if (!hasGuestData) {
        await useDataStore.getState().initForUser(user.id, user.name, user.email);
      }
      return { hasGuestData };
    } catch (err) {
      set({ loading: false });
      throw err;
    }
  },

  async loginWithUserId(userId, keepLoggedIn = true) {
    set({ loading: true });
    try {
      const { session, user } = await authRepository.loginWithUserId(userId, keepLoggedIn);
      if (!user) throw new Error('Login failed');
      const hasGuestData = await hasGuestRecords(db);
      set({
        session,
        user,
        lastHint: {
          userId: user.id,
          name: user.name,
          email: user.email,
          hasFaceId: Boolean(user.webauthnCredentialId),
        },
        pendingMigration: hasGuestData,
        loading: false,
      });
      if (!hasGuestData) {
        await useDataStore.getState().initForUser(user.id, user.name, user.email);
      }
      return { hasGuestData };
    } catch (err) {
      set({ loading: false });
      throw err;
    }
  },

  async continueAsGuest() {
    set({ loading: true });
    try {
      const { session } = await authRepository.loginAsGuest();
      set({
        session,
        user: null,
        pendingMigration: false,
        loading: false,
      });
      await useDataStore.getState().initForUser('guest');
    } catch (err) {
      set({ loading: false });
      throw err;
    }
  },

  async logout() {
    await authRepository.logout();
    const lastHint = await authRepository.getLastHint();
    setActiveUserId('guest');
    useDataStore.getState().resetStore();
    set({
      session: null,
      user: null,
      lastHint,
      pendingMigration: false,
    });
  },

  async resetPassword(email, newPassword) {
    await authRepository.resetPassword(email, newPassword);
  },

  async changePassword(currentPassword, newPassword) {
    const user = get().user;
    if (!user) throw new Error('No active account');
    await authRepository.changePassword(user.id, currentPassword, newPassword);
  },

  async deleteAccount() {
    const user = get().user;
    if (!user) throw new Error('No active account');
    const uid = user.id;
    await useDataStore.getState().clearAllData();
    await authRepository.deleteAccount(uid);
    setActiveUserId('guest');
    useDataStore.getState().resetStore();
    const lastHint = await authRepository.getLastHint();
    set({
      session: null,
      user: null,
      lastHint,
      pendingMigration: false,
    });
  },

  async setWebAuthnCredential(credentialId) {
    const user = get().user;
    if (!user) throw new Error('No active account');
    await authRepository.setWebAuthnCredential(user.id, credentialId);
    const updatedUser: LocalUser = { ...user, webauthnCredentialId: credentialId };
    const hint = get().lastHint;
    set({
      user: updatedUser,
      lastHint:
        hint && hint.userId === user.id
          ? { ...hint, hasFaceId: Boolean(credentialId) }
          : hint,
    });
  },

  async clearLastHint() {
    await authRepository.clearLastHint();
    set({ lastHint: null });
  },

  async completeGuestMigration(strategy) {
    const { session, user } = get();
    if (!session || session.mode !== 'account') return;
    await migrateGuestDataToUser(db, session.userId, strategy);
    set({ pendingMigration: false });
    await useDataStore.getState().initForUser(session.userId, user?.name, user?.email);
  },
}));
