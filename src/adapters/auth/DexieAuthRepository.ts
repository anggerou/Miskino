import { hashPassword, verifyPassword } from '../../domain/authCrypto';
import { isValidEmail, isValidName, isValidPassword, normalizeEmail } from '../../domain/authValidation';
import { generateId } from '../../domain/money';
import type { AuthSession, LastAuthHint, LocalUser } from '../../domain/types';
import { db as defaultDb, type MiskinoDB } from '../../data/db';
import type { AuthRepository, AuthResult, LoginInput, RegisterInput } from './AuthRepository';

const SESSION_EPHEMERAL_KEY = 'miskino_session_active';
const LAST_HINT_KEY = 'miskino_last_auth_hint';

function readLastHintStorage(): LastAuthHint | null {
  try {
    const raw = localStorage.getItem(LAST_HINT_KEY);
    return raw ? (JSON.parse(raw) as LastAuthHint) : null;
  } catch {
    return null;
  }
}

function writeLastHintStorage(hint: LastAuthHint | null): void {
  try {
    if (!hint) localStorage.removeItem(LAST_HINT_KEY);
    else localStorage.setItem(LAST_HINT_KEY, JSON.stringify(hint));
  } catch {
    // ignore
  }
}

function markEphemeralSession(active: boolean): void {
  try {
    if (active) sessionStorage.setItem(SESSION_EPHEMERAL_KEY, '1');
    else sessionStorage.removeItem(SESSION_EPHEMERAL_KEY);
  } catch {
    // ignore
  }
}

function hasEphemeralSession(): boolean {
  try {
    return sessionStorage.getItem(SESSION_EPHEMERAL_KEY) === '1';
  } catch {
    return true;
  }
}

export class AuthError extends Error {
  readonly code:
    | 'EMAIL_EXISTS'
    | 'INVALID_CREDENTIALS'
    | 'USER_NOT_FOUND'
    | 'INVALID_INPUT'
    | 'WRONG_CURRENT_PASSWORD';

  constructor(
    code: AuthError['code'],
    message: string
  ) {
    super(message);
    this.code = code;
  }
}

