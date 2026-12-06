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

export function BookingPass({
  booking,
  storageMode,
  onClose,
}: BookingPassProps) {
  return (
    <div className="space-y-4">
      <div className="surface-fade-selected rounded-2xl px-4 py-3 text-xs">
        <div className="font-semibold text-[#191612] dark:text-[#F7F5F0]">
          Запись оформлена
        </div>
        <div className="mt-0.5 text-[#191612]/65 dark:text-[#F7F5F0]/65">
          Назовите имя или код на входе.
        </div>
      </div>

      {storageMode === 'local' && (
        <div className="surface-fade-soft rounded-2xl px-3.5 py-2.5 text-[11px] leading-relaxed text-[#191612]/60 dark:text-[#F7F5F0]/60">
          Локальный режим: Supabase ещё не подключён, запись сохранена в этом браузере.
        </div>
      )}

      {/* Цифровой пропуск */}
      <div className="surface-fade overflow-hidden rounded-3xl">
        <div className="flex items-center justify-between bg-gradient-to-bl from-[#C88A3B]/25 via-[#C88A3B]/10 to-transparent px-5 py-3.5">
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#191612] dark:text-[#F7F5F0]">
            {BARBERSHOP_INFO.brandName}
          </div>
          <div className="font-mono text-xs font-semibold tracking-wider text-[#6E491E] dark:text-[#E6B875]">
            {booking.booking_code}
          </div>
        </div>

        <div className="space-y-4 p-5 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="text-[#191612]/50 dark:text-[#F7F5F0]/50">Дата</div>
              <div className="mt-0.5 text-sm font-semibold">
                {formatIsoDateRu(booking.booking_date)}
              </div>
            </div>
            <div>
              <div className="text-[#191612]/50 dark:text-[#F7F5F0]/50">Время</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-[#6E491E] dark:text-[#E6B875]">
                {booking.booking_time}{' '}
                <span className="font-sans text-xs font-normal text-[#191612]/55 dark:text-[#F7F5F0]/55">
                  ({formatDurationRu(booking.duration_minutes)})
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-black/10 pt-3.5 dark:border-white/10">
            <div className="min-w-0">
              <div className="text-[#191612]/50 dark:text-[#F7F5F0]/50">Клиент</div>
              <div className="mt-0.5 truncate font-medium">
                {booking.client_name}
              </div>
              <div className="font-mono text-[11px] text-[#191612]/55 dark:text-[#F7F5F0]/55">
                {displayPhone(booking.client_phone)}
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-[#191612]/50 dark:text-[#F7F5F0]/50">Мастер</div>
              <div className="mt-0.5 truncate font-medium">
                {booking.barber_name}
              </div>
            </div>
          </div>

          <div className="space-y-1.5 border-t border-black/10 pt-3.5 dark:border-white/10">
            {booking.services.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-2">
                <span className="text-[#191612]/80 dark:text-[#F7F5F0]/80">
                  {s.name}
                </span>
                <span className="shrink-0 font-mono font-medium tabular-nums">
                  {formatPrice(s.price)}
                </span>
              </div>
            ))}
          </div>

          {booking.preferences.length > 0 && (
            <div className="text-[#191612]/65 dark:text-[#F7F5F0]/65">
              Пожелания: {booking.preferences.join(', ')}
            </div>
          )}

          {booking.comment && (
            <div className="text-[#191612]/65 dark:text-[#F7F5F0]/65">
              Комментарий: {booking.comment}
            </div>
          )}

          <div className="flex items-end justify-between border-t border-black/10 pt-3.5 dark:border-white/10">
            <div className="text-[11px] text-[#191612]/55 dark:text-[#F7F5F0]/55">
              <div>{BARBERSHOP_INFO.addressShort}</div>
              <div>Оплата после визита</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider text-[#191612]/50 dark:text-[#F7F5F0]/50">
                Итого
              </div>
              <div className="font-mono text-lg font-semibold tabular-nums text-[#6E491E] dark:text-[#E6B875]">
                {formatPrice(booking.total_price)}
              </div>
            </div>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => downloadBookingIcs(booking)}
        className="btn-bronze-fade inline-flex h-12 w-full items-center justify-center rounded-2xl px-4 text-xs font-semibold touch-manipulation"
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
        className="inline-flex h-10 w-full items-center justify-center text-xs font-medium text-[#191612]/55 hover:text-[#191612] dark:text-[#F7F5F0]/55 dark:hover:text-[#F7F5F0] transition-colors"
      >
        Закрыть
      </button>
    </div>
  );
}
