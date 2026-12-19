export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  const norm = normalizeEmail(email);
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(norm);
}

export function isValidPassword(password: string): boolean {
  return password.length >= 8;
}

export function isValidName(name: string): boolean {
  return name.trim().length >= 1;
}

const THROTTLE_KEY = 'miskino_auth_throttle';
const MAX_ATTEMPTS = 5;
const LOCK_MS = 30_000;

interface ThrottleState {
  failures: number;
  lockedUntil: number;
}

function readThrottle(): ThrottleState {
  try {
    const raw = localStorage.getItem(THROTTLE_KEY);
    if (raw) return JSON.parse(raw) as ThrottleState;
  } catch {
    // ignore
  }
  return { failures: 0, lockedUntil: 0 };
}

function writeThrottle(state: ThrottleState) {
  try {
    localStorage.setItem(THROTTLE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function getLoginLockRemainingSeconds(now = Date.now()): number {
  const state = readThrottle();
  if (state.lockedUntil > now) {
    return Math.ceil((state.lockedUntil - now) / 1000);
  }
  return 0;
}

export function recordFailedLoginAttempt(now = Date.now()): number {
  const state = readThrottle();
  const failures = (state.lockedUntil > now ? MAX_ATTEMPTS : state.failures) + 1;
  const lockedUntil = failures >= MAX_ATTEMPTS ? now + LOCK_MS : 0;
  writeThrottle({ failures, lockedUntil });
  return lockedUntil > now ? Math.ceil((lockedUntil - now) / 1000) : 0;
}

export function clearFailedLoginAttempts(): void {
  try {
    localStorage.removeItem(THROTTLE_KEY);
  } catch {
    // ignore
  }
}