export function createDexieAuthRepository(db: MiskinoDB = defaultDb): AuthRepository {
  return {
    async getSession(): Promise<AuthResult | null> {
      const session = await db.authSessions.get('current');
      if (!session) return null;

      if (!session.keepLoggedIn && !hasEphemeralSession()) {
        await db.authSessions.delete('current');
        return null;
      }

      if (session.mode === 'guest') {
        return { session, user: null };
      }

      const user = await db.users.get(session.userId);
      if (!user) {
        await db.authSessions.delete('current');
        return null;
      }
      return { session, user };
    },

    async getLastHint(): Promise<LastAuthHint | null> {
      const hint = readLastHintStorage();
      if (!hint) return null;
      const user = await db.users.get(hint.userId);
      if (!user) {
        writeLastHintStorage(null);
        return null;
      }
      return {
        userId: user.id,
        name: user.name,
        email: user.email,
        hasFaceId: Boolean(user.webauthnCredentialId),
      };
    },

    async clearLastHint(): Promise<void> {
      writeLastHintStorage(null);
    },

    async register(input: RegisterInput): Promise<AuthResult> {
      const name = input.name.trim();
      const email = normalizeEmail(input.email);
      if (!isValidName(name)) {
        throw new AuthError('INVALID_INPUT', 'Please enter your name');
      }
      if (!isValidEmail(email)) {
        throw new AuthError('INVALID_INPUT', 'Please enter a valid email');
      }
      if (!isValidPassword(input.password)) {
        throw new AuthError('INVALID_INPUT', 'Password must be at least 8 characters');
      }

      const existing = await db.users.where('email').equals(email).first();
      if (existing) {
        throw new AuthError('EMAIL_EXISTS', 'This email is already registered');
      }

      const { hash, salt } = await hashPassword(input.password);
      const now = Date.now();
      const user: LocalUser = {
        id: generateId('usr'),
        name,
        email,
        passwordHash: hash,
        passwordSalt: salt,
        createdAt: now,
        updatedAt: now,
      };
      await db.users.put(user);

      const keepLoggedIn = input.keepLoggedIn ?? true;
      const session: AuthSession = {
        id: 'current',
        userId: user.id,
        mode: 'account',
        keepLoggedIn,
        createdAt: now,
      };
      await db.authSessions.put(session);
      markEphemeralSession(true);
      writeLastHintStorage({
        userId: user.id,
        name: user.name,
        email: user.email,
        hasFaceId: false,
      });

      return { session, user };
    },

    async login(input: LoginInput): Promise<AuthResult> {
      const email = normalizeEmail(input.email);
      if (!isValidEmail(email) || !input.password) {
        throw new AuthError('INVALID_CREDENTIALS', 'Wrong email or password');
      }

      const user = await db.users.where('email').equals(email).first();
      if (!user) {
        throw new AuthError('INVALID_CREDENTIALS', 'Wrong email or password');
      }

      const ok = await verifyPassword(input.password, user.passwordHash, user.passwordSalt);
      if (!ok) {
        throw new AuthError('INVALID_CREDENTIALS', 'Wrong email or password');
      }

      const session: AuthSession = {
        id: 'current',
        userId: user.id,
        mode: 'account',
        keepLoggedIn: input.keepLoggedIn,
        createdAt: Date.now(),
      };
      await db.authSessions.put(session);
      markEphemeralSession(true);
      writeLastHintStorage({
        userId: user.id,
        name: user.name,
        email: user.email,
        hasFaceId: Boolean(user.webauthnCredentialId),
      });

      return { session, user };
    },

    async loginAsGuest(): Promise<AuthResult> {
      const session: AuthSession = {
        id: 'current',
        userId: 'guest',
        mode: 'guest',
        keepLoggedIn: true,
        createdAt: Date.now(),
      };
      await db.authSessions.put(session);
      markEphemeralSession(true);
      return { session, user: null };
    },

    async logout(): Promise<void> {
      await db.authSessions.delete('current');
      markEphemeralSession(false);
    },

    async resetPassword(emailInput: string, newPassword: string): Promise<void> {
      const email = normalizeEmail(emailInput);
      if (!isValidEmail(email)) {
        throw new AuthError('INVALID_INPUT', 'Please enter a valid email');
      }
      if (!isValidPassword(newPassword)) {
        throw new AuthError('INVALID_INPUT', 'Password must be at least 8 characters');
      }
      const user = await db.users.where('email').equals(email).first();
      if (!user) {
        throw new AuthError('USER_NOT_FOUND', 'No account found with this email on this device');
      }
      const { hash, salt } = await hashPassword(newPassword);
      await db.users.update(user.id, {
        passwordHash: hash,
        passwordSalt: salt,
        updatedAt: Date.now(),
      });
    },

    async changePassword(
      userId: string,
      currentPassword: string,
      newPassword: string
    ): Promise<void> {
      const user = await db.users.get(userId);
      if (!user) throw new AuthError('USER_NOT_FOUND', 'Account not found');
      const ok = await verifyPassword(currentPassword, user.passwordHash, user.passwordSalt);
      if (!ok) {
        throw new AuthError('WRONG_CURRENT_PASSWORD', 'Current password is incorrect');
      }
      if (!isValidPassword(newPassword)) {
        throw new AuthError('INVALID_INPUT', 'New password must be at least 8 characters');
      }
      const { hash, salt } = await hashPassword(newPassword);
      await db.users.update(user.id, {
        passwordHash: hash,
        passwordSalt: salt,
        updatedAt: Date.now(),
      });
    },

    async deleteAccount(userId: string): Promise<void> {
      await db.transaction(
        'rw',
        [
          db.users,
          db.authSessions,
          db.transactions,
          db.categories,
          db.budgets,
          db.people,
          db.splitBills,
          db.debts,
          db.receiptImages,
          db.settings,
        ],
        async () => {
          await Promise.all([
            db.transactions.where('userId').equals(userId).delete(),
            db.categories.where('userId').equals(userId).delete(),
            db.budgets.where('userId').equals(userId).delete(),
            db.people.where('userId').equals(userId).delete(),
            db.splitBills.where('userId').equals(userId).delete(),
            db.debts.where('userId').equals(userId).delete(),
            db.receiptImages.where('userId').equals(userId).delete(),
            db.settings.where('userId').equals(userId).delete(),
            db.users.delete(userId),
            db.authSessions.delete('current'),
          ]);
        }
      );
      markEphemeralSession(false);
      const hint = readLastHintStorage();
      if (hint?.userId === userId) writeLastHintStorage(null);
    },

    async setWebAuthnCredential(userId: string, credentialId: string | undefined): Promise<void> {
      const user = await db.users.get(userId);
      if (!user) return;
      await db.users.update(userId, { webauthnCredentialId: credentialId, updatedAt: Date.now() });
      const hint = readLastHintStorage();
      if (hint?.userId === userId) {
        writeLastHintStorage({ ...hint, hasFaceId: Boolean(credentialId) });
      }
    },

    async loginWithUserId(userId: string, keepLoggedIn = true): Promise<AuthResult> {
      const user = await db.users.get(userId);
      if (!user) throw new AuthError('USER_NOT_FOUND', 'Account not found');
      const session: AuthSession = {
        id: 'current',
        userId: user.id,
        mode: 'account',
        keepLoggedIn,
        createdAt: Date.now(),
      };
      await db.authSessions.put(session);
      markEphemeralSession(true);
      writeLastHintStorage({
        userId: user.id,
        name: user.name,
        email: user.email,
        hasFaceId: Boolean(user.webauthnCredentialId),
      });
      return { session, user };
    },
  };
}
