import { create } from 'zustand';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface ToastItem {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'warning';
}

interface UiState {
  theme: ThemeMode;
  toast: ToastItem | null;
  setTheme: (theme: ThemeMode) => void;
  showToast: (message: string, tone?: ToastItem['tone']) => void;
  clearToast: () => void;
}

function readInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem('miskino_theme');
    if (saved === 'dark' || saved === 'light' || saved === 'system') return saved;
  } catch {
    // ignore storage errors
  }
  return 'light';
}

export function applyThemeClass(theme: ThemeMode) {
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = theme === 'dark' || (theme === 'system' && prefersDark);
  document.documentElement.classList.toggle('dark', isDark);
  try {
    localStorage.setItem('miskino_theme', theme);
  } catch {
    // ignore storage errors
  }
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;

export const useUiStore = create<UiState>((set) => ({
  theme: readInitialTheme(),
  toast: null,
  setTheme: (theme) => {
    applyThemeClass(theme);
    set({ theme });
  },
  showToast: (message, tone = 'info') => {
    if (toastTimer) clearTimeout(toastTimer);
    const id = Date.now();
    set({ toast: { id, message, tone } });
    toastTimer = setTimeout(() => {
      set((state) => (state.toast?.id === id ? { toast: null } : state));
    }, 2800);
  },
  clearToast: () => {
    if (toastTimer) clearTimeout(toastTimer);
    set({ toast: null });
  },
}));
