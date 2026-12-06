import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowRight, Clock, MapPin, Scissors } from 'lucide-react';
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
    <section
      id="top"
      className="relative flex min-h-[calc(100dvh-76px)] flex-col justify-between px-4 pb-28 pt-5 sm:px-6 sm:pt-10 md:pb-16"
    >
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center">
        <div className="grid items-center gap-8 md:grid-cols-[1.25fr_0.75fr]">
          {/* Основной контент */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-start"
          >
            {/* Мобильный логотип + статус работы */}
            <div className="mb-5 flex w-full items-center gap-4 md:mb-6">
              <div className="md:hidden">
                <BrandLogo size="lg" />
              </div>
              <div className="flex flex-col items-start gap-2">
                <div
                  className={[
                    'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold backdrop-blur-md transition-colors duration-500',
                    'bg-white/80 border-stone-200/80 text-zinc-800',
                    'dark:bg-zinc-950/75 dark:border-white/10 dark:text-zinc-200',
                  ].join(' ')}
                >
                  <span
                    className={[
                      'h-2 w-2 rounded-full',
                      openStatus.isOpen
                        ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.85)]'
                        : 'bg-[#A66E28] dark:bg-[#C88A3B]',
                    ].join(' ')}
                  />
                  <span>{openStatus.label}</span>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#A66E28] dark:text-[#C88A3B] transition-colors duration-500">
                  <Scissors className="h-3.5 w-3.5" />
                  Барбершоп · м. Марьино
                </span>
              </div>
            </div>

            {/* Главный заголовок */}
            <h1 className="font-display text-[2.45rem] leading-[0.98] font-bold uppercase tracking-[0.02em] text-[#18181B] dark:text-[#FAFAFA] sm:text-6xl lg:text-[4.2rem] transition-colors duration-500">
              <span className="text-[#A66E28] dark:text-[#C88A3B] transition-colors duration-500">
                БЕРКУТ
              </span>{' '}
              — ТЕРРИТОРИЯ ТОЧНОГО СТИЛЯ
            </h1>

            {/* Лаконичный слоган */}
            <p className="mt-4 max-w-xl text-[15px] font-medium leading-relaxed text-zinc-800 dark:text-zinc-200 sm:mt-5 sm:text-lg transition-colors duration-500">
              {BARBERSHOP_INFO.heroSlogan}
            </p>

            {/* Инфо-карточка адреса */}
            <div
              className={[
                'mt-6 flex w-full max-w-xl flex-col gap-2.5 rounded-2xl border p-3.5 sm:flex-row sm:items-center sm:gap-5 sm:p-4',
                'backdrop-blur-md transition-colors duration-500',
                'bg-white/80 border-stone-200/80',
                'dark:bg-zinc-950/75 dark:border-white/10',
              ].join(' ')}
            >
              <div className="flex items-start gap-2.5 text-sm">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#A66E28] dark:text-[#C88A3B]" />
                <div className="leading-snug">
                  <div className="font-semibold text-[#18181B] dark:text-[#FAFAFA]">
                    {BARBERSHOP_INFO.addressShort}
                  </div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400">
                    {BARBERSHOP_INFO.buildingNote}
                  </div>
                </div>
              </div>

              <div className="hidden h-8 w-px bg-stone-200 dark:bg-white/10 sm:block" />

              <div className="flex items-center gap-2.5 text-sm">
                <Clock className="h-4 w-4 shrink-0 text-[#A66E28] dark:text-[#C88A3B]" />
                <div className="leading-snug">
                  <div className="font-semibold text-[#18181B] dark:text-[#FAFAFA]">
                    10:00 – 22:00
                  </div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400">
                    Без выходных
                  </div>
                </div>
              </div>
            </div>

            {/* Кнопки действий (высота >= 52px для управления одной рукой) */}
            <div className="mt-6 flex w-full flex-col gap-3 sm:max-w-xl sm:flex-row">
              <button
                type="button"
                onClick={onOpenBooking}
                className={[
                  'inline-flex min-h-[54px] flex-1 items-center justify-center gap-2.5 rounded-2xl px-6 text-[15px] font-bold',
                  'touch-manipulation active:scale-[0.98] transition-all duration-200',
                  'bg-[#A66E28] text-white hover:bg-[#8E5D20] shadow-bronze-light',
                  'dark:bg-[#C88A3B] dark:text-zinc-950 dark:hover:bg-[#D89D4E] dark:shadow-bronze',
                ].join(' ')}
              >
                <span>Записаться онлайн</span>
                <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
              </button>

              <button
                type="button"
                onClick={onScrollToServices}
                className={[
                  'inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl border px-6 text-[15px] font-semibold',
                  'backdrop-blur-md touch-manipulation active:scale-[0.98] transition-colors duration-300',
                  'bg-white/80 border-stone-200/80 text-[#18181B] hover:bg-white',
                  'dark:bg-zinc-950/75 dark:border-white/10 dark:text-[#FAFAFA] dark:hover:bg-zinc-900/80',
                ].join(' ')}
              >
                <span>Собрать услуги</span>
                <ArrowDown className="h-4 w-4 text-[#A66E28] dark:text-[#C88A3B]" />
              </button>
            </div>
          </motion.div>

          {/* Десктопный медальон с официальным логотипом */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="hidden md:flex flex-col items-center justify-center"
          >
            <div
              className={[
                'relative w-full max-w-[330px] rounded-[32px] border p-5 backdrop-blur-md transition-colors duration-500',
                'bg-white/80 border-stone-200/80 shadow-xl shadow-stone-900/10',
                'dark:bg-zinc-950/75 dark:border-white/10 dark:shadow-2xl dark:shadow-black/60',
              ].join(' ')}
            >
              <div className="overflow-hidden rounded-[22px] bg-[#060608] ring-1 ring-[#A66E28]/40 dark:ring-[#C88A3B]/45">
                <img
                  src={BARBERSHOP_INFO.logoWebp}
                  alt="Официальный логотип барбершопа БЕРКУТ"
                  onError={(e) => {
                    e.currentTarget.src = BARBERSHOP_INFO.logoFallback;
                  }}
                  className="aspect-square w-full object-cover"
                />
              </div>
              <div className="mt-4 flex items-center justify-between text-xs">
                <span className="font-mono uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
                  MSK · 109369
                </span>
                <span className="font-semibold text-[#A66E28] dark:text-[#C88A3B]">
                  м. Марьино · 2 мин
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Мягкий нижний ориентир скролла (на десктопе и высоких экранах) */}
      <div className="mx-auto mt-6 hidden w-full max-w-5xl items-center justify-between rounded-xl border border-stone-200/80 bg-white/75 px-4 py-2.5 text-xs text-zinc-700 backdrop-blur-md dark:border-white/10 dark:bg-zinc-950/70 dark:text-zinc-300 sm:flex transition-colors duration-500">
        <span>Мужская стрижка от 500 ₽ · Комплекс от 1 300 ₽</span>
        <a
          href="#services"
          className="inline-flex items-center gap-1.5 font-semibold text-[#A66E28] dark:text-[#C88A3B] hover:underline"
        >
          <span>Перейти к прайс-листу</span>
          <ArrowDown className="h-3.5 w-3.5" />
        </a>
      </div>
    </section>
  );
}
