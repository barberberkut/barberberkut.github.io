import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { BARBERSHOP_INFO } from '../data/barbershop';
import { getOpenStatus } from '../lib/date';
import { BrandLogo } from './BrandLogo';

interface HeroSectionProps {
  onScrollToServices: () => void;
}

const EASE_LUX: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function HeroSection({ onScrollToServices }: HeroSectionProps) {
  const [openStatus, setOpenStatus] = useState(() => getOpenStatus());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setOpenStatus(getOpenStatus());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section id="top" className="px-4 pt-9 pb-4 sm:px-6 sm:pt-16 sm:pb-8">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-start gap-4 sm:items-center sm:gap-6">
          <BrandLogo />

          <div className="min-w-0 flex-1">
            {/* Журнальное появление текста строками (Masked Reveal) */}
            <div className="overflow-hidden">
              <motion.div
                initial={{ y: '115%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                transition={{ duration: 0.62, delay: 0.08, ease: EASE_LUX }}
                className="text-xs font-medium tracking-wide text-black/65 dark:text-white/65"
              >
                Барбершоп БЕРКУТ · м. Марьино
              </motion.div>
            </div>

            <div className="mt-1 overflow-hidden">
              <motion.h1
                initial={{ y: '112%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                transition={{ duration: 0.72, delay: 0.16, ease: EASE_LUX }}
                className="font-sans text-2xl font-semibold tracking-tight text-[#0A0A0A] dark:text-white"
              >
                {BARBERSHOP_INFO.heroHeadline}
              </motion.h1>
            </div>

            <div className="mt-2 overflow-hidden">
              <motion.p
                initial={{ y: '112%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                transition={{ duration: 0.72, delay: 0.26, ease: EASE_LUX }}
                className="max-w-2xl text-sm leading-relaxed text-black/75 dark:text-white/75"
              >
                {BARBERSHOP_INFO.heroSlogan}
              </motion.p>
            </div>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.72, delay: 0.34, ease: EASE_LUX }}
          className="surface-fade razor-sheen mt-6 rounded-3xl p-5 sm:mt-8 sm:p-6"
        >
          <div className="grid divide-y divide-black/10 text-sm dark:divide-white/10 sm:grid-cols-3 sm:items-center sm:divide-x sm:divide-y-0">
            <div className="pb-4 sm:pr-5 sm:pb-0">
              <div className="text-[11px] font-medium uppercase tracking-wider text-black/55 dark:text-white/55">
                Адрес
              </div>
              <div className="mt-1 font-medium text-[#0A0A0A] dark:text-white">
                {BARBERSHOP_INFO.addressShort}
              </div>
              <div className="mt-0.5 text-xs text-black/65 dark:text-white/65">
                {BARBERSHOP_INFO.buildingNote}
              </div>
            </div>

            <div className="py-4 sm:px-5 sm:py-0">
              <div className="text-[11px] font-medium uppercase tracking-wider text-black/55 dark:text-white/55">
                Режим работы
              </div>
              <div className="mt-1 font-medium text-[#0A0A0A] dark:text-white">
                Ежедневно, 10:00–22:00
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-xs text-black/70 dark:text-white/70">
                <span
                  aria-hidden="true"
                  className={[
                    'inline-block h-1.5 w-1.5 rounded-full',
                    openStatus.isOpen
                      ? 'bg-black dark:bg-white'
                      : 'bg-black/30 dark:bg-white/30',
                  ].join(' ')}
                />
                <span>
                  {openStatus.isOpen ? 'Открыто сейчас' : 'Сейчас закрыто'}
                </span>
              </div>
            </div>

            <div className="flex flex-col pt-4 sm:items-end sm:pl-5 sm:pt-0">
              <div className="text-[11px] font-medium uppercase tracking-wider text-black/55 dark:text-white/55">
                Телефон
              </div>
              <a
                href={BARBERSHOP_INFO.phoneHref}
                className="mt-1 font-mono text-sm font-medium tabular-nums text-[#0A0A0A] hover:underline dark:text-white"
              >
                {BARBERSHOP_INFO.phoneDisplay}
              </a>
              <button
                type="button"
                onClick={onScrollToServices}
                className="mt-1 w-fit text-xs font-medium text-black/70 underline underline-offset-4 hover:text-black dark:text-white/70 dark:hover:text-white transition-colors"
              >
                Выбрать услуги ниже
              </button>
            </div>
          </div>
        </motion.div>

        {/* Живой минималистичный индикатор прокрутки */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.7, delay: 0.65 }}
          className="mt-5 flex justify-center sm:mt-7"
        >
          <button
            type="button"
            onClick={onScrollToServices}
            aria-label="Перейти к услугам"
            className="group flex h-10 w-10 items-center justify-center focus:outline-none touch-manipulation"
          >
            <span className="relative block h-8 w-px overflow-hidden bg-black/15 dark:bg-white/15">
              <span className="scroll-indicator-pulse absolute inset-x-0 top-0 h-3.5 bg-gradient-to-b from-transparent via-black to-transparent dark:via-white" />
            </span>
          </button>
        </motion.div>
      </div>
    </section>
  );
}
