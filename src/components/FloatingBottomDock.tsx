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
    <div className="fixed inset-x-0 bottom-0 z-30 pointer-events-none bg-gradient-to-t from-white via-white/80 to-transparent px-4 pt-10 pb-[max(0.85rem,env(safe-area-inset-bottom))] dark:from-[#060606] dark:via-[#060606]/80 dark:to-transparent sm:px-6 sm:pb-5">
      <div className="mx-auto flex max-w-md flex-col gap-2 sm:max-w-lg">
        <AnimatePresence>
          {selectedCount > 0 && (
            <motion.button
              key="dock-summary"
              type="button"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.2 }}
              onClick={onOpenBooking}
              className="pointer-events-auto flex h-10 w-full items-center justify-between rounded-2xl border-t border-r border-black/15 bg-gradient-to-bl from-white/95 via-zinc-100/90 to-white/75 px-4 text-xs text-[#0A0A0A] dark:border-white/15 dark:from-zinc-900/95 dark:via-[#0E0E0E]/90 dark:to-[#060606]/75 dark:text-white touch-manipulation"
            >
              <span className="font-mono tabular-nums">
                {selectedCount} усл. · {formatPrice(totalPrice)} · {totalDuration} мин
              </span>
              <span className="font-medium underline underline-offset-2">
                Выбрать время
              </span>
            </motion.button>
          )}
        </AnimatePresence>

        <nav
          aria-label="Быстрые действия"
          className="pointer-events-auto grid grid-cols-[1fr_1fr_1.45fr] gap-2 rounded-3xl border-t border-r border-black/15 bg-gradient-to-bl from-white/95 via-zinc-100/90 to-white/75 p-2 dark:border-white/15 dark:from-zinc-900/95 dark:via-[#0E0E0E]/90 dark:to-[#060606]/75"
        >
          <a
            href={BARBERSHOP_INFO.phoneHref}
            className="btn-ghost-fade inline-flex h-12 items-center justify-center rounded-2xl text-xs font-medium touch-manipulation"
          >
            Позвонить
          </a>
          <a
            href={BARBERSHOP_INFO.links.yandexRoute}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-ghost-fade inline-flex h-12 items-center justify-center rounded-2xl text-xs font-medium touch-manipulation"
          >
            Маршрут
          </a>
          <button
            type="button"
            onClick={onOpenBooking}
            className="btn-primary-fade inline-flex h-12 items-center justify-center rounded-2xl px-4 text-xs font-semibold touch-manipulation"
          >
            Записаться{selectedCount > 0 ? ` (${selectedCount})` : ''}
          </button>
        </nav>
      </div>
    </div>
  );
}
