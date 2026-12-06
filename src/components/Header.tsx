import { useEffect, useState } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { BARBERSHOP_INFO } from '../data/barbershop';

const NAV_ITEMS = [
  { id: 'services', label: 'Услуги', href: '#services' },
  { id: 'works', label: 'Работы', href: '#works' },
  { id: 'barbers', label: 'Мастера', href: '#barbers' },
  { id: 'contacts', label: 'Контакты', href: '#contacts' },
] as const;

type NavId = (typeof NAV_ITEMS)[number]['id'] | null;

export function Header() {
  const { isDark, toggleTheme } = useTheme();
  const [activeId, setActiveId] = useState<NavId>(null);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 320,
    damping: 36,
    restDelta: 0.0005,
  });

  useEffect(() => {
    const sections = NAV_ITEMS.map((item) => document.getElementById(item.id)).filter(
      (el): el is HTMLElement => el !== null
    );
    if (sections.length === 0) return;

    const visibleMap = new Map<string, number>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            visibleMap.set(entry.target.id, entry.intersectionRatio);
          } else {
            visibleMap.delete(entry.target.id);
          }
        }
        if (window.scrollY < 140) {
          setActiveId(null);
          return;
        }
        if (visibleMap.size === 0) return;
        let bestId: NavId = null;
        let bestRatio = -1;
        for (const item of NAV_ITEMS) {
          const ratio = visibleMap.get(item.id);
          if (ratio !== undefined && ratio > bestRatio) {
            bestRatio = ratio;
            bestId = item.id;
          }
        }
        if (bestId) setActiveId(bestId);
      },
      {
        rootMargin: '-22% 0px -52% 0px',
        threshold: [0.05, 0.25, 0.5, 0.75],
      }
    );

    for (const sec of sections) observer.observe(sec);
    return () => observer.disconnect();
  }, []);

  return (
    <header className="sticky top-0 z-30 w-full bg-gradient-to-b from-white via-white/75 to-transparent px-4 pt-3 pb-2 dark:from-[#060606] dark:via-[#060606]/75 dark:to-transparent sm:px-6 sm:pt-3.5">
      <div className="bar-fade relative mx-auto flex min-h-[52px] max-w-4xl items-center justify-between gap-3 overflow-hidden rounded-2xl px-4 sm:px-5">
        <a
          href="#top"
          onClick={() => setActiveId(null)}
          className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-[#0A0A0A] dark:text-white focus:outline-none"
        >
          <span>{BARBERSHOP_INFO.brandName}</span>
          <span className="hidden text-[11px] font-normal normal-case tracking-normal text-black/55 dark:text-white/55 sm:inline">
            Люблинская, 102А
          </span>
        </a>

        <nav
          aria-label="Навигация"
          className="hidden md:flex items-center gap-1 text-[13px] font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeId === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                onClick={() => setActiveId(item.id)}
                className={[
                  'relative rounded-xl px-3 py-1.5 transition-colors duration-200',
                  isActive
                    ? 'text-[#0A0A0A] dark:text-white'
                    : 'text-black/65 hover:text-black dark:text-white/65 dark:hover:text-white',
                ].join(' ')}
              >
                {isActive && (
                  <motion.span
                    layoutId="header-nav-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="surface-fade-soft absolute inset-0 -z-10 rounded-xl"
                  />
                )}
                {item.label}
              </a>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={(e) => toggleTheme(e)}
          aria-label={isDark ? 'Светлая тема' : 'Тёмная тема'}
          title={isDark ? 'Светлая тема' : 'Тёмная тема'}
          className="btn-ghost-fade flex h-9 w-9 items-center justify-center rounded-2xl touch-manipulation"
        >
          <motion.span
            key={isDark ? 'sun' : 'moon'}
            initial={{ rotate: -25, opacity: 0, scale: 0.85 }}
            animate={{ rotate: 0, opacity: 1, scale: 1 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center justify-center"
          >
            {isDark ? (
              <Sun className="h-4 w-4 text-white" strokeWidth={1.75} />
            ) : (
              <Moon className="h-4 w-4 text-black" strokeWidth={1.75} />
            )}
          </motion.span>
        </button>

        {/* Тонкая 1px нить прогресса скролла */}
        <motion.span
          aria-hidden="true"
          style={{ scaleX }}
          className="pointer-events-none absolute inset-x-3 bottom-0 h-px origin-left bg-gradient-to-r from-black/25 via-black/75 to-black dark:from-white/25 dark:via-white/75 dark:to-white"
        />
      </div>
    </header>
  );
}
