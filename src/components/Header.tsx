import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { BARBERSHOP_INFO } from '../data/barbershop';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  onOpenBooking: () => void;
  selectedCount: number;
}

export function Header({ onOpenBooking, selectedCount }: HeaderProps) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-30 w-full border-b border-black/10 bg-white/85 backdrop-blur-md transition-colors duration-300 dark:border-white/10 dark:bg-[#09090B]/85">
      <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-4 px-4 sm:px-6">
        <a
          href="#top"
          className="flex items-center gap-2.5 focus:outline-none focus-visible:underline"
        >
          <BrandLogo size="sm" />
          <span className="font-display text-base font-bold uppercase tracking-[0.16em] text-zinc-950 dark:text-white">
            {BARBERSHOP_INFO.brandName}
          </span>
        </a>

        <nav
          aria-label="Навигация"
          className="hidden md:flex items-center gap-6 text-[13px] font-medium text-zinc-600 dark:text-zinc-400"
        >
          <a
            href="#services"
            className="hover:text-zinc-950 dark:hover:text-white transition-colors"
          >
            Услуги
          </a>
          <a
            href="#barbers"
            className="hover:text-zinc-950 dark:hover:text-white transition-colors"
          >
            Мастера
          </a>
          <a
            href="#contacts"
            className="hover:text-zinc-950 dark:hover:text-white transition-colors"
          >
            Контакты
          </a>
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenBooking}
            className="hidden md:inline-flex h-9 items-center gap-1.5 rounded-md bg-zinc-950 px-3.5 text-[13px] font-semibold text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 transition-colors"
          >
            <span>Записаться</span>
            {selectedCount > 0 && (
              <span className="font-mono text-[11px] opacity-75">
                ({selectedCount})
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Светлая тема' : 'Тёмная тема'}
            title={isDark ? 'Светлая тема' : 'Тёмная тема'}
            className="flex h-9 w-9 items-center justify-center rounded-md border border-black/15 text-zinc-800 hover:bg-black/5 dark:border-white/15 dark:text-zinc-200 dark:hover:bg-white/10 transition-colors touch-manipulation"
          >
            {isDark ? (
              <Sun className="h-4 w-4" strokeWidth={1.75} />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.75} />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
