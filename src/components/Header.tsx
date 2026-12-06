import { AnimatePresence, motion } from 'framer-motion';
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
    <header className="sticky top-0 z-30 w-full px-3 pt-3 sm:px-6 sm:pt-4">
      <div
        className={[
          'mx-auto flex max-w-5xl items-center justify-between gap-3 rounded-2xl border px-3 py-2 sm:px-4',
          'backdrop-blur-md transition-colors duration-500',
          'bg-white/80 border-stone-200/80 text-[#18181B] shadow-sm shadow-stone-900/5',
          'dark:bg-zinc-950/75 dark:border-white/10 dark:text-[#FAFAFA] dark:shadow-black/30',
        ].join(' ')}
      >
        {/* Логотип + название */}
        <a
          href="#top"
          className="flex min-h-[44px] items-center gap-2.5 rounded-xl pr-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C88A3B]"
        >
          <BrandLogo size="sm" />
          <div className="leading-tight">
            <div className="font-display text-lg font-bold tracking-[0.14em] uppercase">
              {BARBERSHOP_INFO.brandName}
            </div>
            <div className="text-[11px] font-medium tracking-wide text-zinc-500 dark:text-zinc-400">
              Люблинская, 102А
            </div>
          </div>
        </a>

        {/* Десктоп-навигация */}
        <nav
          aria-label="Навигация по сайту"
          className="hidden md:flex items-center gap-1 text-sm font-medium"
        >
          {[
            { href: '#services', label: 'Услуги' },
            { href: '#barbers', label: 'Мастера' },
            { href: '#contacts', label: 'Контакты' },
          ].map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-xl px-3.5 py-2 text-zinc-600 hover:text-[#18181B] hover:bg-stone-200/50 dark:text-zinc-300 dark:hover:text-[#FAFAFA] dark:hover:bg-white/5 transition-colors duration-200"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Правая часть: кнопка записи на десктопе + переключатель темы */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenBooking}
            className="hidden md:inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-white bg-[#A66E28] hover:bg-[#8E5D20] dark:bg-[#C88A3B] dark:hover:bg-[#D69B4D] dark:text-zinc-950 transition-colors duration-200 shadow-bronze-light dark:shadow-bronze"
          >
            <span>Записаться</span>
            {selectedCount > 0 && (
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-black/20 dark:bg-black/25 px-1.5 font-mono text-[11px] font-bold">
                {selectedCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Включить светлую тему' : 'Включить тёмную тему'}
            title={isDark ? 'Светлая тема' : 'Тёмная тема'}
            className={[
              'relative flex h-12 w-12 items-center justify-center rounded-xl border',
              'transition-colors duration-500 touch-manipulation active:scale-95',
              'bg-stone-100/80 border-stone-300/70 text-[#A66E28] hover:bg-stone-200/70',
              'dark:bg-white/[0.06] dark:border-white/10 dark:text-[#C88A3B] dark:hover:bg-white/[0.12]',
            ].join(' ')}
          >
            <AnimatePresence mode="wait" initial={false}>
              {isDark ? (
                <motion.span
                  key="sun"
                  initial={{ rotate: -65, scale: 0.6, opacity: 0 }}
                  animate={{ rotate: 0, scale: 1, opacity: 1 }}
                  exit={{ rotate: 65, scale: 0.6, opacity: 0 }}
                  transition={{ duration: 0.22 }}
                  className="flex items-center justify-center"
                >
                  <Sun className="h-5 w-5" strokeWidth={2} />
                </motion.span>
              ) : (
                <motion.span
                  key="moon"
                  initial={{ rotate: 65, scale: 0.6, opacity: 0 }}
                  animate={{ rotate: 0, scale: 1, opacity: 1 }}
                  exit={{ rotate: -65, scale: 0.6, opacity: 0 }}
                  transition={{ duration: 0.22 }}
                  className="flex items-center justify-center"
                >
                  <Moon className="h-5 w-5" strokeWidth={2} />
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>
      </div>
    </header>
  );
}
