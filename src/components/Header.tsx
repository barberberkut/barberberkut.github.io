import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { BARBERSHOP_INFO } from '../data/barbershop';

export function Header() {
  const { isDark, toggleTheme } = useTheme();

  return (
    <header className="relative z-20 w-full px-4 pt-3 sm:px-6 sm:pt-4">
      <div className="surface-fade mx-auto flex min-h-[52px] max-w-4xl items-center justify-between gap-4 rounded-2xl px-4 sm:px-5">
        <a
          href="#top"
          className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-[#191612] dark:text-[#F7F5F0] focus:outline-none"
        >
          <span>{BARBERSHOP_INFO.brandName}</span>
          <span className="hidden text-[11px] font-normal normal-case tracking-normal text-[#191612]/55 dark:text-[#F7F5F0]/55 sm:inline">
            Люблинская, 102А
          </span>
        </a>

        <nav
          aria-label="Навигация"
          className="hidden md:flex items-center gap-6 text-[13px] font-medium text-[#191612]/70 dark:text-[#F7F5F0]/70"
        >
          <a
            href="#services"
            className="hover:text-[#191612] dark:hover:text-[#F7F5F0] transition-colors"
          >
            Услуги
          </a>
          <a
            href="#barbers"
            className="hover:text-[#191612] dark:hover:text-[#F7F5F0] transition-colors"
          >
            Мастера
          </a>
          <a
            href="#contacts"
            className="hover:text-[#191612] dark:hover:text-[#F7F5F0] transition-colors"
          >
            Контакты
          </a>
        </nav>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Светлая тема' : 'Тёмная тема'}
          title={isDark ? 'Светлая тема' : 'Тёмная тема'}
          className="btn-ghost-fade flex h-9 w-9 items-center justify-center rounded-2xl touch-manipulation"
        >
          {isDark ? (
            <Sun className="h-4 w-4 text-[#E6B875]" strokeWidth={1.75} />
          ) : (
            <Moon className="h-4 w-4 text-[#6E491E]" strokeWidth={1.75} />
          )}
        </button>
      </div>
    </header>
  );
}
