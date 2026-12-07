import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Loader2, X } from 'lucide-react';
import { BARBERSHOP_INFO, SERVICES, formatPrice } from '../data/barbershop';
import { formatDurationRu } from '../lib/date';
import { CornerGlow } from './ui/CornerGlow';

interface SonlineBookingSheetProps {
  isOpen: boolean;
  onClose: () => void;
  selectedServiceIds: string[];
  onClearSelection?: () => void;
}

const EASE_SNAPPY: [number, number, number, number] = [0.16, 1, 0.3, 1];

/**
 * Плотная матовая шторка с официальным виджетом онлайн-записи Sonline
 * (placeid=175183665 — синхронизируется с журналом салона, Яндекс.Картами
 * и всеми существующими уведомлениями владельца и клиентов).
 */
export function SonlineBookingSheet({
  isOpen,
  onClose,
  selectedServiceIds,
  onClearSelection,
}: SonlineBookingSheetProps) {
  const [iframeLoaded, setIframeLoaded] = useState(false);

  const selectedServices = useMemo(() => {
    const idSet = new Set(selectedServiceIds);
    return SERVICES.filter((s) => idSet.has(s.id));
  }, [selectedServiceIds]);

  const totalPrice = useMemo(
    () => selectedServices.reduce((acc, s) => acc + s.price, 0),
    [selectedServices]
  );

  const totalDuration = useMemo(
    () => selectedServices.reduce((acc, s) => acc + s.duration, 0),
    [selectedServices]
  );

  // Закрытие по Escape и блокировка фонового скролла
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) {
      setIframeLoaded(false);
    }
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Онлайн-запись в барбершоп БЕРКУТ"
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
        >
          {/* Затемнение фона (без blur) */}
          <motion.div
            key="sonline-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#0A0A0B]/78"
          />

          {/* Плотная матовая шторка */}
          <motion.div
            key="sonline-panel"
            initial={{ opacity: 0, y: 24, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.99 }}
            transition={{ duration: 0.24, ease: EASE_SNAPPY }}
            className="card-solid card-alive relative z-10 flex h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl sm:h-[86dvh] sm:max-h-[820px] sm:max-w-[540px] sm:rounded-2xl"
          >
            <CornerGlow variant="wide" />

            {/* Хэндл на мобильном */}
            <div className="flex justify-center pt-2 sm:hidden" aria-hidden="true">
              <span className="h-1 w-9 rounded-full bg-[#D8D3C8] dark:bg-[#323238]" />
            </div>

            {/* Шапка */}
            <div className="flex items-center justify-between gap-3 border-b border-[#E4E0D8] px-4 pt-3 pb-3 dark:border-[#222226] sm:px-5 sm:pt-4">
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] opacity-40">
                  ОНЛАЙН-ЗАПИСЬ · SONLINE
                </p>
                <h2 className="font-display mt-0.5 truncate text-base font-semibold leading-tight tracking-tight text-[#18181B] dark:text-[#F4F4F5]">
                  Запись в {BARBERSHOP_INFO.brandName}
                </h2>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <a
                  href={BARBERSHOP_INFO.links.sonlineWidget}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Открыть запись в новой вкладке"
                  aria-label="Открыть запись в новой вкладке"
                  className="btn-secondary inline-flex h-9 items-center gap-1 rounded-xl px-2.5 text-[11px] touch-manipulation"
                >
                  <span className="hidden sm:inline">Отдельно</span>
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.8} />
                </a>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Закрыть"
                  className="btn-secondary flex h-9 w-9 items-center justify-center rounded-xl touch-manipulation"
                >
                  <X className="h-4 w-4" strokeWidth={1.8} />
                </button>
              </div>
            </div>

            {/* Памятка по отмеченным на сайте услугам */}
            {selectedServices.length > 0 && (
              <div className="flex items-center justify-between gap-2 border-b border-[#E4E0D8] bg-[#FAF8F4] px-4 py-2 text-[11px] dark:border-[#222226] dark:bg-[#101012] sm:px-5">
                <div className="min-w-0 flex-1 truncate text-[#57534E] dark:text-[#A1A1AA]">
                  <span className="font-medium text-[#18181B] dark:text-[#F4F4F5]">
                    Отмечено:{' '}
                  </span>
                  <span>{selectedServices.map((s) => s.name).join(', ')}</span>
                </div>
                <div className="flex shrink-0 items-center gap-2 font-mono tabular-nums">
                  <span className="font-semibold text-[#966120] dark:text-[#C88A3B]">
                    {formatPrice(totalPrice)}
                  </span>
                  <span className="text-[#78716C] dark:text-[#76767F]">
                    · {formatDurationRu(totalDuration)}
                  </span>
                  {onClearSelection && (
                    <button
                      type="button"
                      onClick={onClearSelection}
                      aria-label="Очистить отмеченные услуги"
                      className="text-[#78716C] underline underline-offset-2 hover:text-[#18181B] dark:text-[#8A8A94] dark:hover:text-[#F4F4F5]"
                    >
                      Сброс
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Встроенный виджет Sonline */}
            <div className="relative min-h-0 flex-1 bg-[#FFFFFF]">
              {!iframeLoaded && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 bg-[#FAF8F4] px-6 text-center dark:bg-[#141416]">
                  <Loader2 className="h-5 w-5 animate-spin text-[#B5792E] dark:text-[#C88A3B]" />
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#57534E] dark:text-[#A1A1AA]">
                    Загрузка расписания…
                  </p>
                  <a
                    href={BARBERSHOP_INFO.links.sonlineWidget}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#966120] underline underline-offset-4 dark:text-[#C88A3B]"
                  >
                    <span>Открыть напрямую</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}

              <iframe
                title="Онлайн-запись в барбершоп БЕРКУТ (Sonline)"
                src={BARBERSHOP_INFO.links.sonlineWidget}
                onLoad={() => setIframeLoaded(true)}
                allow="geolocation; payment"
                referrerPolicy="no-referrer-when-downgrade"
                className="block h-full w-full border-0"
              />
            </div>

            {/* Нижняя компактная строка помощи */}
            <div className="flex items-center justify-between gap-3 border-t border-[#E4E0D8] bg-[#FAF8F4] px-4 pt-2 pb-[max(0.55rem,env(safe-area-inset-bottom))] text-[11px] text-[#78716C] dark:border-[#222226] dark:bg-[#101012] dark:text-[#8A8A94] sm:px-5">
              <span>Не открывается форма?</span>
              <div className="flex items-center gap-3">
                <a
                  href={BARBERSHOP_INFO.links.sonlineWidget}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 font-medium text-[#18181B] hover:underline dark:text-[#F4F4F5]"
                >
                  <span>В новой вкладке</span>
                  <ArrowUpRight className="h-3 w-3" />
                </a>
                <a
                  href={BARBERSHOP_INFO.phoneHref}
                  className="font-mono font-medium text-[#966120] hover:underline dark:text-[#C88A3B]"
                >
                  Позвонить
                </a>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
