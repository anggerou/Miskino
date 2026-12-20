import type { NavigateFunction } from 'react-router-dom';
import { getNewTabNavigationEnabled } from '../config/featureFlags';
import { useUiStore } from '../stores/useUiStore';

export const ROUTE_PARENTS: Record<string, string> = {
  '/': '/',
  '/history': '/',
  '/transaction': '/history',
  '/add': '/',
  '/add/voice': '/',
  '/add/saved': '/',
  '/scan': '/',
  '/scan/review': '/scan',
  '/scan/processing': '/scan',
  '/scan/result': '/scan',
  '/scan/split-items': '/scan/result',
  '/scan/error': '/scan',
  '/scan/saved': '/',
  '/budget': '/',
  '/insights': '/',
  '/split/people': '/scan/result',
  '/split/items': '/split/people',
  '/split/shared-item': '/split/items',
  '/split/fees': '/split/items',
  '/split/summary': '/split/items',
  '/split/record': '/split/summary',
  '/split/saved': '/',
  '/money-owed': '/settings',
  '/settings': '/',
  '/welcome': '/welcome',
  '/register': '/welcome',
  '/login': '/welcome',
  '/forgot-password': '/login',
  '/onboarding': '/',
  '/onboarding/setup': '/onboarding',
};

export const ROUTE_TITLES: Record<string, string> = {
  '/': 'Home',
  '/history': 'History',
  '/transaction': 'Transaction detail',
  '/add': 'Add transaction',
  '/add/voice': 'Voice add',
  '/add/saved': 'Saved',
  '/scan': 'Scan receipt',
  '/scan/review': 'Check photo',
  '/scan/processing': 'Processing receipt',
  '/scan/result': 'Scan result',
  '/scan/split-items': 'Split items',
  '/scan/error': 'Scan error',
  '/scan/saved': 'Receipt saved',
  '/budget': 'Budget',
  '/insights': 'Insights',
  '/split/people': 'Split · People',
  '/split/items': 'Split · Items',
  '/split/shared-item': 'Split · Shared item',
  '/split/fees': 'Split · Tax & fees',
  '/split/summary': 'Split · Summary',
  '/split/record': 'Split · Record',
  '/split/saved': 'Split saved',
  '/money-owed': 'Money owed',
  '/settings': 'Settings',
  '/welcome': 'Welcome',
  '/register': 'Create account',
  '/login': 'Log in',
  '/forgot-password': 'Forgot password',
  '/onboarding': 'Onboarding',
  '/onboarding/setup': 'Setup',
};

export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    nav.standalone === true
  );
}

export function shouldOpenInNewTab(): boolean {
  return getNewTabNavigationEnabled() && !isStandalonePwa();
}

export function resolveParentRoute(pathname: string): string {
  if (ROUTE_PARENTS[pathname]) return ROUTE_PARENTS[pathname];
  if (pathname.startsWith('/transaction/')) return '/history';
  if (pathname.startsWith('/split/shared-item/')) return '/split/items';
  return '/';
}

export function resolveDocumentTitle(pathname: string): string {
  let label = ROUTE_TITLES[pathname];
  if (!label) {
    if (pathname.startsWith('/transaction/')) label = 'Transaction detail';
    else if (pathname.startsWith('/split/shared-item/')) label = 'Split · Shared item';
    else label = 'Savvr';
  }
  return label === 'Savvr' ? 'Savvr' : `${label} · Savvr`;
}

export function openPage(
  path: string,
  navigate?: NavigateFunction,
  options?: { sameTab?: boolean }
): void {
  if (!options?.sameTab && shouldOpenInNewTab()) {
    const opened = window.open(path, '_blank', 'noopener');
    if (opened) return;
    useUiStore.getState().showToast('Allow pop-ups to open pages in new tabs', 'info');
  }
  if (navigate) {
    navigate(path);
  } else {
    window.location.assign(path);
  }
}

export function navigateBack(pathname: string, navigate: NavigateFunction): void {
  if (window.history.length > 1 && !window.opener) {
    navigate(-1);
    return;
  }
  const parent = resolveParentRoute(pathname);
  navigate(parent, { replace: true });
}
