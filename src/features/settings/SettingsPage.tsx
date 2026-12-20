import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell, BottomSheet } from '../../components/layout';
import {
  Badge,
  Button,
  Card,
  Icon,
  ModalDialog,
  TextInputPill,
  ToggleSwitch,
} from '../../components/ui';
import { AuthInputPill } from '../../components/ui/AuthInputPill';
import { enrollFaceId, isFaceIdSupported } from '../../adapters/auth/webauthn';
import { isValidPassword } from '../../domain/authValidation';
import { todayIso } from '../../domain/dates';
import { downloadFile, parseImportJson, transactionsToCsv } from '../../domain/exportImport';
// makeInitials removed with AvatarCircle
import { useAuthStore } from '../../stores/useAuthStore';
import { useDataStore } from '../../stores/useDataStore';
import {
  getNewTabNavigationEnabled,
  getScannerV2Enabled,
  setNewTabNavigationEnabled,
  setScannerV2Enabled,
} from '../../config/featureFlags';
import { resetLearnedCorrections } from '../../data/learnedCorrections';
import { useUiStore } from '../../stores/useUiStore';

export function SettingsPage() {
  const navigate = useNavigate();
  const showToast = useUiStore((s) => s.showToast);
  const theme = useUiStore((s) => s.theme);

  const backend = useDataStore((s) => s.backend);
  const settings = useDataStore((s) => s.settings);
  const transactions = useDataStore((s) => s.transactions);
  const categories = useDataStore((s) => s.categories);
  const debts = useDataStore((s) => s.debts);
  const updateSettings = useDataStore((s) => s.updateSettings);
  const exportBundle = useDataStore((s) => s.exportBundle);
  const importBundle = useDataStore((s) => s.importBundle);
  const loadDemoData = useDataStore((s) => s.loadDemoData);
  const clearAllData = useDataStore((s) => s.clearAllData);

  const session = useAuthStore((s) => s.session);
  const authUser = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const changePassword = useAuthStore((s) => s.changePassword);
  const deleteAccount = useAuthStore((s) => s.deleteAccount);
  const setWebAuthnCredential = useAuthStore((s) => s.setWebAuthnCredential);

  const [profileOpen, setProfileOpen] = useState(false);
  const [newTabNav, setNewTabNav] = useState(() => getNewTabNavigationEnabled());
  const [scannerV2, setScannerV2] = useState(() => getScannerV2Enabled());
  const [exportOpen, setExportOpen] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const [changePassOpen, setChangePassOpen] = useState(false);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);
  const [faceIdSupported, setFaceIdSupported] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passError, setPassError] = useState<string | null>(null);
  const [passSaving, setPassSaving] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftEmail, setDraftEmail] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void isFaceIdSupported().then(setFaceIdSupported);
  }, []);

  const isGuest = session?.mode === 'guest';
  const pendingDebtsCount = debts.filter((d) => d.status === 'pending').length;
  const displayName = authUser?.name || settings.userName.trim() || (isGuest ? 'Guest' : 'Your profile');
  const displayEmail =
    authUser?.email || settings.userEmail.trim() || (isGuest ? 'Local-only guest mode' : 'Tap to personalize');
  // initials removed with AvatarCircle

  const handleToggleReminder = async (checked: boolean) => {
    if (checked && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      await Notification.requestPermission().catch(() => {});
    }
    await updateSettings({ dailyReminderEnabled: checked });
    showToast(checked ? 'Daily reminder turned on' : 'Daily reminder turned off', 'success');
  };

  const handleExportCsv = () => {
    const csv = transactionsToCsv(transactions, categories);
    downloadFile(csv, `miskino-transactions-${todayIso()}.csv`, 'text/csv;charset=utf-8');
    setExportOpen(false);
    showToast('CSV exported', 'success');
  };

  const handleExportJson = async () => {
    const bundle = await exportBundle();
    downloadFile(
      JSON.stringify(bundle, null, 2),
      `miskino-backup-${todayIso()}.json`,
      'application/json'
    );
    setExportOpen(false);
    showToast('JSON backup exported', 'success');
  };

  const handleImportFile = async (file: File) => {
    try {
      const text = await file.text();
      const bundle = parseImportJson(text);
      await importBundle(bundle);
      showToast(`Imported ${bundle.data.transactions.length} transactions`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Import failed', 'warning');
    }
  };

  return (
    <AppShell>
      <header className="flex items-center justify-between gap-md">
        <button
          type="button"
          onClick={() => {
            setDraftName(settings.userName);
            setDraftEmail(settings.userEmail);
            setProfileOpen(true);
          }}
          className="flex items-center gap-md text-left min-w-0 flex-1"
        >
          <div className="flex flex-col min-w-0">
            <h1 className="font-headline text-headline-md truncate">{displayName}</h1>
            <p className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted truncate">
              {displayEmail}
            </p>
          </div>
        </button>
        <Badge tone={backend === 'supabase' ? 'income' : 'neutral'}>
          {backend === 'supabase' ? 'Cloud' : 'Local'}
        </Badge>
      </header>

      <main className="flex flex-col gap-section">
        {/* Preferences */}
        <section className="flex flex-col gap-sm">
          <h2 className="font-title text-title-md px-xs">Preferences</h2>
          <Card variant="secondary" className="p-0 overflow-hidden divide-y divide-light-outline dark:divide-dark-outline">
            <div className="min-h-[56px] px-xl py-md flex items-center justify-between gap-md">
              <div className="flex items-center gap-md">
                <Icon name="payments" size={22} />
                <span className="font-body text-body-lg">Currency</span>
              </div>
              <span className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                IDR (Rp)
              </span>
            </div>

            <div className="min-h-[56px] px-xl py-xs flex items-center justify-between gap-md">
              <div className="flex items-center gap-md">
                <Icon name="notifications" size={22} />
                <span className="font-body text-body-lg">Daily reminder</span>
              </div>
              <ToggleSwitch
                checked={settings.dailyReminderEnabled}
                onChange={(v) => void handleToggleReminder(v)}
                ariaLabel="Toggle daily reminder"
              />
            </div>

            <div className="min-h-[56px] px-xl py-xs flex items-center justify-between gap-md">
              <div className="flex items-center gap-md">
                <Icon name="dark_mode" size={22} />
                <span className="font-body text-body-lg">Dark mode</span>
              </div>
              <ToggleSwitch
                checked={theme === 'dark'}
                onChange={(v) => void updateSettings({ darkMode: v ? 'dark' : 'light' })}
                ariaLabel="Toggle dark mode"
              />
            </div>

            <button
              type="button"
              onClick={() => navigate('/money-owed')}
              className="w-full min-h-[56px] px-xl py-md flex items-center justify-between gap-md text-left hover:bg-light-outline/40 dark:hover:bg-dark-outline/40"
            >
              <div className="flex items-center gap-md">
                <Icon name="groups" size={22} />
                <span className="font-body text-body-lg">Money owed</span>
              </div>
              <div className="flex items-center gap-xs">
                {pendingDebtsCount > 0 && <Badge tone="warning">{pendingDebtsCount}</Badge>}
                <Icon name="chevron_right" size={20} className="text-light-on-surface-muted" />
              </div>
            </button>
          </Card>
        </section>

        {/* Your data */}
        <section className="flex flex-col gap-sm">
          <h2 className="font-title text-title-md px-xs">Your data</h2>
          <Card variant="secondary" className="p-0 overflow-hidden divide-y divide-light-outline dark:divide-dark-outline">
            <button
              type="button"
              onClick={() => setExportOpen(true)}
              className="w-full min-h-[56px] px-xl py-md flex items-center justify-between gap-md text-left hover:bg-light-outline/40 dark:hover:bg-dark-outline/40"
            >
              <div className="flex items-center gap-md">
                <Icon name="download" size={22} />
                <span className="font-body text-body-lg">Export data</span>
              </div>
              <Icon name="chevron_right" size={20} className="text-light-on-surface-muted" />
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full min-h-[56px] px-xl py-md flex items-center justify-between gap-md text-left hover:bg-light-outline/40 dark:hover:bg-dark-outline/40"
            >
              <div className="flex items-center gap-md">
                <Icon name="upload" size={22} />
                <span className="font-body text-body-lg">Import backup</span>
              </div>
              <Icon name="chevron_right" size={20} className="text-light-on-surface-muted" />
            </button>

            <button
              type="button"
              onClick={async () => {
                await loadDemoData();
                showToast('Sample data loaded', 'success');
              }}
              className="w-full min-h-[56px] px-xl py-md flex items-center justify-between gap-md text-left hover:bg-light-outline/40 dark:hover:bg-dark-outline/40"
            >
              <div className="flex items-center gap-md">
                <Icon name="refresh" size={22} />
                <span className="font-body text-body-lg">Load sample data</span>
              </div>
              <Icon name="chevron_right" size={20} className="text-light-on-surface-muted" />
            </button>

            <button
              type="button"
              onClick={() => navigate('/onboarding')}
              className="w-full min-h-[56px] px-xl py-md flex items-center justify-between gap-md text-left hover:bg-light-outline/40 dark:hover:bg-dark-outline/40"
            >
              <div className="flex items-center gap-md">
                <Icon name="help" size={22} />
                <span className="font-body text-body-lg">Replay intro</span>
              </div>
              <Icon name="chevron_right" size={20} className="text-light-on-surface-muted" />
            </button>

            <button
              type="button"
              onClick={() => setClearOpen(true)}
              className="w-full min-h-[56px] px-xl py-md flex items-center justify-between gap-md text-left text-light-expense-text dark:text-dark-expense-text hover:bg-light-outline/40 dark:hover:bg-dark-outline/40"
            >
              <div className="flex items-center gap-md">
                <Icon name="delete" size={22} />
                <span className="font-body text-body-lg">Clear all data</span>
              </div>
              <Icon name="chevron_right" size={20} />
            </button>
          </Card>
        </section>

        {/* Experimental */}
        <section className="flex flex-col gap-sm">
          <h2 className="font-title text-title-md px-xs">Experimental</h2>
          <Card variant="secondary" className="p-0 overflow-hidden divide-y divide-light-outline dark:divide-dark-outline">
            <div className="min-h-[56px] px-xl py-xs flex items-center justify-between gap-md">
              <div className="flex flex-col min-w-0">
                <span className="font-body text-body-lg">Open pages in new tabs</span>
                <span className="text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  Works in the browser only
                </span>
              </div>
              <ToggleSwitch
                checked={newTabNav}
                onChange={(v) => {
                  setNewTabNav(v);
                  setNewTabNavigationEnabled(v);
                }}
                ariaLabel="Toggle open pages in new tabs"
              />
            </div>

            <div className="min-h-[56px] px-xl py-xs flex items-center justify-between gap-md">
              <div className="flex flex-col min-w-0">
                <span className="font-body text-body-lg">Enhanced receipt scanner (V2)</span>
                <span className="text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">
                  On-device preprocessing &amp; math check
                </span>
              </div>
              <ToggleSwitch
                checked={scannerV2}
                onChange={(v) => {
                  setScannerV2(v);
                  setScannerV2Enabled(v);
                }}
                ariaLabel="Toggle enhanced receipt scanner V2"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                resetLearnedCorrections(authUser?.id ?? 'guest');
                showToast('Learned corrections reset', 'success');
              }}
              className="w-full min-h-[56px] px-xl py-md flex items-center justify-between gap-md text-left hover:bg-light-outline/40 dark:hover:bg-dark-outline/40"
            >
              <span className="font-body text-body-lg">Reset learned corrections</span>
              <Icon name="chevron_right" size={20} className="text-light-on-surface-muted" />
            </button>
          </Card>
        </section>

        {/* Account */}
        <section className="flex flex-col gap-sm">
          <h2 className="font-title text-title-md px-xs">Account</h2>
          <Card variant="secondary" className="p-0 overflow-hidden divide-y divide-light-outline dark:divide-dark-outline">
            {isGuest ? (
              <>
                <div className="min-h-[56px] px-xl py-md flex items-center justify-between gap-md">
                  <div className="flex items-center gap-md">
                    <Icon name="person" size={22} />
                    <span className="font-body text-body-lg">Mode</span>
                  </div>
                  <span className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
                    Guest
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => navigate('/register', { state: { from: '/settings' } })}
                  className="w-full min-h-[56px] px-xl py-md flex items-center justify-between gap-md text-left hover:bg-light-outline/40 dark:hover:bg-dark-outline/40"
                >
                  <div className="flex items-center gap-md">
                    <Icon name="person_add" size={22} />
                    <span className="font-body text-body-lg">Create an account</span>
                  </div>
                  <Icon name="chevron_right" size={20} className="text-light-on-surface-muted" />
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/login', { state: { from: '/settings' } })}
                  className="w-full min-h-[56px] px-xl py-md flex items-center justify-between gap-md text-left hover:bg-light-outline/40 dark:hover:bg-dark-outline/40"
                >
                  <div className="flex items-center gap-md">
                    <Icon name="lock" size={22} />
                    <span className="font-body text-body-lg">Log in</span>
                  </div>
                  <Icon name="chevron_right" size={20} className="text-light-on-surface-muted" />
                </button>
              </>
            ) : (
              <>
                <div className="min-h-[56px] px-xl py-md flex items-center justify-between gap-md">
                  <div className="flex items-center gap-md">
                    <Icon name="mail" size={22} />
                    <span className="font-body text-body-lg">Email</span>
                  </div>
                  <span className="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted truncate max-w-[190px]">
                    {authUser?.email ?? displayEmail}
                  </span>
                </div>

                {faceIdSupported && authUser && (
                  <div className="min-h-[56px] px-xl py-xs flex items-center justify-between gap-md">
                    <div className="flex items-center gap-md">
                      <Icon name="face" size={22} />
                      <span className="font-body text-body-lg">Face ID unlock</span>
                    </div>
                    <ToggleSwitch
                      checked={Boolean(authUser.webauthnCredentialId)}
                      onChange={async (enabled) => {
                        try {
                          if (enabled) {
                            const credId = await enrollFaceId({
                              id: authUser.id,
                              name: authUser.name,
                              email: authUser.email,
                            });
                            await setWebAuthnCredential(credId);
                            showToast('Face ID unlock enabled', 'success');
                          } else {
                            await setWebAuthnCredential(undefined);
                            showToast('Face ID unlock disabled', 'success');
                          }
                        } catch (err) {
                          showToast(
                            err instanceof Error ? err.message : 'Face ID setup failed',
                            'warning'
                          );
                        }
                      }}
                      ariaLabel="Toggle Face ID unlock"
                    />
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setCurrentPassword('');
                    setNewPassword('');
                    setPassError(null);
                    setChangePassOpen(true);
                  }}
                  className="w-full min-h-[56px] px-xl py-md flex items-center justify-between gap-md text-left hover:bg-light-outline/40 dark:hover:bg-dark-outline/40"
                >
                  <div className="flex items-center gap-md">
                    <Icon name="lock" size={22} />
                    <span className="font-body text-body-lg">Change password</span>
                  </div>
                  <Icon name="chevron_right" size={20} className="text-light-on-surface-muted" />
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    navigate('/welcome', { replace: true });
                  }}
                  className="w-full min-h-[56px] px-xl py-md flex items-center justify-between gap-md text-left hover:bg-light-outline/40 dark:hover:bg-dark-outline/40"
                >
                  <div className="flex items-center gap-md">
                    <Icon name="arrow_back" size={22} />
                    <span className="font-body text-body-lg">Log out</span>
                  </div>
                  <Icon name="chevron_right" size={20} className="text-light-on-surface-muted" />
                </button>

                <button
                  type="button"
                  onClick={() => setDeleteAccountOpen(true)}
                  className="w-full min-h-[56px] px-xl py-md flex items-center justify-between gap-md text-left text-light-expense-text dark:text-dark-expense-text hover:bg-light-outline/40 dark:hover:bg-dark-outline/40"
                >
                  <div className="flex items-center gap-md">
                    <Icon name="delete" size={22} />
                    <span className="font-body text-body-lg">Delete account</span>
                  </div>
                  <Icon name="chevron_right" size={20} />
                </button>
              </>
            )}
          </Card>
        </section>
      </main>

      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleImportFile(file);
          e.target.value = '';
        }}
      />

      {/* Profile Edit Sheet */}
      <BottomSheet open={profileOpen} onClose={() => setProfileOpen(false)} title="Edit profile">
        <div className="flex flex-col gap-md">
          <label className="flex flex-col gap-xs">
            <span className="text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Name
            </span>
            <TextInputPill value={draftName} onChange={(e) => setDraftName(e.target.value)} />
          </label>
          <label className="flex flex-col gap-xs">
            <span className="text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">
              Email (optional)
            </span>
            <TextInputPill
              type="email"
              value={draftEmail}
              onChange={(e) => setDraftEmail(e.target.value)}
            />
          </label>
          <Button
            fullWidth
            size="lg"
            onClick={async () => {
              await updateSettings({ userName: draftName.trim(), userEmail: draftEmail.trim() });
              setProfileOpen(false);
              showToast('Profile saved', 'success');
            }}
          >
            Save profile
          </Button>
        </div>
      </BottomSheet>

      {/* Export Sheet */}
      <BottomSheet open={exportOpen} onClose={() => setExportOpen(false)} title="Export data">
        <div className="flex flex-col gap-sm">
          <Button fullWidth size="lg" leadingIcon={<Icon name="download" size={18} />} onClick={handleExportCsv}>
            Download CSV
          </Button>
          <Button
            fullWidth
            size="lg"
            variant="secondary"
            leadingIcon={<Icon name="download" size={18} />}
            onClick={() => void handleExportJson()}
          >
            Download JSON backup
          </Button>
        </div>
      </BottomSheet>

      {/* Clear All Confirmation */}
      <ModalDialog
        open={clearOpen}
        onClose={() => setClearOpen(false)}
        title="Clear all data?"
        description="This permanently deletes all transactions, budgets, split bills, and debts from Miskino. Export a backup first if you need it."
        actions={
          <>
            <Button
              variant="danger"
              fullWidth
              onClick={async () => {
                await clearAllData();
                setClearOpen(false);
                showToast('All data cleared', 'success');
              }}
            >
              Yes, clear everything
            </Button>
            <Button variant="secondary" fullWidth onClick={() => setClearOpen(false)}>
              Cancel
            </Button>
          </>
        }
      />

      {/* Change Password Sheet */}
      <BottomSheet
        open={changePassOpen}
        onClose={() => setChangePassOpen(false)}
        title="Change password"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (passSaving) return;
            setPassError(null);
            if (!currentPassword) {
              setPassError('Enter your current password');
              return;
            }
            if (!isValidPassword(newPassword)) {
              setPassError('New password must be at least 8 characters');
              return;
            }
            setPassSaving(true);
            try {
              await changePassword(currentPassword, newPassword);
              setChangePassOpen(false);
              showToast('Password updated', 'success');
            } catch (err) {
              setPassError(err instanceof Error ? err.message : 'Could not update password');
            } finally {
              setPassSaving(false);
            }
          }}
          className="flex flex-col gap-md pb-md"
        >
          <AuthInputPill
            id="settingsCurrentPass"
            label="Current password"
            icon="lock"
            isPassword
            autoComplete="current-password"
            placeholder="Enter current password"
            value={currentPassword}
            onChange={(e) => {
              setCurrentPassword(e.target.value);
              if (passError) setPassError(null);
            }}
          />
          <AuthInputPill
            id="settingsNewPass"
            label="New password"
            icon="lock"
            isPassword
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={newPassword}
            onChange={(e) => {
              setNewPassword(e.target.value);
              if (passError) setPassError(null);
            }}
            error={passError}
          />
          <Button type="submit" fullWidth size="lg" disabled={passSaving} className="mt-xs">
            {passSaving ? 'Updating...' : 'Save new password'}
          </Button>
        </form>
      </BottomSheet>

      {/* Delete Account Confirmation */}
      <ModalDialog
        open={deleteAccountOpen}
        onClose={() => setDeleteAccountOpen(false)}
        title="Delete account?"
        description="This permanently removes your local account and all transactions, budgets, and split bills tied to it."
        actions={
          <>
            <Button
              variant="danger"
              fullWidth
              onClick={async () => {
                await deleteAccount();
                setDeleteAccountOpen(false);
                navigate('/welcome', { replace: true });
              }}
            >
              Yes, delete account
            </Button>
            <Button variant="secondary" fullWidth onClick={() => setDeleteAccountOpen(false)}>
              Cancel
            </Button>
          </>
        }
      />
    </AppShell>
  );
}
