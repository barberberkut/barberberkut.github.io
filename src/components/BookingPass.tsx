import { motion } from 'framer-motion';
import { BARBERSHOP_INFO, formatPrice } from '../data/barbershop';
import { downloadBookingIcs } from '../lib/calendar';
import { formatDurationRu, formatIsoDateRu } from '../lib/date';
import { displayPhone } from '../lib/validation';
import type { BookingRecord } from '../types';
import { CornerTicks } from './ui/CornerTicks';

interface BookingPassProps {
  booking: BookingRecord;
  storageMode: 'supabase' | 'local';
  onClose: () => void;
}

const EASE_SNAPPY: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function BookingPass({
  booking,
  storageMode,
  onClose,
}: BookingPassProps) {
  return (
    <div className="space-y-3.5">
      <div className="surface-selected flex items-center gap-3 rounded-xl px-3.5 py-3 text-xs">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#B5792E] text-[#FFFFFF] dark:bg-[#C88A3B] dark:text-[#0A0A0B]">
          <svg
            viewBox="0 0 20 20"
            fill="none"
            className="h-4 w-4"
            aria-hidden="true"
          >
            <motion.path
              d="M4.5 10.5L8.25 14.25L15.5 6.25"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0, opacity: 0.4 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.42, delay: 0.1, ease: EASE_SNAPPY }}
            />
          </svg>
        </span>
        <div>
          <div className="font-semibold text-[#18181B] dark:text-[#F4F4F5]">
            Запись оформлена
          </div>
          <div className="mt-0.5 text-[#57534E] dark:text-[#A1A1AA]">
            Назовите имя или код на входе.
          </div>
        </div>
      </div>

      {storageMode === 'local' && (
        <div className="surface-inset rounded-xl px-3.5 py-2.5 text-[11px] leading-relaxed text-[#57534E] dark:text-[#A1A1AA]">
          Локальный режим: Supabase не подключён, запись сохранена в этом браузере.
        </div>
      )}

      {/* Плотный талон записи */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: EASE_SNAPPY }}
        className="relative overflow-hidden rounded-2xl border border-[#DDD8CE] bg-[#FAF8F4] dark:border-[#28282E] dark:bg-[#0E0E10]"
      >
        <CornerTicks />
        <div className="flex items-center justify-between border-b border-[#E4E0D8] bg-[#F4F1EA] px-5 py-3 dark:border-[#222226] dark:bg-[#1B1B1F]">
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#18181B] dark:text-[#F4F4F5]">
            {BARBERSHOP_INFO.brandName}
          </div>
          <div className="font-mono text-xs font-semibold tracking-wider text-[#966120] dark:text-[#C88A3B]">
            {booking.booking_code}
          </div>
        </div>

        <div className="space-y-3.5 p-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="text-[#78716C] dark:text-[#76767F]">Дата</div>
              <div className="mt-0.5 text-sm font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                {formatIsoDateRu(booking.booking_date)}
              </div>
            </div>
            <div>
              <div className="text-[#78716C] dark:text-[#76767F]">Время</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-[#18181B] dark:text-[#F4F4F5]">
                {booking.booking_time}{' '}
                <span className="font-sans text-xs font-normal text-[#78716C] dark:text-[#8A8A94]">
                  ({formatDurationRu(booking.duration_minutes)})
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-dashed border-[#D8D3C8] pt-3 dark:border-[#28282E]">
            <div className="min-w-0">
              <div className="text-[#78716C] dark:text-[#76767F]">Клиент</div>
              <div className="mt-0.5 truncate font-medium text-[#18181B] dark:text-[#F4F4F5]">
                {booking.client_name}
              </div>
              <div className="font-mono text-[11px] text-[#57534E] dark:text-[#A1A1AA]">
                {displayPhone(booking.client_phone)}
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-[#78716C] dark:text-[#76767F]">Мастер</div>
              <div className="mt-0.5 truncate font-medium text-[#18181B] dark:text-[#F4F4F5]">
                {booking.barber_name}
              </div>
            </div>
          </div>

          <div className="space-y-1.5 border-t border-dashed border-[#D8D3C8] pt-3 dark:border-[#28282E]">
            {booking.services.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-2">
                <span className="text-[#18181B] dark:text-[#E4E4E7]">
                  {s.name}
                </span>
                <span className="shrink-0 font-mono font-medium tabular-nums text-[#18181B] dark:text-[#F4F4F5]">
                  {formatPrice(s.price)}
                </span>
              </div>
            ))}
          </div>

          {booking.preferences.length > 0 && (
            <div className="text-[#57534E] dark:text-[#A1A1AA]">
              Пожелания: {booking.preferences.join(', ')}
            </div>
          )}

          {booking.comment && (
            <div className="text-[#57534E] dark:text-[#A1A1AA]">
              Комментарий: {booking.comment}
            </div>
          )}

          <div className="flex items-end justify-between border-t border-[#E4E0D8] pt-3 dark:border-[#222226]">
            <div className="text-[11px] text-[#78716C] dark:text-[#8A8A94]">
              <div>{BARBERSHOP_INFO.addressShort}</div>
              <div>Оплата после визита</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider text-[#78716C] dark:text-[#76767F]">
                Итого
              </div>
              <div className="font-mono text-lg font-semibold tabular-nums text-[#966120] dark:text-[#C88A3B]">
                {formatPrice(booking.total_price)}
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      <button
        type="button"
        onClick={() => downloadBookingIcs(booking)}
        className="btn-primary inline-flex h-11 w-full items-center justify-center rounded-xl px-4 text-xs touch-manipulation"
      >
        Добавить в календарь (.ics)
      </button>

      <div className="grid grid-cols-2 gap-2">
        <a
          href={BARBERSHOP_INFO.links.yandexRoute}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-secondary inline-flex h-10 items-center justify-center rounded-xl text-xs touch-manipulation"
        >
          Маршрут
        </a>
        <a
          href={BARBERSHOP_INFO.phoneHref}
          className="btn-secondary inline-flex h-10 items-center justify-center rounded-xl text-xs touch-manipulation"
        >
          Позвонить
        </a>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="inline-flex h-9 w-full items-center justify-center text-xs font-medium text-[#78716C] transition-colors hover:text-[#18181B] dark:text-[#8A8A94] dark:hover:text-[#F4F4F5]"
      >
        Закрыть
      </button>
    </div>
  );
}
