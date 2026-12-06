import { AnimatePresence, motion } from 'framer-motion';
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
      {/* Мобильная нижняя панель */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-black/15 bg-white/95 px-3 pt-2 pb-[max(0.6rem,env(safe-area-inset-bottom))] backdrop-blur-md dark:border-white/15 dark:bg-[#09090B]/95 md:hidden">
        <div className="mx-auto flex max-w-md flex-col gap-2">
          <AnimatePresence>
            {selectedCount > 0 && (
              <motion.button
                key="mobile-summary-bar"
                type="button"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ duration: 0.18 }}
                onClick={onOpenBooking}
                className="flex h-10 w-full items-center justify-between rounded-md border border-black/15 bg-zinc-100 px-3 text-xs font-medium text-zinc-950 dark:border-white/15 dark:bg-zinc-900 dark:text-white touch-manipulation"
              >
                <span className="font-mono tabular-nums">
                  {selectedCount} шт. / {formatPrice(totalPrice)} / {totalDuration} мин
                </span>
                <span className="font-semibold underline underline-offset-2">
                  Далее
                </span>
              </motion.button>
            )}
          </AnimatePresence>

          <nav
            aria-label="Быстрые действия"
            className="grid grid-cols-[1fr_1fr_1.4fr] gap-2"
          >
            <a
              href={BARBERSHOP_INFO.phoneHref}
              className="inline-flex h-11 items-center justify-center rounded-md border border-black/15 text-xs font-medium text-zinc-900 active:bg-black/5 dark:border-white/15 dark:text-zinc-100 dark:active:bg-white/10 touch-manipulation"
            >
              Позвонить
            </a>
            <a
              href={BARBERSHOP_INFO.links.yandexRoute}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center justify-center rounded-md border border-black/15 text-xs font-medium text-zinc-900 active:bg-black/5 dark:border-white/15 dark:text-zinc-100 dark:active:bg-white/10 touch-manipulation"
            >
              Маршрут
            </a>
            <button
              type="button"
              onClick={onOpenBooking}
              className="inline-flex h-11 items-center justify-center rounded-md bg-zinc-950 px-3 text-xs font-semibold text-white active:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:active:bg-zinc-200 touch-manipulation"
            >
              Записаться{selectedCount > 0 ? ` (${selectedCount})` : ''}
            </button>
          </nav>
        </div>
      </div>

      {/* Десктопная плашка «Итого» */}
      <AnimatePresence>
        {selectedCount > 0 && (
          <motion.div
            key="desktop-summary-bar"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-x-0 bottom-5 z-30 hidden justify-center px-6 pointer-events-none md:flex"
          >
            <button
              type="button"
              onClick={onOpenBooking}
              className="pointer-events-auto flex min-h-[52px] w-full max-w-xl items-center justify-between gap-4 rounded-lg border border-black/20 bg-white/95 px-4 py-2.5 text-left text-zinc-950 shadow-lg backdrop-blur-md hover:border-black/40 dark:border-white/20 dark:bg-zinc-950/95 dark:text-white dark:hover:border-white/40 transition-colors"
            >
              <div className="flex items-center gap-3 text-sm">
                <span className="font-mono font-semibold tabular-nums">
                  {formatPrice(totalPrice)}
                </span>
                <span className="text-zinc-500 dark:text-zinc-400">
                  {selectedCount} усл. / {totalDuration} мин
                </span>
              </div>
              <span className="inline-flex h-9 items-center rounded-md bg-zinc-950 px-4 text-xs font-semibold text-white dark:bg-white dark:text-zinc-950">
                Выбрать время
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
