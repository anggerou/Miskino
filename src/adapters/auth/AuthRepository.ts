import type { AuthSession, LastAuthHint, LocalUser } from '../../domain/types';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  keepLoggedIn?: boolean;
}

export interface LoginInput {
  email: string;
  password: string;
  keepLoggedIn: boolean;
}

export interface AuthResult {
  session: AuthSession;
  user: LocalUser | null;
}

/**
 * AuthRepository interface so local-first WebCrypto accounts can be swapped
 * for a cloud auth provider (e.g. Supabase Auth) without touching UI components.
 */
export interface AuthRepository {
  getSession(): Promise<AuthResult | null>;
  getLastHint(): Promise<LastAuthHint | null>;
  clearLastHint(): Promise<void>;
  register(input: RegisterInput): Promise<AuthResult>;
  login(input: LoginInput): Promise<AuthResult>;
  loginAsGuest(): Promise<AuthResult>;
  logout(): Promise<void>;
  /**
   * Local-device password reset (no email verification).
   * NOTE: Must be replaced by a server-verified reset token flow if a cloud backend is added.
   */
  resetPassword(email: string, newPassword: string): Promise<void>;
  changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void>;
  deleteAccount(userId: string): Promise<void>;
  setWebAuthnCredential(userId: string, credentialId: string | undefined): Promise<void>;
  loginWithUserId(userId: string, keepLoggedIn?: boolean): Promise<AuthResult>;
}
