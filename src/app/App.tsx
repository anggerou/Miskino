import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { resolveDocumentTitle } from '../lib/navigation';
import { subscribeMultiTabEvents } from '../lib/multiTabSync';
import { useDataStore } from '../stores/useDataStore';
import { useSplitStore } from '../stores/useSplitStore';
import { useUiStore } from '../stores/useUiStore';
import { PhoneViewportFrame } from './PhoneViewportFrame';
import { ToastViewport } from '../components/ui';
import { HomePage } from '../features/home/HomePage';
import { HistoryPage } from '../features/history/HistoryPage';
import { TransactionDetailPage } from '../features/history/TransactionDetailPage';
import { AddTransactionPage } from '../features/add/AddTransactionPage';
import { AddSavedPage } from '../features/add/AddSavedPage';
import { VoiceAddPage } from '../features/add/VoiceAddPage';
import { BudgetPage } from '../features/budget/BudgetPage';
import { InsightsPage } from '../features/insights/InsightsPage';
import { ScanCameraPage } from '../features/scan/ScanCameraPage';
import { ScanReviewPage } from '../features/scan/ScanReviewPage';
import { ScanProcessingPage } from '../features/scan/ScanProcessingPage';
import { ScanResultPage } from '../features/scan/ScanResultPage';
import { ScanSplitItemsPage } from '../features/scan/ScanSplitItemsPage';
import { ScanErrorPage } from '../features/scan/ScanErrorPage';
import { ScanSavedPage } from '../features/scan/ScanSavedPage';
import { SplitPeoplePage } from '../features/split/SplitPeoplePage';
import { SplitItemsPage } from '../features/split/SplitItemsPage';
import { SplitSharedItemPage } from '../features/split/SplitSharedItemPage';
import { SplitFeesPage } from '../features/split/SplitFeesPage';
import { SplitSummaryPage } from '../features/split/SplitSummaryPage';
import { SplitRecordPage } from '../features/split/SplitRecordPage';
import { SplitSavedPage } from '../features/split/SplitSavedPage';
import { MoneyOwedPage } from '../features/money-owed/MoneyOwedPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { WalletsPage } from '../features/wallets/WalletsPage';
import { CameraDebugPage } from '../features/debug/CameraDebugPage';
import { OnboardingPage } from '../features/onboarding/OnboardingPage';
import { OnboardingSetupPage } from '../features/onboarding/OnboardingSetupPage';
import { useAuthStore } from '../stores/useAuthStore';
import { RequireAuth, RedirectIfAuthed } from '../features/auth/RouteGuards';
import { AuthWelcomePage } from '../features/auth/AuthWelcomePage';
import { AuthRegisterPage } from '../features/auth/AuthRegisterPage';
import { AuthLoginPage } from '../features/auth/AuthLoginPage';
import { AuthForgotPasswordPage } from '../features/auth/AuthForgotPasswordPage';
import { AuthPasswordUpdatedPage } from '../features/auth/AuthPasswordUpdatedPage';
import { AuthSuccessPage } from '../features/auth/AuthSuccessPage';

function AppInit({ children }: { children: React.ReactNode }) {
  const initAuth = useAuthStore((s) => s.initAuth);
  const location = useLocation();

  useEffect(() => {
    void initAuth();
  }, [initAuth]);

  useEffect(() => {
    document.title = resolveDocumentTitle(location.pathname);
  }, [location.pathname]);

  useEffect(() => {
    const onContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('input, textarea, [contenteditable="true"], [contenteditable=""], .selectable')) {
        return;
      }
      e.preventDefault();
    };
    document.addEventListener('contextmenu', onContextMenu);
    return () => document.removeEventListener('contextmenu', onContextMenu);
  }, []);

  useEffect(() => {
    return subscribeMultiTabEvents((event) => {
      if (event.type === 'TX_UPDATED') {
        void useDataStore.getState().refresh?.();
      } else if (event.type === 'AUTH_LOGOUT') {
        void useAuthStore.getState().logout?.();
      } else if (event.type === 'SPLIT_DRAFT_UPDATED') {
        void useSplitStore.persist.rehydrate();
        useUiStore.getState().showToast('Updated in another tab', 'info');
      } else if (event.type === 'DB_VERSION_CHANGE') {
        useUiStore.getState().showToast('App updated in another tab. Please reload.', 'info');
      }
    });
  }, []);

  return <>{children}</>;
}

export function App() {
  return (
    <BrowserRouter>
      <PhoneViewportFrame>
        <AppInit>
          <ToastViewport />
          <Routes>
            <Route element={<RedirectIfAuthed />}>
              <Route path="/welcome" element={<AuthWelcomePage />} />
              <Route path="/register" element={<AuthRegisterPage />} />
              <Route path="/login" element={<AuthLoginPage />} />
              <Route path="/forgot-password" element={<AuthForgotPasswordPage />} />
            </Route>

            <Route path="/auth/password-updated" element={<AuthPasswordUpdatedPage />} />
            <Route path="/debug/camera" element={<CameraDebugPage />} />

            <Route element={<RequireAuth />}>
              <Route path="/auth/success" element={<AuthSuccessPage />} />
              <Route path="/onboarding" element={<OnboardingPage />} />
              <Route path="/onboarding/setup" element={<OnboardingSetupPage />} />
              <Route path="/" element={<HomePage />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/transaction/:id" element={<TransactionDetailPage />} />
              <Route path="/add" element={<AddTransactionPage />} />
              <Route path="/add/saved" element={<AddSavedPage />} />
              <Route path="/add/voice" element={<VoiceAddPage />} />
              <Route path="/scan" element={<ScanCameraPage />} />
              <Route path="/scan/review" element={<ScanReviewPage />} />
              <Route path="/scan/processing" element={<ScanProcessingPage />} />
              <Route path="/scan/result" element={<ScanResultPage />} />
              <Route path="/scan/split-items" element={<ScanSplitItemsPage />} />
              <Route path="/scan/error" element={<ScanErrorPage />} />
              <Route path="/scan/saved" element={<ScanSavedPage />} />
              <Route path="/budget" element={<BudgetPage />} />
              <Route path="/insights" element={<InsightsPage />} />
              <Route path="/split/people" element={<SplitPeoplePage />} />
              <Route path="/split/items" element={<SplitItemsPage />} />
              <Route path="/split/shared-item/:itemId" element={<SplitSharedItemPage />} />
              <Route path="/split/fees" element={<SplitFeesPage />} />
              <Route path="/split/summary" element={<SplitSummaryPage />} />
              <Route path="/split/record" element={<SplitRecordPage />} />
              <Route path="/split/saved" element={<SplitSavedPage />} />
              <Route path="/money-owed" element={<MoneyOwedPage />} />
              <Route path="/wallets" element={<WalletsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
          </Routes>
        </AppInit>
      </PhoneViewportFrame>
    </BrowserRouter>
  );
}
