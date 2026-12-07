import { AnimatePresence, motion } from 'framer-motion';
import { BARBERSHOP_INFO, formatPrice } from '../data/barbershop';
import { formatIsoDateRu } from '../lib/date';
import type { BookingRecord } from '../types';
import { CornerGlow } from './ui/CornerGlow';
import { RollingNumber } from './ui/RollingNumber';

interface FloatingBottomDockProps {
  selectedCount: number;
  totalPrice: number;
  totalDuration: number;
  savedBooking?: BookingRecord | null;
  onOpenSavedPass?: () => void;
  onOpenBooking: () => void;
  hidden?: boolean;
}

const EASE_SNAPPY: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function FloatingBottomDock({
  selectedCount,
  totalPrice,
  totalDuration,
  savedBooking = null,
  onOpenSavedPass,
  onOpenBooking,
  hidden = false,
}: FloatingBottomDockProps) {
  if (hidden) return null;

  const showSavedPassBar = selectedCount === 0 && Boolean(savedBooking && onOpenSavedPass);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 sm:px-6 sm:pb-4">
      <div className="bar-solid card-alive pointer-events-auto relative mx-auto w-full overflow-hidden border-t shadow-[0_-6px_24px_rgba(24,24,27,0.08)] dark:shadow-[0_-10px_28px_rgba(0,0,0,0.6)] sm:max-w-lg sm:rounded-2xl sm:border sm:shadow-[0_12px_32px_rgba(24,24,27,0.12)] dark:sm:shadow-[0_16px_40px_rgba(0,0,0,0.7)]">
        <CornerGlow variant="rim" delaySec={-4} className="hidden sm:block" />
        <AnimatePresence initial={false}>
          {selectedCount > 0 && (
            <motion.button
              key="dock-summary"
              type="button"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.18, ease: EASE_SNAPPY }}
              onClick={onOpenBooking}
              className="flex w-full items-center justify-between overflow-hidden border-b border-[#E4E0D8] bg-[#FAF8F4] px-3.5 py-2 text-[11px] text-[#18181B] active:bg-[#F0ECE3] dark:border-[#222226] dark:bg-[#101012] dark:text-[#F4F4F5] dark:active:bg-[#18181C] touch-manipulation sm:px-4"
            >
              <span className="inline-flex items-baseline gap-1 font-mono tabular-nums">
                <RollingNumber value={selectedCount} />
                <span className="text-[#78716C] dark:text-[#8A8A94]">усл. ·</span>
                <RollingNumber
                  value={totalPrice}
                  format={formatPrice}
                  className="font-semibold text-[#966120] dark:text-[#C88A3B]"
                />
                <span className="text-[#78716C] dark:text-[#8A8A94]">·</span>
                <RollingNumber value={totalDuration} />
                <span className="text-[#78716C] dark:text-[#8A8A94]">мин</span>
              </span>
              <span className="font-medium text-[#18181B] underline underline-offset-2 dark:text-[#C88A3B]">
                Выбрать время
              </span>
            </motion.button>
          )}
          {showSavedPassBar && savedBooking && onOpenSavedPass && (
            <motion.button
              key="dock-saved-pass"
              type="button"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.18, ease: EASE_SNAPPY }}
              onClick={onOpenSavedPass}
              className="flex w-full items-center justify-between gap-2 overflow-hidden border-b border-[#E4E0D8] bg-[#FAF8F4] px-3.5 py-2 text-[11px] text-[#18181B] active:bg-[#F0ECE3] dark:border-[#222226] dark:bg-[#101012] dark:text-[#F4F4F5] dark:active:bg-[#18181C] touch-manipulation sm:px-4"
            >
              <span className="inline-flex min-w-0 items-baseline gap-1.5 truncate">
                <span className="shrink-0 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#966120] dark:text-[#C88A3B]">
                  {savedBooking.booking_code}
                </span>
                <span className="truncate text-[#57534E] dark:text-[#A1A1AA]">
                  {formatIsoDateRu(savedBooking.booking_date)}, {savedBooking.booking_time}
                </span>
              </span>
              <span className="shrink-0 font-medium text-[#18181B] underline underline-offset-2 dark:text-[#C88A3B]">
                Мой талон
              </span>
            </motion.button>
          )}
        </AnimatePresence>

        <nav
          aria-label="Быстрые действия"
          className="grid grid-cols-[1fr_1fr_1.45fr] gap-2 px-3 pt-2 pb-[max(0.6rem,env(safe-area-inset-bottom))] sm:p-2"
        >
          <a
            href={BARBERSHOP_INFO.phoneHref}
            className="btn-secondary inline-flex h-11 items-center justify-center rounded-xl text-xs touch-manipulation"
          >
            Позвонить
          </a>
          <a
            href={BARBERSHOP_INFO.links.yandexRoute}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary inline-flex h-11 items-center justify-center rounded-xl text-xs touch-manipulation"
          >
            Маршрут
          </a>
          <button
            type="button"
            onClick={onOpenBooking}
            className="btn-primary inline-flex h-11 items-center justify-center rounded-xl px-3.5 text-xs touch-manipulation"
          >
            <span className="inline-flex items-baseline gap-1">
              <span>Записаться</span>
              {selectedCount > 0 && (
                <span className="inline-flex items-baseline font-mono tabular-nums">
                  (<RollingNumber value={selectedCount} />)
                </span>
              )}
            </span>
          </button>
        </nav>
      </div>
    </div>
  );
}
