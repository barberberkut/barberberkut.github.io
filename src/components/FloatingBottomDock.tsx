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
    <div className="fixed inset-x-0 bottom-0 z-30 pointer-events-none bg-gradient-to-t from-[#F5F4F0] via-[#F5F4F0]/80 to-transparent px-4 pt-10 pb-[max(0.85rem,env(safe-area-inset-bottom))] dark:from-[#08080A] dark:via-[#08080A]/80 dark:to-transparent sm:px-6 sm:pb-5">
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
              className="pointer-events-auto flex h-10 w-full items-center justify-between rounded-2xl border-t border-r border-black/15 bg-gradient-to-bl from-[#FAF8F4]/95 via-[#F5F4F0]/90 to-[#EFEAE0]/75 px-4 text-xs text-[#191612] dark:border-white/15 dark:from-[#1D150E]/95 dark:via-[#110D0A]/90 dark:to-[#08080A]/75 dark:text-[#F7F5F0] touch-manipulation"
            >
              <span className="font-mono tabular-nums">
                {selectedCount} усл. · {formatPrice(totalPrice)} · {totalDuration} мин
              </span>
              <span className="font-medium text-[#7D511B] dark:text-[#E6B875]">
                Выбрать время
              </span>
            </motion.button>
          )}
        </AnimatePresence>

        {/* Плавающая панель с диагональным растворением (без backdrop-blur и без сплошной рамки) */}
        <nav
          aria-label="Быстрые действия"
          className="pointer-events-auto grid grid-cols-[1fr_1fr_1.45fr] gap-2 rounded-3xl border-t border-r border-black/15 bg-gradient-to-bl from-[#FAF8F4]/95 via-[#F5F4F0]/90 to-[#EFEAE0]/70 p-2 dark:border-white/15 dark:from-[#1D150E]/95 dark:via-[#110D0A]/90 dark:to-[#08080A]/70"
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
            className="btn-bronze-fade inline-flex h-12 items-center justify-center rounded-2xl px-4 text-xs font-semibold touch-manipulation"
          >
            Записаться{selectedCount > 0 ? ` (${selectedCount})` : ''}
          </button>
        </nav>
      </div>
    </div>
  );
}
