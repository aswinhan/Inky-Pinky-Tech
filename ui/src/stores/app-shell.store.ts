import { create } from "zustand";

export type ThemeMode = "light" | "dark";

export interface ActiveModal {
  id: string;
  payload?: Record<string, string>;
}

const THEME_STORAGE_KEY = "ipt-theme";

function readInitialTheme(): ThemeMode {
  if (typeof document !== "undefined") {
    return document.documentElement.classList.contains("dark") ? "dark" : "light";
  }
  return "light";
}

function applyThemeToDocument(theme: ThemeMode): void {
  if (typeof document === "undefined") {
    return;
  }
  document.documentElement.classList.toggle("dark", theme === "dark");
  document.documentElement.style.colorScheme = theme;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage errors (private mode / strict policies)
  }
}

interface AppShellState {
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  theme: ThemeMode;
  commandPaletteOpen: boolean;
  activeModal: ActiveModal | null;

  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileNavOpen: (open: boolean) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setCommandPaletteOpen: (open: boolean) => void;
  toggleCommandPalette: () => void;
  openModal: (id: string, payload?: Record<string, string>) => void;
  closeModal: () => void;
}

/**
 * Zustand store strictly for ephemeral cross-tree App-Shell UI chrome.
 * NEVER store server data, API responses, or auth tokens here (Pillar 7).
 */
export const useAppShellStore = create<AppShellState>((set) => ({
  sidebarCollapsed: false,
  mobileNavOpen: false,
  theme: readInitialTheme(),
  commandPaletteOpen: false,
  activeModal: null,

  toggleSidebar: () => {
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed }));
  },
  setSidebarCollapsed: (collapsed) => {
    set({ sidebarCollapsed: collapsed });
  },
  setMobileNavOpen: (open) => {
    set({ mobileNavOpen: open });
  },
  setTheme: (theme) => {
    applyThemeToDocument(theme);
    set({ theme });
  },
  toggleTheme: () => {
    set((state) => {
      const next: ThemeMode = state.theme === "dark" ? "light" : "dark";
      applyThemeToDocument(next);
      return { theme: next };
    });
  },
  setCommandPaletteOpen: (open) => {
    set({ commandPaletteOpen: open });
  },
  toggleCommandPalette: () => {
    set((state) => ({ commandPaletteOpen: !state.commandPaletteOpen }));
  },
  openModal: (id, payload) => {
    set({ activeModal: { id, payload } });
  },
  closeModal: () => {
    set({ activeModal: null });
  },
}));
