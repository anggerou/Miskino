import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthInputPill } from '../../components/ui/AuthInputPill';
import { Icon } from '../../components/ui';
import { AuthError } from '../../adapters/auth/DexieAuthRepository';
import {
  isValidEmail,
  isValidName,
  isValidPassword,
  normalizeEmail,
} from '../../domain/authValidation';
import { useAuthStore } from '../../stores/useAuthStore';
import { AuthOfflineBanner } from './AuthOfflineBanner';
import { TermsPrivacySheet } from './TermsPrivacySheet';

export function AuthRegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const register = useAuthStore((s) => s.register);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [nameError, setNameError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [duplicateEmail, setDuplicateEmail] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [sheetMode, setSheetMode] = useState<'terms' | 'privacy' | null>(null);
  const [viewportHeight, setViewportHeight] = useState<number | null>(null);

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const from = (location.state as { from?: string } | null)?.from;

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => setViewportHeight(vv.height);
    vv.addEventListener('resize', update);
    return () => vv.removeEventListener('resize', update);
  }, []);

  const passwordValid = isValidPassword(password);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    setNameError(null);
    setEmailError(null);
    setDuplicateEmail(false);
    setPasswordError(null);

    if (!isValidName(name)) {
      setNameError('Enter your name');
      nameRef.current?.focus();
      return;
    }
    if (!isValidEmail(email)) {
      setEmailError('Enter a valid email address');
      emailRef.current?.focus();
      return;
    }
    if (!isValidPassword(password)) {
      setPasswordError('Password must be at least 8 characters');
      passwordRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const { hasGuestData } = await register({
        name: name.trim(),
        email: normalizeEmail(email),
        password,
        keepLoggedIn: true,
      });
      navigate('/auth/success', {
        replace: true,
        state: {
          mode: 'register',
          from,
          hasGuestData,
        },
      });
    } catch (err) {
      if (err instanceof AuthError && err.code === 'EMAIL_EXISTS') {
        setEmailError('This email is already registered');
        setDuplicateEmail(true);
        emailRef.current?.focus();
      } else {
        setEmailError(err instanceof Error ? err.message : 'Could not create account');
        emailRef.current?.focus();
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
            onClick={() => navigate('/welcome', { state: { from } })}
            aria-label="Back to welcome"
            className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-light-surface-secondary dark:bg-dark-surface-secondary text-light-on-surface dark:text-dark-on-surface active:scale-95 transition-transform"
          >
            <Icon name="arrow_back" size={22} />
          </button>
          <div className="w-12" />
        </header>

        <div className="flex flex-col gap-xs">
          <h1 className="font-headline text-headline-lg-mobile text-light-on-surface dark:text-dark-on-surface text-balance">
            Create your account
          </h1>
          <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
            It takes less than a minute
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-lg">
          <AuthInputPill
            ref={nameRef}
            id="regName"
            name="name"
            label="Name"
            icon="person"
            type="text"
            autoComplete="name"
            placeholder="Your name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (nameError) setNameError(null);
            }}
            error={nameError}
          />

          <AuthInputPill
            ref={emailRef}
            id="regEmail"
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
              if (emailError) {
                setEmailError(null);
                setDuplicateEmail(false);
              }
            }}
            error={emailError}
            errorAction={
              duplicateEmail
                ? {
                    label: 'Log in instead',
                    onClick: () =>
                      navigate('/login', {
                        state: { email: normalizeEmail(email), from },
                      }),
                  }
                : undefined
            }
          />

          <AuthInputPill
            ref={passwordRef}
            id="regPassword"
            name="password"
            label="Password"
            icon="lock"
            isPassword
            autoComplete="new-password"
            placeholder="Create a password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (passwordError) setPasswordError(null);
            }}
            error={passwordError}
            hint={
              <span
                className={[
                  'inline-flex items-center gap-xs font-label text-label-sm',
                  password.length > 0 && passwordValid
                    ? 'text-light-income-text dark:text-dark-income-text'
                    : 'text-light-on-surface-muted dark:text-dark-on-surface-muted',
                ].join(' ')}
              >
                {password.length > 0 && passwordValid && (
                  <Icon name="check_circle" size={14} />
                )}
                At least 8 characters
              </span>
            }
          />

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-sm min-h-14 px-2xl rounded-full bg-primary text-on-primary font-label text-label-lg active:scale-95 transition-transform mt-sm disabled:opacity-80"
          >
            {submitting && (
              <svg
                className="w-5 h-5 animate-spin text-on-primary"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="3"
                />
                <path
                  className="opacity-90"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z"
                />
              </svg>
            )}
            <span>{submitting ? 'Creating your account...' : 'Create account'}</span>
          </button>
        </form>
      </div>

      <footer className="flex flex-col items-center text-center gap-md pb-safe-b">
        <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
          Already have an account?{' '}
          <Link
            to="/login"
            state={{ from }}
            className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
          >
            Log in
          </Link>
        </p>
        <p className="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted text-pretty">
          By continuing, you agree to the{' '}
          <button
            type="button"
            onClick={() => setSheetMode('terms')}
            className="text-light-on-surface dark:text-dark-on-surface underline"
          >
            terms
          </button>{' '}
          and{' '}
          <button
            type="button"
            onClick={() => setSheetMode('privacy')}
            className="text-light-on-surface dark:text-dark-on-surface underline"
          >
            privacy policy
          </button>
        </p>
      </footer>

      <TermsPrivacySheet
        open={sheetMode !== null}
        mode={sheetMode ?? 'terms'}
        onClose={() => setSheetMode(null)}
      />
    </div>
  );
}
