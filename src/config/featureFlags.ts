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

const SCANNER_V2_KEY = 'miskino.flag.SCANNER_V2';
const CLOUD_OCR_KEY = 'miskino.flag.CLOUD_OCR';

export function getScannerV2Enabled(): boolean {
  if (typeof window === 'undefined') return isNewTabNavigationDefault();
  try {
    const raw = window.localStorage.getItem(SCANNER_V2_KEY);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
  } catch {
    // ignore
  }
  return isNewTabNavigationDefault();
}

export function setScannerV2Enabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SCANNER_V2_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore
  }
}

export interface CloudOcrConfig {
  enabled: boolean;
  apiKey: string;
  endpoint: string;
}

export function getCloudOcrConfig(): CloudOcrConfig {
  const fallback: CloudOcrConfig = {
    enabled: false,
    apiKey: '',
    endpoint: 'https://api.openai.com/v1/chat/completions',
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(CLOUD_OCR_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<CloudOcrConfig>;
    return {
      enabled: Boolean(parsed.enabled),
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
      endpoint: typeof parsed.endpoint === 'string' && parsed.endpoint ? parsed.endpoint : fallback.endpoint,
    };
  } catch {
    return fallback;
  }
}

export function setCloudOcrConfig(config: CloudOcrConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CLOUD_OCR_KEY, JSON.stringify(config));
  } catch {
    // ignore
  }
}

export type SmartReaderConsent = 'unset' | 'allowed' | 'offline_only';
const SMART_READER_CONSENT_KEY = 'miskino.scanner.consent';

export function getSmartReaderConsent(): SmartReaderConsent {
  if (typeof window === 'undefined') return 'unset';
  try {
    const raw = window.localStorage.getItem(SMART_READER_CONSENT_KEY);
    if (raw === 'allowed' || raw === 'offline_only') return raw;
  } catch {
    // ignore
  }
  return 'unset';
}

export function setSmartReaderConsent(value: SmartReaderConsent): void {
  if (typeof window === 'undefined') return;
  try {
    if (value === 'unset') {
      window.localStorage.removeItem(SMART_READER_CONSENT_KEY);
    } else {
      window.localStorage.setItem(SMART_READER_CONSENT_KEY, value);
    }
  } catch {
    // ignore
  }
}
