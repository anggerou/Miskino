import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthInputPill } from '../../components/ui/AuthInputPill';
import { Icon } from '../../components/ui';
import { AuthError } from '../../adapters/auth/DexieAuthRepository';
import { isFaceIdSupported, verifyFaceId } from '../../adapters/auth/webauthn';
import { db } from '../../data/db';
import {
  clearFailedLoginAttempts,
  getLoginLockRemainingSeconds,
  isValidEmail,
  normalizeEmail,
  recordFailedLoginAttempt,
} from '../../domain/authValidation';
import { useAuthStore } from '../../stores/useAuthStore';
import { AuthOfflineBanner } from './AuthOfflineBanner';

export function AuthLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const login = useAuthStore((s) => s.login);
  const loginWithUserId = useAuthStore((s) => s.loginWithUserId);
  const lastHint = useAuthStore((s) => s.lastHint);
  const clearLastHint = useAuthStore((s) => s.clearLastHint);

  const routeState = location.state as { email?: string; from?: string } | null;
  const initialEmail = routeState?.email ?? lastHint?.email ?? '';
  const from = routeState?.from;

  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [keepLoggedIn, setKeepLoggedIn] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [lockSeconds, setLockSeconds] = useState(0);
  const [faceIdSupported, setFaceIdSupported] = useState(false);
  const [faceIdLoading, setFaceIdLoading] = useState(false);
  const [viewportHeight, setViewportHeight] = useState<number | null>(null);

  useEffect(() => {
    void isFaceIdSupported().then(setFaceIdSupported);
  }, []);

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => setViewportHeight(vv.height);
    vv.addEventListener('resize', update);
    return () => vv.removeEventListener('resize', update);
  }, []);

  useEffect(() => {
    const rem = getLoginLockRemainingSeconds();
    setLockSeconds(rem);
    if (rem <= 0) return;
    const timer = window.setInterval(() => {
      const next = getLoginLockRemainingSeconds();
      setLockSeconds(next);
      if (next <= 0) {
        window.clearInterval(timer);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [email]);

  const returningFirstName =
    lastHint?.name && normalizeEmail(email) === lastHint.email
      ? lastHint.name.trim().split(/\s+/)[0]
      : null;

  const canUseFaceId = Boolean(
    faceIdSupported &&
      lastHint?.hasFaceId &&
      normalizeEmail(email) === lastHint.email
  );

  async function handleFaceIdLogin() {
    if (!lastHint?.hasFaceId || faceIdLoading || submitting) return;
    setFaceIdLoading(true);
    setPasswordError(null);
    try {
      const hintUser = await db.users.get(lastHint.userId);
      if (!hintUser?.webauthnCredentialId) {
        setPasswordError('Face ID is not set up on this account. Use your password.');
        setFaceIdLoading(false);
        return;
      }
      const ok = await verifyFaceId(hintUser.webauthnCredentialId);
      if (!ok) {
        setPasswordError('Face ID verification failed. Use your password.');
        setFaceIdLoading(false);
        return;
      }
      const { hasGuestData } = await loginWithUserId(lastHint.userId, keepLoggedIn);
      navigate('/auth/success', {
        replace: true,
        state: {
          mode: 'login',
          from,
          hasGuestData,
        },
      });
    } catch {
      setPasswordError('Face ID was cancelled. Use your password.');
      setFaceIdLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    setEmailError(null);
    setPasswordError(null);

    if (!isValidEmail(email)) {
      setEmailError('Enter a valid email address');
      emailRef.current?.focus();
      return;
    }
    if (!password) {
      setPasswordError('Enter your password');
      passwordRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const { hasGuestData } = await login({
        email: normalizeEmail(email),
        password,
        keepLoggedIn,
      });
      clearFailedLoginAttempts();
      navigate('/auth/success', {
        replace: true,
        state: {
          mode: 'login',
          from,
          hasGuestData,
        },
      });
    } catch (err) {
      const lock = recordFailedLoginAttempt();
      if (lock > 0) {
        setLockSeconds(lock);
      } else if (err instanceof AuthError) {
        setPasswordError(err.message);
      } else {
        setPasswordError(err instanceof Error ? err.message : 'Wrong email or password');
      }
      passwordRef.current?.focus();
      setSubmitting(false);
    }
  }

  async function handleSwitchAccount() {
    await clearLastHint();
    setEmail('');
    setPassword('');
    setEmailError(null);
    setPasswordError(null);
    emailRef.current?.focus();
  }

  return (
    <div
      className="min-h-[100dvh] px-page py-2xl flex flex-col justify-between gap-section bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface"
      style={viewportHeight ? { minHeight: `${viewportHeight}px` } : undefined}
    >
      <div className="flex flex-col gap-xl">
        <AuthOfflineBanner />

        <header className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate('/welcome', { state: { from } })}
            aria-label="Back to welcome"
            className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-light-surface-secondary dark:bg-dark-surface-secondary text-light-on-surface dark:text-dark-on-surface active:scale-95 transition-transform"
          >
            <Icon name="arrow_back" size={22} />
          </button>
          {returningFirstName ? (
            <button
              type="button"
              onClick={handleSwitchAccount}
              className="font-label text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted underline min-h-10 px-sm"
            >
              Switch account
            </button>
          ) : (
            <div className="w-12" />
          )}
        </header>

        <div className="flex flex-col gap-xs">
          <h1 className="font-headline text-headline-lg-mobile text-light-on-surface dark:text-dark-on-surface text-balance">
            {returningFirstName ? `Welcome back, ${returningFirstName}` : 'Welcome back'}
          </h1>
          <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
            Log in to see your records
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-lg">
          <AuthInputPill
            ref={emailRef}
            id="loginEmail"
            name="email"
            label="Email"
            icon="mail"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (emailError) setEmailError(null);
            }}
            error={emailError}
          />

          <div className="flex flex-col gap-xs">
            <AuthInputPill
              ref={passwordRef}
              id="loginPassword"
              name="password"
              label="Password"
              icon="lock"
              isPassword
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (passwordError) setPasswordError(null);
              }}
              error={
                lockSeconds > 0
                  ? `Too many attempts. Try again in ${lockSeconds}s`
                  : passwordError
              }
            />
            <div className="flex justify-end px-sm">
              <Link
                to="/forgot-password"
                state={{ email: normalizeEmail(email), from }}
                className="font-label text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted py-xs"
              >
                Forgot password?
              </Link>
            </div>
          </div>

          <div className="flex items-center justify-between px-sm py-xs">
            <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
              Keep me logged in
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={keepLoggedIn}
              aria-label="Keep me logged in"
              onClick={() => setKeepLoggedIn((v) => !v)}
              className={[
                'w-12 h-7 rounded-full p-1 transition-colors flex items-center shrink-0',
                keepLoggedIn
                  ? 'bg-primary justify-end'
                  : 'bg-light-outline dark:bg-dark-outline justify-start',
              ].join(' ')}
            >
              <span className="w-5 h-5 rounded-full bg-white dark:bg-dark-card block" />
            </button>
          </div>

          <div className="flex flex-col gap-md">
            <button
              type="submit"
              disabled={submitting || faceIdLoading || lockSeconds > 0}
              className="w-full inline-flex items-center justify-center gap-sm min-h-14 px-2xl rounded-full bg-primary text-on-primary font-label text-label-lg active:scale-95 transition-transform disabled:opacity-60"
            >
              {submitting ? 'Logging in...' : 'Log in'}
            </button>

            {canUseFaceId && (
              <button
                type="button"
                disabled={submitting || faceIdLoading}
                onClick={() => void handleFaceIdLogin()}
                className="w-full inline-flex items-center justify-center gap-sm min-h-14 px-2xl rounded-full border border-dark-card dark:border-dark-outline text-light-on-surface dark:text-dark-on-surface font-label text-label-lg active:scale-95 transition-transform disabled:opacity-60"
              >
                <Icon name="face" size={22} />
                <span>{faceIdLoading ? 'Verifying...' : 'Use Face ID'}</span>
              </button>
            )}
          </div>
        </form>
      </div>

      <footer className="flex flex-col items-center text-center pb-safe-b">
        <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
          New to Miskino?{' '}
          <Link
            to="/register"
            state={{ from }}
            className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
          >
            Create account
          </Link>
        </p>
      </footer>
    </div>
  );
}
