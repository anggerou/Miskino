const FLAG_STORAGE_KEY = 'miskino.flag.NEW_TAB_NAVIGATION';

export function isNewTabNavigationDefault(): boolean {
  return Boolean(import.meta.env?.DEV);
}

export function getNewTabNavigationEnabled(): boolean {
  if (typeof window === 'undefined') return isNewTabNavigationDefault();
  try {
    const raw = window.localStorage.getItem(FLAG_STORAGE_KEY);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
  } catch {
    // ignore storage errors
  }
  return isNewTabNavigationDefault();
}

export function setNewTabNavigationEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FLAG_STORAGE_KEY, enabled ? 'true' : 'false');
    window.dispatchEvent(new CustomEvent('miskino:flag-change', { detail: { NEW_TAB_NAVIGATION: enabled } }));
  } catch {
    // ignore storage errors
  }
}

export const NEW_TAB_NAVIGATION = {
  get enabled() {
    return getNewTabNavigationEnabled();
  },
  set: setNewTabNavigationEnabled,
};
