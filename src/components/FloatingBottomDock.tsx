import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, CalendarCheck, Navigation, Phone } from 'lucide-react';
import { BARBERSHOP_INFO, formatPrice } from '../data/barbershop';

interface FloatingBottomDockProps {
  selectedCount: number;
  totalPrice: number;
  totalDuration: number;
  onOpenBooking: () => void;
  hidden?: boolean;
}

export function FloatingBottomDock({
  selectedCount,
  totalPrice,
  totalDuration,
  onOpenBooking,
  hidden = false,
}: FloatingBottomDockProps) {
  if (hidden) return null;

  return (
    <>
      {/* МОБИЛЬНЫЙ FLOATING BOTTOM DOCK + ВЫЕЗЖАЮЩАЯ ПЛАШКА «ИТОГО» */}
      <div className="fixed inset-x-0 bottom-0 z-30 pointer-events-none px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
        <div className="mx-auto flex max-w-md flex-col gap-2">
          <AnimatePresence>
            {selectedCount > 0 && (
              <motion.button
                key="mobile-summary-bar"
                type="button"
                initial={{ opacity: 0, y: 20, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 18, scale: 0.96 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                onClick={onOpenBooking}
                className={[
                  'pointer-events-auto flex min-h-[54px] w-full items-center justify-between gap-2 rounded-2xl border px-4 py-2.5 text-left',
                  'backdrop-blur-xl touch-manipulation active:scale-[0.98] transition-colors',
                  'bg-[#18181B]/95 border-[#A66E28]/60 text-white shadow-xl shadow-black/25',
                  'dark:bg-zinc-900/95 dark:border-[#C88A3B]/60 dark:text-[#FAFAFA] dark:shadow-black/60',
                ].join(' ')}
              >
                <div className="min-w-0 leading-tight">
                  <div className="truncate font-mono text-[13px] font-bold tabular-nums">
                    Итого: {formatPrice(totalPrice)} • {totalDuration} мин
                  </div>
                  <div className="mt-0.5 text-[11px] text-zinc-300 dark:text-zinc-400">
                    Выбрано услуг: {selectedCount}
                  </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#A66E28] px-3 py-2 text-xs font-bold text-white dark:bg-[#C88A3B] dark:text-zinc-950">
                  <span>Выбрать время</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.5} />
                </span>
              </motion.button>
            )}
          </AnimatePresence>

          {/* Нижняя плавающая панель с крупными кнопками (>= 48px) */}
          <nav
            aria-label="Быстрые действия"
            className={[
              'pointer-events-auto grid grid-cols-[1fr_1fr_1.55fr] gap-1.5 rounded-[22px] border p-1.5',
              'backdrop-blur-xl transition-colors duration-500',
              'bg-white/85 border-stone-300/80 shadow-xl shadow-stone-900/15',
              'dark:bg-zinc-950/85 dark:border-white/15 dark:shadow-2xl dark:shadow-black/75',
            ].join(' ')}
          >
            <a
              href={BARBERSHOP_INFO.phoneHref}
              className="flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-semibold text-zinc-700 hover:bg-stone-200/70 dark:text-zinc-200 dark:hover:bg-white/10 touch-manipulation active:scale-95 transition-colors"
            >
              <Phone className="h-[18px] w-[18px] text-[#A66E28] dark:text-[#C88A3B]" />
              <span>Позвонить</span>
            </a>

            <a
              href={BARBERSHOP_INFO.links.yandexRoute}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-semibold text-zinc-700 hover:bg-stone-200/70 dark:text-zinc-200 dark:hover:bg-white/10 touch-manipulation active:scale-95 transition-colors"
            >
              <Navigation className="h-[18px] w-[18px] text-[#A66E28] dark:text-[#C88A3B]" />
              <span>Маршрут</span>
            </a>

            <button
              type="button"
              onClick={onOpenBooking}
              className={[
                'flex min-h-[52px] items-center justify-center gap-1.5 rounded-2xl px-3 text-[13px] font-bold',
                'touch-manipulation active:scale-[0.97] transition-all',
                'bg-[#A66E28] text-white shadow-bronze-light hover:bg-[#8E5D20]',
                'dark:bg-[#C88A3B] dark:text-zinc-950 dark:shadow-bronze dark:hover:bg-[#D89D4E]',
              ].join(' ')}
            >
              <CalendarCheck className="h-4 w-4 shrink-0" strokeWidth={2.4} />
              <span>Записаться</span>
              {selectedCount > 0 && (
                <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-black/20 px-1 font-mono text-[10px] font-bold">
                  {selectedCount}
                </span>
              )}
            </button>
          </nav>
        </div>
      </div>

      {/* ДЕСКТОПНАЯ ВЫЕЗЖАЮЩАЯ ПЛАШКА «ИТОГО» */}
      <AnimatePresence>
        {selectedCount > 0 && (
          <motion.div
            key="desktop-summary-bar"
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 32 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-0 bottom-5 z-30 hidden justify-center px-6 pointer-events-none md:flex"
          >
            <button
              type="button"
              onClick={onOpenBooking}
              className={[
                'pointer-events-auto flex min-h-[60px] w-full max-w-2xl items-center justify-between gap-4 rounded-2xl border px-5 py-3 text-left',
                'backdrop-blur-xl transition-all hover:scale-[1.01] active:scale-[0.99]',
                'bg-white/90 border-[#A66E28]/50 text-[#18181B] shadow-2xl shadow-stone-900/15',
                'dark:bg-zinc-950/90 dark:border-[#C88A3B]/55 dark:text-[#FAFAFA] dark:shadow-black/75',
              ].join(' ')}
            >
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#A66E28]/15 font-mono text-sm font-bold text-[#A66E28] dark:bg-[#C88A3B]/20 dark:text-[#C88A3B]">
                  {selectedCount}
                </span>
                <div>
                  <div className="font-mono text-base font-bold tabular-nums">
                    Итого: {formatPrice(totalPrice)} • {totalDuration} мин
                  </div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400">
                    Нажмите, чтобы выбрать мастера и удобное время
                  </div>
                </div>
              </div>

              <span className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-[#A66E28] px-5 text-sm font-bold text-white shadow-bronze-light dark:bg-[#C88A3B] dark:text-zinc-950 dark:shadow-bronze">
                <span>Выбрать время</span>
                <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
