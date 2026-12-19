import { expect, test } from '@playwright/test';

test.describe('Authentication & Route Guards (390x844)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/welcome');
    await page.evaluate(async () => {
      localStorage.clear();
      sessionStorage.clear();
      if (indexedDB.databases) {
        const dbs = await indexedDB.databases();
        for (const db of dbs) {
          if (db.name) indexedDB.deleteDatabase(db.name);
        }
      }
    });
    await page.reload();
  });

  test('route guards redirect unauthenticated users to /welcome', async ({ page }) => {
    await page.goto('/budget');
    await expect(page).toHaveURL(/\/welcome$/);
    await expect(page.getByText('Track your money, the easy way')).toBeVisible();
  });

  test('register -> Youre all set -> onboarding -> home, and blocks /welcome when authed', async ({ page }) => {
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page).toHaveURL(/\/register$/);

    await page.getByLabel('Name').fill('Rina Putri');
    await page.getByLabel('Email').fill('rina@example.com');
    await page.getByLabel('Password', { exact: true }).fill('password123');
    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page).toHaveURL(/\/auth\/success$/);
    await expect(page.getByText("You're all set")).toBeVisible();

    await page.waitForURL(/\/onboarding$/, { timeout: 5000 });
    await page.getByRole('button', { name: 'Skip' }).click();

    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByText(/Good (morning|afternoon|evening), Rina/)).toBeVisible();

    // Logged-in user cannot see /welcome or /login
    await page.goto('/welcome');
    await expect(page).toHaveURL(/\/$/);
    await page.goto('/login');
    await expect(page).toHaveURL(/\/$/);
  });

  test('duplicate email shows error with Log in instead pill, then login wrong & right password', async ({ page }) => {
    // Register first user
    await page.goto('/register');
    await page.getByLabel('Name').fill('Sari');
    await page.getByLabel('Email').fill('sari@example.com');
    await page.getByLabel('Password', { exact: true }).fill('secret123');
    await page.getByRole('button', { name: 'Create account' }).click();
    await page.waitForURL(/\/onboarding$/, { timeout: 5000 });

    // Logout via Settings
    await page.goto('/settings');
    await page.getByRole('button', { name: 'Log out' }).click();
    await expect(page).toHaveURL(/\/welcome$/);

    // Attempt duplicate register
    await page.goto('/register');
    await page.getByLabel('Name').fill('Sari 2');
    await page.getByLabel('Email').fill('SARI@example.com');
    await page.getByLabel('Password', { exact: true }).fill('secret123');
    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page.getByText('This email is already registered')).toBeVisible();
    await page.getByRole('button', { name: 'Log in instead' }).click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByLabel('Email')).toHaveValue('sari@example.com');

    // Wrong password
    await page.getByLabel('Password', { exact: true }).fill('wrongpass');
    await page.getByRole('button', { name: 'Log in' }).click();
    await expect(page.getByText('Wrong email or password')).toBeVisible();

    // Right password
    await page.getByLabel('Password', { exact: true }).fill('secret123');
    await page.getByRole('button', { name: 'Log in' }).click();
    await expect(page).toHaveURL(/\/auth\/success$/);
  });

  test('continue without an account -> add expense -> register -> keep existing records', async ({ page }) => {
    await page.getByRole('button', { name: 'Continue without an account' }).click();
    await page.waitForURL(/\/onboarding$/);
    await page.getByRole('button', { name: 'Skip' }).click();
    await expect(page).toHaveURL(/\/$/);

    // Add a guest transaction via Tap
    await page.goto('/add');
    await page.getByRole('button', { name: '3', exact: true }).click();
    await page.getByRole('button', { name: '5', exact: true }).click();
    await page.getByRole('button', { name: '000', exact: true }).click();
    await page.getByRole('button', { name: 'Save' }).click();
    await page.waitForURL(/\/add\/saved$/);

    // Go to Settings -> Create an account
    await page.goto('/settings');
    await page.getByRole('button', { name: 'Create an account' }).click();
    await expect(page).toHaveURL(/\/register$/);

    await page.getByLabel('Name').fill('Dimas');
    await page.getByLabel('Email').fill('dimas@example.com');
    await page.getByLabel('Password', { exact: true }).fill('dimas1234');
    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page).toHaveURL(/\/auth\/success$/);
    await page.waitForURL(/\/settings$/, { timeout: 5000 });

    await expect(page.getByText('Keep your existing records?')).toBeVisible();
    await page.getByRole('button', { name: 'Yes, keep them' }).click();
    await expect(page.getByText('Keep your existing records?')).toBeHidden();

    await page.goto('/history');
    await expect(page.getByText(/35\.000/).first()).toBeVisible();
  });

  test('forgot password resets local account password and allows login', async ({ page }) => {
    await page.goto('/register');
    await page.getByLabel('Name').fill('Budi');
    await page.getByLabel('Email').fill('budi@example.com');
    await page.getByLabel('Password', { exact: true }).fill('oldpass123');
    await page.getByRole('button', { name: 'Create account' }).click();
    await page.waitForURL(/\/onboarding$/, { timeout: 5000 });

    await page.goto('/settings');
    await page.getByRole('button', { name: 'Log out' }).click();
    await expect(page).toHaveURL(/\/welcome$/);

    await page.goto('/login');
    await page.getByRole('link', { name: 'Forgot password?' }).click();
    await expect(page).toHaveURL(/\/forgot-password$/);

    await page.getByLabel('Email').fill('budi@example.com');
    await page.getByLabel('New password', { exact: true }).fill('newpass123');
    await page.getByRole('button', { name: 'Save new password' }).click();

    await expect(page).toHaveURL(/\/auth\/password-updated$/);
    await page.getByRole('button', { name: 'Go to log in' }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.getByLabel('Password', { exact: true }).fill('newpass123');
    await page.getByRole('button', { name: 'Log in' }).click();
    await expect(page).toHaveURL(/\/auth\/success$/);
  });
});
