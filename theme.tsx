import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/* ==========================================================================
   Colour theme, shared by the club's apps. Dark by default. The system setting is
   deliberately not asked: the person's choice matters more, and is kept in
   localStorage under a key each app gives. The app's index.html has a tiny script
   that sets the attribute before the first paint, or a light theme would flash
   dark on every load. That script reads the same key, so it stays in the app.
   ========================================================================== */

export type Theme = 'dark' | 'light';

/** The browser's status bar. Matches --ox-background of each theme in tokens.css. */
const THEME_COLOR: Record<Theme, string> = {
  dark: '#181210',
  light: '#fff8f6',
};

const isTheme = (value: unknown): value is Theme => value === 'dark' || value === 'light';

export const storedTheme = (storageKey: string): Theme => {
  try {
    const saved = localStorage.getItem(storageKey);
    return isTheme(saved) ? saved : 'dark';
  } catch {
    return 'dark';
  }
};

const applyTheme = (theme: Theme): void => {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme]);
};

/** Two tabs of the app must not disagree on the theme. Returns the way to stop listening. */
export const listenForStorage = (storageKey: string, onTheme: (theme: Theme) => void): (() => void) => {
  const onStorage = (e: StorageEvent) => {
    if (e.key === storageKey && isTheme(e.newValue)) onTheme(e.newValue);
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
};

/**
 * Paper is white and a browser prints no backgrounds unless asked: the dark theme's cream text
 * would come out faint on it, so a printout borrows the light theme while it lasts. The colours
 * stay in tokens.css, written once. Returns the way to stop listening.
 */
export const lightWhilePrinting = (theme: Theme): (() => void) => {
  const root = document.documentElement;
  const toPaper = () => (root.dataset.theme = 'light');
  const back = () => (root.dataset.theme = theme);
  window.addEventListener('beforeprint', toPaper);
  window.addEventListener('afterprint', back);
  return () => {
    window.removeEventListener('beforeprint', toPaper);
    window.removeEventListener('afterprint', back);
  };
};

interface ThemeContextValue {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

/** `storageKey` is the app's own and equals the one in the app's index.html script. */
export const ThemeProvider: React.FC<{ storageKey: string; children: React.ReactNode }> = ({
  storageKey,
  children,
}) => {
  const [theme, setThemeState] = useState<Theme>(() => storedTheme(storageKey));

  const setTheme = useCallback(
    (next: Theme) => {
      setThemeState(next);
      applyTheme(next);
      try {
        localStorage.setItem(storageKey, next);
      } catch {
        /* not saved: the theme still applies until the end of the session */
      }
    },
    [storageKey],
  );

  useEffect(
    () =>
      listenForStorage(storageKey, (next) => {
        setThemeState(next);
        applyTheme(next);
      }),
    [storageKey],
  );

  useEffect(() => lightWhilePrinting(theme), [theme]);

  // A safeguard in case the script in index.html did not run
  useEffect(() => {
    applyTheme(theme);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      setTheme,
      toggleTheme: () => setTheme(theme === 'dark' ? 'light' : 'dark'),
    }),
    [theme, setTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = (): ThemeContextValue => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme called outside ThemeProvider');
  return ctx;
};
