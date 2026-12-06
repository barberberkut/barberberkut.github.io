import { useEffect, useState } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { BARBERSHOP_INFO } from '../data/barbershop';
import { BrandLogo } from './BrandLogo';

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
  const [hasScrolled, setHasScrolled] = useState(false);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 360,
    damping: 40,
    restDelta: 0.0005,
  });

  useEffect(() => {
    const onScroll = () => setHasScrolled(window.scrollY > 6);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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
        if (window.scrollY < 100) {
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
        rootMargin: '-20% 0px -55% 0px',
        threshold: [0.05, 0.25, 0.5, 0.75],
      }
    );

    for (const sec of sections) observer.observe(sec);
    return () => observer.disconnect();
  }, []);

  return (
    <header className="bar-solid sticky top-0 z-30 w-full border-b shadow-[0_1px_0_rgba(24,24,27,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.45)]">
      <div className="mx-auto flex h-[52px] max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
        <a
          href="#top"
          onClick={() => setActiveId(null)}
          className="flex items-center gap-2.5 text-sm font-semibold uppercase tracking-[0.2em] text-[#18181B] focus:outline-none dark:text-[#F4F4F5]"
        >
          <BrandLogo size="sm" />
          <span>{BARBERSHOP_INFO.brandName}</span>
          <span className="hidden text-[11px] font-normal normal-case tracking-normal text-[#78716C] dark:text-[#76767F] sm:inline">
            м. Марьино
          </span>
        </a>

        <nav
          aria-label="Навигация"
          className="hidden items-center gap-1 text-[13px] font-medium md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeId === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                onClick={() => setActiveId(item.id)}
                className={[
                  'relative rounded-lg px-3 py-1.5 transition-colors duration-150',
                  isActive
                    ? 'text-[#18181B] dark:text-[#F4F4F5]'
                    : 'text-[#57534E] hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5]',
                ].join(' ')}
              >
                {isActive && (
                  <motion.span
                    layoutId="header-nav-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    className="surface-inset absolute inset-0 -z-10 rounded-lg"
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
          className="btn-secondary flex h-9 w-9 items-center justify-center rounded-xl touch-manipulation"
        >
          <motion.span
            key={isDark ? 'sun' : 'moon'}
            initial={{ rotate: -20, opacity: 0, scale: 0.88 }}
            animate={{ rotate: 0, opacity: 1, scale: 1 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center justify-center"
          >
            {isDark ? (
              <Sun className="h-4 w-4 text-[#C88A3B]" strokeWidth={1.8} />
            ) : (
              <Moon className="h-4 w-4 text-[#18181B]" strokeWidth={1.8} />
            )}
          </motion.span>
        </button>
      </div>

      {/* Плотная 2px нить прогресса скролла */}
      <motion.span
        aria-hidden="true"
        style={{ scaleX }}
        className={[
          'pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left bg-[#B5792E] transition-opacity duration-150 dark:bg-[#C88A3B]',
          hasScrolled ? 'opacity-100' : 'opacity-0',
        ].join(' ')}
      />
    </header>
  );
}
