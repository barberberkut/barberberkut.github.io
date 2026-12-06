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
      <div className="rounded-md border border-black/20 bg-zinc-100 px-3.5 py-2.5 text-xs dark:border-white/20 dark:bg-zinc-900">
        <div className="font-semibold text-zinc-950 dark:text-white">
          Запись оформлена
        </div>
        <div className="mt-0.5 text-zinc-600 dark:text-zinc-400">
          Назовите имя или код на входе.
        </div>
      </div>

      {storageMode === 'local' && (
        <div className="rounded-md border border-dashed border-black/20 px-3 py-2 text-[11px] leading-relaxed text-zinc-600 dark:border-white/20 dark:text-zinc-400">
          Демо-режим: база Supabase ещё не подключена, запись сохранена локально в этом браузере.
        </div>
      )}

      {/* Квитанция записи */}
      <div className="overflow-hidden rounded-lg border border-black/20 bg-white text-zinc-950 dark:border-white/20 dark:bg-zinc-950 dark:text-white">
        <div className="flex items-center justify-between border-b border-black/10 bg-zinc-950 px-4 py-3 text-white dark:border-white/15 dark:bg-white dark:text-zinc-950">
          <div className="font-display text-sm font-bold uppercase tracking-[0.16em]">
            {BARBERSHOP_INFO.brandName}
          </div>
          <div className="font-mono text-xs font-semibold tracking-wider">
            {booking.booking_code}
          </div>
        </div>

        <div className="space-y-3.5 p-4 text-xs">
          <div className="grid grid-cols-2 gap-3 border-b border-black/10 pb-3 dark:border-white/10">
            <div>
              <div className="text-zinc-500 dark:text-zinc-400">Дата</div>
              <div className="mt-0.5 text-sm font-semibold">
                {formatIsoDateRu(booking.booking_date)}
              </div>
            </div>
            <div>
              <div className="text-zinc-500 dark:text-zinc-400">Время</div>
              <div className="mt-0.5 font-mono text-sm font-semibold">
                {booking.booking_time}{' '}
                <span className="font-sans text-xs font-normal text-zinc-500 dark:text-zinc-400">
                  ({formatDurationRu(booking.duration_minutes)})
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 border-b border-black/10 pb-3 dark:border-white/10">
            <div className="min-w-0">
              <div className="text-zinc-500 dark:text-zinc-400">Клиент</div>
              <div className="mt-0.5 truncate font-medium">
                {booking.client_name}
              </div>
              <div className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                {displayPhone(booking.client_phone)}
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-zinc-500 dark:text-zinc-400">Мастер</div>
              <div className="mt-0.5 truncate font-medium">
                {booking.barber_name}
              </div>
            </div>
          </div>

          <div className="space-y-1.5 border-b border-dashed border-black/15 pb-3 dark:border-white/15">
            {booking.services.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-2">
                <span className="text-zinc-700 dark:text-zinc-300">{s.name}</span>
                <span className="shrink-0 font-mono font-medium tabular-nums">
                  {formatPrice(s.price)}
                </span>
              </div>
            ))}
          </div>

          {booking.preferences.length > 0 && (
            <div className="text-zinc-600 dark:text-zinc-400">
              Пожелания: {booking.preferences.join(', ')}
            </div>
          )}

          {booking.comment && (
            <div className="text-zinc-600 dark:text-zinc-400">
              Комментарий: {booking.comment}
            </div>
          )}

          <div className="flex items-end justify-between pt-1">
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
              <div>{BARBERSHOP_INFO.addressShort}</div>
              <div>Оплата после визита</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Итого
              </div>
              <div className="font-mono text-lg font-bold tabular-nums">
                {formatPrice(booking.total_price)}
              </div>
            </div>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => downloadBookingIcs(booking)}
        className="inline-flex h-11 w-full items-center justify-center rounded-md bg-zinc-950 px-4 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 transition-colors touch-manipulation"
      >
        Добавить в календарь (.ics)
      </button>

      <div className="grid grid-cols-2 gap-2">
        <a
          href={BARBERSHOP_INFO.links.yandexRoute}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 items-center justify-center rounded-md border border-black/15 text-xs font-medium text-zinc-900 hover:bg-black/5 dark:border-white/15 dark:text-zinc-100 dark:hover:bg-white/10 transition-colors"
        >
          Маршрут
        </a>
        <a
          href={BARBERSHOP_INFO.phoneHref}
          className="inline-flex h-10 items-center justify-center rounded-md border border-black/15 text-xs font-medium text-zinc-900 hover:bg-black/5 dark:border-white/15 dark:text-zinc-100 dark:hover:bg-white/10 transition-colors"
        >
          Позвонить
        </a>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="inline-flex h-10 w-full items-center justify-center text-xs font-medium text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors"
      >
        Закрыть
      </button>
    </div>
  );
}
