import { db } from '../../data/db';
import type { AuthRepository } from './AuthRepository';
import { createDexieAuthRepository } from './DexieAuthRepository';

export const authRepository: AuthRepository = createDexieAuthRepository(db);

export type { AuthRepository, AuthResult, LoginInput, RegisterInput } from './AuthRepository';
export { AuthError, createDexieAuthRepository } from './DexieAuthRepository';
