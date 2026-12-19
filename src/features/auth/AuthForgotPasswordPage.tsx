import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AuthInputPill } from '../../components/ui/AuthInputPill';
import { Icon } from '../../components/ui';
import { AuthError } from '../../adapters/auth/DexieAuthRepository';
import {
  isValidEmail,
  isValidPassword,
  normalizeEmail,
} from '../../domain/authValidation';
import { useAuthStore } from '../../stores/useAuthStore';
import { AuthOfflineBanner } from './AuthOfflineBanner';

/**
 * Local-device password reset (no email/OTP verification).
 * NOTE: Because accounts are stored locally on this device, this only works for
 * accounts created on this device. Replace with a verified server-side reset
 * flow if a cloud backend such as Supabase Auth is enabled later.
 */
export function AuthForgotPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const resetPassword = useAuthStore((s) => s.resetPassword);

  const routeState = location.state as { email?: string; from?: string } | null;

  const [email, setEmail] = useState(routeState?.email ?? '');
  const [newPassword, setNewPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [viewportHeight, setViewportHeight] = useState<number | null>(null);

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => setViewportHeight(vv.height);
    vv.addEventListener('resize', update);
    return () => vv.removeEventListener('resize', update);
  }, []);

  const passwordValid = isValidPassword(newPassword);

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
    if (!isValidPassword(newPassword)) {
      setPasswordError('Password must be at least 8 characters');
      passwordRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const normalized = normalizeEmail(email);
      await resetPassword(normalized, newPassword);
      navigate('/auth/password-updated', {
        replace: true,
        state: { email: normalized, from: routeState?.from },
      });
    } catch (err) {
      if (err instanceof AuthError && err.code === 'USER_NOT_FOUND') {
        setEmailError('No account with that email was found on this device');
        emailRef.current?.focus();
      } else {
        setPasswordError(err instanceof Error ? err.message : 'Could not update password');
        passwordRef.current?.focus();
      }
      setSubmitting(false);
    }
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
            onClick={() =>
              navigate('/login', { state: { email: normalizeEmail(email), from: routeState?.from } })
            }
            aria-label="Back to log in"
            className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-light-surface-secondary dark:bg-dark-surface-secondary text-light-on-surface dark:text-dark-on-surface active:scale-95 transition-transform"
          >
            <Icon name="arrow_back" size={22} />
          </button>
          <div className="w-12" />
        </header>

        <div className="flex flex-col gap-xs">
          <h1 className="font-headline text-headline-lg-mobile text-light-on-surface dark:text-dark-on-surface text-balance">
            Reset your password
          </h1>
          <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted text-pretty">
            Enter your email and choose a new password
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-lg">
          <AuthInputPill
            ref={emailRef}
            id="resetEmail"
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

          <AuthInputPill
            ref={passwordRef}
            id="newPassword"
            name="new-password"
            label="New password"
            icon="lock"
            isPassword
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={newPassword}
            onChange={(e) => {
              setNewPassword(e.target.value);
              if (passwordError) setPasswordError(null);
            }}
            error={passwordError}
            hint={
              <span
                className={[
                  'inline-flex items-center gap-xs font-label text-label-sm',
                  newPassword.length > 0 && passwordValid
                    ? 'text-light-income-text dark:text-dark-income-text'
                    : 'text-light-on-surface-muted dark:text-dark-on-surface-muted',
                ].join(' ')}
              >
                {newPassword.length > 0 && passwordValid && (
                  <Icon name="check_circle" size={14} />
                )}
                At least 8 characters
              </span>
            }
          />

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-sm min-h-14 px-2xl rounded-full bg-primary text-on-primary font-label text-label-lg active:scale-95 transition-transform mt-sm disabled:opacity-60"
          >
            {submitting ? 'Saving password...' : 'Save new password'}
          </button>
        </form>
      </div>

      <div />
    </div>
  );
}
