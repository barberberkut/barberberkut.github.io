import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';
import type { Theme } from '../types';

const STORAGE_KEY = 'berkut-theme';

interface ThemeToggleCoords {
  clientX?: number;
  clientY?: number;
}

interface ThemeContextValue {
  theme: Theme;
  isDark: boolean;
  setTheme: (next: Theme) => void;
  toggleTheme: (event?: ThemeToggleCoords) => void;
}

type ViewTransitionHandle = {
  ready: Promise<void>;
};

type DocumentWithTransition = Document & {
  startViewTransition?: (update: () => void) => ViewTransitionHandle;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'dark';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore storage errors
  }
  return 'dark';
}

function applyThemeToDom(next: Theme) {
  const root = document.documentElement;
  root.classList.remove('dark', 'light');
  root.classList.add(next);

  const meta = document.getElementById('theme-color-meta');
  if (meta) {
    meta.setAttribute('content', next === 'dark' ? '#0A0A0B' : '#F4F1EA');
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // ignore storage errors
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(getInitialTheme);

  useEffect(() => {
    applyThemeToDom(theme);
  }, [theme]);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(
    (event?: ThemeToggleCoords) => {
      const next: Theme = theme === 'dark' ? 'light' : 'dark';
      const doc = document as DocumentWithTransition;
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      if (typeof doc.startViewTransition !== 'function' || prefersReduced) {
        setThemeState(next);
        return;
      }

      const x =
        typeof event?.clientX === 'number' && event.clientX > 0
          ? event.clientX
          : window.innerWidth - 40;
      const y =
        typeof event?.clientY === 'number' && event.clientY > 0
          ? event.clientY
          : 40;
      const maxRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      try {
        const transition = doc.startViewTransition(() => {
          flushSync(() => {
            setThemeState(next);
          });
          applyThemeToDom(next);
        });

        transition.ready
          .then(() => {
            document.documentElement.animate(
              {
                clipPath: [
                  `circle(0px at ${x}px ${y}px)`,
                  `circle(${maxRadius}px at ${x}px ${y}px)`,
                ],
              },
              {
                duration: 460,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                pseudoElement: '::view-transition-new(root)',
              }
            );
          })
          .catch(() => {
            // graceful fallback
          });
      } catch {
        setThemeState(next);
      }
    },
    [theme]
  );

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      isDark: theme === 'dark',
      setTheme,
      toggleTheme,
    }),
    [theme, setTheme, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme должен вызываться внутри <ThemeProvider>');
  }
  return ctx;
}
