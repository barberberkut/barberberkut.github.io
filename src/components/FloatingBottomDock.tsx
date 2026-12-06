import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BARBERSHOP_INFO, formatPrice } from '../data/barbershop';
import { RollingNumber } from './ui/RollingNumber';

interface FloatingBottomDockProps {
  selectedCount: number;
  totalPrice: number;
  totalDuration: number;
  onOpenBooking: () => void;
  hidden?: boolean;
}

const EASE_LUX: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function FloatingBottomDock({
  selectedCount,
  totalPrice,
  totalDuration,
  onOpenBooking,
  hidden = false,
}: FloatingBottomDockProps) {
  const prevCountRef = useRef<number>(selectedCount);
  const [pulseKey, setPulseKey] = useState<number>(0);

  useEffect(() => {
    if (selectedCount > prevCountRef.current) {
      setPulseKey((k) => k + 1);
    }
    prevCountRef.current = selectedCount;
  }, [selectedCount]);

  if (hidden) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 pointer-events-none bg-gradient-to-t from-white via-white/80 to-transparent px-4 pt-10 pb-[max(0.85rem,env(safe-area-inset-bottom))] dark:from-[#060606] dark:via-[#060606]/80 dark:to-transparent sm:px-6 sm:pb-5">
      <div className="mx-auto flex max-w-md flex-col gap-2 sm:max-w-lg">
        <AnimatePresence>
          {selectedCount > 0 && (
            <motion.button
              key="dock-summary"
              type="button"
              initial={{ opacity: 0, y: 12, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.985 }}
              transition={{ duration: 0.24, ease: EASE_LUX }}
              onClick={onOpenBooking}
              className="bar-fade pointer-events-auto flex h-10 w-full items-center justify-between rounded-2xl px-4 text-xs text-[#0A0A0A] dark:text-white touch-manipulation"
            >
              <span className="inline-flex items-baseline gap-1 font-mono tabular-nums">
                <RollingNumber value={selectedCount} />
                <span>усл. ·</span>
                <RollingNumber value={totalPrice} format={formatPrice} className="font-semibold" />
                <span>·</span>
                <RollingNumber value={totalDuration} />
                <span>мин</span>
              </span>
              <span className="font-medium underline underline-offset-2">
                Выбрать время
              </span>
            </motion.button>
          )}
        </AnimatePresence>

        <nav
          aria-label="Быстрые действия"
          className="bar-fade pointer-events-auto grid grid-cols-[1fr_1fr_1.45fr] gap-2 rounded-3xl p-2"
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
            className="btn-primary-fade relative inline-flex h-12 items-center justify-center overflow-hidden rounded-2xl px-4 text-xs font-semibold touch-manipulation"
          >
            <span className="relative z-10 inline-flex items-baseline gap-1">
              <span>Записаться</span>
              {selectedCount > 0 && (
                <span className="inline-flex items-baseline font-mono tabular-nums">
                  (<RollingNumber value={selectedCount} />)
                </span>
              )}
            </span>
            {pulseKey > 0 && (
              <span key={pulseKey} aria-hidden="true" className="dock-cta-pulse" />
            )}
          </button>
        </nav>
      </div>
    </div>
  );
}
