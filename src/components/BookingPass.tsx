import { motion } from 'framer-motion';
import { BARBERSHOP_INFO, formatPrice } from '../data/barbershop';
import { downloadBookingIcs } from '../lib/calendar';
import { formatDurationRu, formatIsoDateRu } from '../lib/date';
import { displayPhone } from '../lib/validation';
import type { BookingRecord } from '../types';

interface BookingPassProps {
  booking: BookingRecord;
  storageMode: 'supabase' | 'local';
  onClose: () => void;
}

const EASE_LUX: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function BookingPass({
  booking,
  storageMode,
  onClose,
}: BookingPassProps) {
  return (
    <div className="space-y-4">
      <div className="surface-fade-selected flex items-center gap-3 rounded-2xl px-4 py-3 text-xs">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-black text-white dark:bg-white dark:text-[#060606]">
          <svg
            viewBox="0 0 20 20"
            fill="none"
            className="h-4 w-4"
            aria-hidden="true"
          >
            <motion.path
              d="M4.5 10.5L8.25 14.25L15.5 6.25"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0, opacity: 0.4 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.48, delay: 0.12, ease: EASE_LUX }}
            />
          </svg>
        </span>
        <div>
          <div className="font-semibold text-[#0A0A0A] dark:text-white">
            Запись оформлена
          </div>
          <div className="mt-0.5 text-black/65 dark:text-white/65">
            Назовите имя или код на входе.
          </div>
        </div>
      </div>

      {storageMode === 'local' && (
        <div className="surface-fade-soft rounded-2xl px-3.5 py-2.5 text-[11px] leading-relaxed text-black/60 dark:text-white/60">
          Локальный режим: Supabase ещё не подключён, запись сохранена в этом браузере.
        </div>
      )}

      {/* Цифровой пропуск с однократным металлическим отблеском */}
      <motion.div
        initial={{ opacity: 0, y: 10, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.42, ease: EASE_LUX }}
        className="surface-fade relative overflow-hidden rounded-3xl"
      >
        <span aria-hidden="true" className="pass-sheen-beam" />

        <div className="flex items-center justify-between bg-gradient-to-bl from-black/15 via-black/5 to-transparent px-5 py-3.5 dark:from-white/15 dark:via-white/5 dark:to-transparent">
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0A0A0A] dark:text-white">
            {BARBERSHOP_INFO.brandName}
          </div>
          <div className="font-mono text-xs font-semibold tracking-wider text-[#0A0A0A] dark:text-white">
            {booking.booking_code}
          </div>
        </div>

        <div className="space-y-4 p-5 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="text-black/50 dark:text-white/50">Дата</div>
              <div className="mt-0.5 text-sm font-semibold text-[#0A0A0A] dark:text-white">
                {formatIsoDateRu(booking.booking_date)}
              </div>
            </div>
            <div>
              <div className="text-black/50 dark:text-white/50">Время</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-[#0A0A0A] dark:text-white">
                {booking.booking_time}{' '}
                <span className="font-sans text-xs font-normal text-black/55 dark:text-white/55">
                  ({formatDurationRu(booking.duration_minutes)})
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-black/10 pt-3.5 dark:border-white/10">
            <div className="min-w-0">
              <div className="text-black/50 dark:text-white/50">Клиент</div>
              <div className="mt-0.5 truncate font-medium text-[#0A0A0A] dark:text-white">
                {booking.client_name}
              </div>
              <div className="font-mono text-[11px] text-black/55 dark:text-white/55">
                {displayPhone(booking.client_phone)}
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-black/50 dark:text-white/50">Мастер</div>
              <div className="mt-0.5 truncate font-medium text-[#0A0A0A] dark:text-white">
                {booking.barber_name}
              </div>
            </div>
          </div>

          <div className="space-y-1.5 border-t border-black/10 pt-3.5 dark:border-white/10">
            {booking.services.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-2">
                <span className="text-black/80 dark:text-white/80">
                  {s.name}
                </span>
                <span className="shrink-0 font-mono font-medium tabular-nums text-[#0A0A0A] dark:text-white">
                  {formatPrice(s.price)}
                </span>
              </div>
            ))}
          </div>

          {booking.preferences.length > 0 && (
            <div className="text-black/65 dark:text-white/65">
              Пожелания: {booking.preferences.join(', ')}
            </div>
          )}

          {booking.comment && (
            <div className="text-black/65 dark:text-white/65">
              Комментарий: {booking.comment}
            </div>
          )}

          <div className="flex items-end justify-between border-t border-black/10 pt-3.5 dark:border-white/10">
            <div className="text-[11px] text-black/55 dark:text-white/55">
              <div>{BARBERSHOP_INFO.addressShort}</div>
              <div>Оплата после визита</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider text-black/50 dark:text-white/50">
                Итого
              </div>
              <div className="font-mono text-lg font-semibold tabular-nums text-[#0A0A0A] dark:text-white">
                {formatPrice(booking.total_price)}
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      <button
        type="button"
        onClick={() => downloadBookingIcs(booking)}
        className="btn-primary-fade inline-flex h-12 w-full items-center justify-center rounded-2xl px-4 text-xs font-semibold touch-manipulation"
      >
        Добавить в календарь (.ics)
      </button>

      <div className="grid grid-cols-2 gap-2">
        <a
          href={BARBERSHOP_INFO.links.yandexRoute}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-ghost-fade inline-flex h-10 items-center justify-center rounded-2xl text-xs font-medium"
        >
          Маршрут
        </a>
        <a
          href={BARBERSHOP_INFO.phoneHref}
          className="btn-ghost-fade inline-flex h-10 items-center justify-center rounded-2xl text-xs font-medium"
        >
          Позвонить
        </a>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="inline-flex h-10 w-full items-center justify-center text-xs font-medium text-black/55 hover:text-black dark:text-white/55 dark:hover:text-white transition-colors"
      >
        Закрыть
      </button>
    </div>
  );
}
