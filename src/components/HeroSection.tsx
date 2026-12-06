import { useEffect, useState } from 'react';
import { BARBERSHOP_INFO } from '../data/barbershop';
import { getOpenStatus } from '../lib/date';
import { BrandLogo } from './BrandLogo';

interface HeroSectionProps {
  onOpenBooking: () => void;
  onScrollToServices: () => void;
}

export function HeroSection({
  onOpenBooking,
  onScrollToServices,
}: HeroSectionProps) {
  const [openStatus, setOpenStatus] = useState(() => getOpenStatus());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setOpenStatus(getOpenStatus());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section id="top" className="px-4 pt-8 pb-8 sm:px-6 sm:pt-14 sm:pb-12">
      <div className="mx-auto max-w-4xl">
        <div className="rounded-lg border border-black/10 bg-white/85 p-5 backdrop-blur-md transition-colors duration-300 dark:border-white/10 dark:bg-[#09090B]/85 sm:p-8">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-3">
                <BrandLogo size="lg" className="sm:hidden" />
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500 dark:text-zinc-400">
                    Барбершоп / м. Марьино
                  </div>
                  <h1 className="mt-1 font-display text-4xl font-bold uppercase leading-none tracking-[0.04em] text-zinc-950 dark:text-white sm:text-6xl">
                    {BARBERSHOP_INFO.heroHeadline}
                  </h1>
                </div>
              </div>

              <p className="mt-4 max-w-md text-sm leading-relaxed text-zinc-700 dark:text-zinc-300 sm:text-[15px]">
                {BARBERSHOP_INFO.heroSlogan}
              </p>

              <div className="mt-5 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={onOpenBooking}
                  className="inline-flex h-11 flex-1 items-center justify-center rounded-md bg-zinc-950 px-5 text-sm font-semibold text-white hover:bg-zinc-800 active:scale-[0.99] dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 transition-colors touch-manipulation sm:flex-none"
                >
                  Записаться
                </button>
                <button
                  type="button"
                  onClick={onScrollToServices}
                  className="inline-flex h-11 items-center justify-center rounded-md border border-black/15 px-5 text-sm font-medium text-zinc-900 hover:bg-black/5 dark:border-white/15 dark:text-zinc-100 dark:hover:bg-white/10 transition-colors touch-manipulation"
                >
                  Прайс-лист
                </button>
              </div>
            </div>

            <div className="hidden shrink-0 sm:block">
              <BrandLogo size="xl" />
            </div>
          </div>

          <div className="mt-6 grid gap-3 border-t border-black/10 pt-4 text-xs dark:border-white/10 sm:grid-cols-3 sm:gap-4">
            <div>
              <div className="text-zinc-500 dark:text-zinc-500">Адрес</div>
              <div className="mt-0.5 font-medium text-zinc-950 dark:text-white">
                {BARBERSHOP_INFO.addressShort}
              </div>
            </div>
            <div>
              <div className="text-zinc-500 dark:text-zinc-500">Время работы</div>
              <div className="mt-0.5 font-medium text-zinc-950 dark:text-white">
                10:00–22:00{' '}
                <span className="font-normal text-zinc-500 dark:text-zinc-400">
                  ({openStatus.isOpen ? 'открыто' : 'закрыто'})
                </span>
              </div>
            </div>
            <div>
              <div className="text-zinc-500 dark:text-zinc-500">Телефон</div>
              <a
                href={BARBERSHOP_INFO.phoneHref}
                className="mt-0.5 inline-block font-mono font-medium text-zinc-950 hover:underline dark:text-white"
              >
                {BARBERSHOP_INFO.phoneDisplay}
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
