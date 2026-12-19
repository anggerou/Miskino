# Miskino — Mobile-First Personal Finance Tracker (PWA)

Miskino is a local-first personal finance tracker PWA designed for 360–430px mobile viewports (reference `390×844`), built with React, TypeScript, Vite, Tailwind CSS, Zustand, Dexie (IndexedDB), and Workbox PWA.

## Scripts

```bash
npm install
npm run dev        # Start Vite dev server on http://localhost:5173
npm run build      # Typecheck (tsc -b) + production bundle + PWA service worker
npm run test       # Run Vitest unit tests
npm run test:e2e   # Run Playwright E2E tests at 390x844
```

## Architecture & Adapters

- **Database (`src/data/repositories`)**: Local-first IndexedDB storage via Dexie (`MiskinoDB` v2 in `src/data/db.ts`) behind repository interfaces (`src/data/repositories/interfaces.ts`), so a cloud backend (such as Supabase) can be swapped in without modifying UI components.
- **OCR (`src/adapters/ocr`)**: Receipt scanning runs on-device via Tesseract.js behind the `ReceiptReader` adapter interface.
- **Authentication (`src/adapters/auth`)**:
  - `AuthRepository` (`src/adapters/auth/AuthRepository.ts`) with local-first `DexieAuthRepository` (`src/adapters/auth/DexieAuthRepository.ts`).
  - Passwords are salted per user and hashed with WebCrypto PBKDF2 (`210,000` iterations, SHA-256) in `src/domain/authCrypto.ts`, compared in constant time.
  - All Dexie tables are scoped by `userId` (`"guest"` for guest mode and pre-auth v1 records). Transactional guest-to-account migration (`migrateGuestDataToUser`) lets guests keep or discard existing records upon registering or logging in.
  - Optional Face ID / platform biometric unlock (`src/adapters/auth/webauthn.ts`) uses WebAuthn (`PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable`) and is automatically hidden on unsupported devices.
  - **Security Note on Local Forgot Password**: `AuthForgotPasswordPage` resets the password for accounts stored locally on the current device without email/OTP verification, as designed for offline/local-first usage. If a remote/cloud auth provider (such as Supabase Auth) is enabled in the future, this flow must be replaced with a verified server-side reset flow (e.g. email reset link or OTP).
