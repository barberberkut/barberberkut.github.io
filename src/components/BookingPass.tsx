import {
  CalendarPlus,
  CheckCircle2,
  Clock,
  MapPin,
  Navigation,
  Phone,
  Scissors,
  Sparkles,
  User,
} from 'lucide-react';
import { BARBERSHOP_INFO, formatPrice } from '../data/barbershop';
import { downloadBookingIcs } from '../lib/calendar';
import { formatDurationRu, formatIsoDateRu } from '../lib/date';
import { displayPhone } from '../lib/validation';
import type { BookingRecord } from '../types';
import { BrandLogo } from './BrandLogo';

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
    <div className="flex flex-col gap-4">
      {/* Статус успеха */}
      <div className="flex items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-emerald-700 dark:text-emerald-300">
        <CheckCircle2 className="h-6 w-6 shrink-0" />
        <div className="text-sm leading-snug">
          <div className="font-bold">Запись оформлена!</div>
          <div className="text-xs opacity-90">
            Покажите этот цифровой пропуск на ресепшене или назовите имя.
          </div>
        </div>
      </div>

      {storageMode === 'local' && (
        <div className="rounded-xl border border-[#A66E28]/35 bg-[#A66E28]/10 px-3.5 py-2.5 text-xs leading-relaxed text-[#7D511B] dark:border-[#C88A3B]/35 dark:bg-[#C88A3B]/10 dark:text-[#E5B36E]">
          Локальный режим предпросмотра: Supabase ещё не подключён в <code className="font-mono">.env</code>, поэтому запись сохранена в памяти этого браузера и уже блокирует выбранный слот.
        </div>
      )}

      {/* Цифровой билет / пропуск */}
      <div className="overflow-hidden rounded-[26px] border border-[#A66E28]/45 bg-gradient-to-b from-white via-[#FAF8F3] to-[#F4F0E7] text-[#18181B] shadow-xl dark:border-[#C88A3B]/45 dark:from-zinc-900 dark:via-zinc-950 dark:to-[#09090B] dark:text-[#FAFAFA]">
        {/* Шапка пропуска */}
        <div className="flex items-center justify-between gap-3 bg-[#121216] px-5 py-4 text-[#FAFAFA]">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#C88A3B]">
                Пропуск в барбершоп
              </div>
              <div className="font-display text-lg font-bold uppercase tracking-[0.14em]">
                {BARBERSHOP_INFO.brandName}
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-wider text-zinc-400">
              Код
            </div>
            <div className="font-mono text-sm font-bold tracking-wider text-[#E6B26D]">
              {booking.booking_code}
            </div>
          </div>
        </div>

        {/* Тело пропуска */}
        <div className="p-5">
          {/* Дата и время — главный акцент */}
          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-stone-200/90 bg-white/80 p-3.5 dark:border-white/10 dark:bg-white/[0.04]">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Дата визита
              </div>
              <div className="mt-1 text-sm font-bold leading-tight">
                {formatIsoDateRu(booking.booking_date)}
              </div>
            </div>
            <div className="border-l border-stone-200/90 pl-3 dark:border-white/10">
              <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Время · Длительность
              </div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="font-mono text-lg font-bold text-[#A66E28] dark:text-[#C88A3B]">
                  {booking.booking_time}
                </span>
                <span className="text-xs text-zinc-500 dark:text-zinc-400">
                  ({formatDurationRu(booking.duration_minutes)})
                </span>
              </div>
            </div>
          </div>

          {/* Гость и мастер */}
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div className="flex items-start gap-2">
              <User className="mt-0.5 h-4 w-4 shrink-0 text-[#A66E28] dark:text-[#C88A3B]" />
              <div className="min-w-0">
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400">Гость</div>
                <div className="truncate font-semibold">{booking.client_name}</div>
                <div className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                  {displayPhone(booking.client_phone)}
                </div>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Scissors className="mt-0.5 h-4 w-4 shrink-0 text-[#A66E28] dark:text-[#C88A3B]" />
              <div className="min-w-0">
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400">Мастер</div>
                <div className="truncate font-semibold">{booking.barber_name}</div>
              </div>
            </div>
          </div>

          {/* Услуги */}
          <div className="mt-4 space-y-1.5 border-t border-dashed border-stone-300 pt-3.5 dark:border-white/15">
            {booking.services.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between gap-2 text-xs sm:text-sm"
              >
                <span className="text-zinc-700 dark:text-zinc-200">{s.name}</span>
                <span className="shrink-0 font-mono font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                  {formatPrice(s.price)}
                </span>
              </div>
            ))}
          </div>

          {/* Пожелания */}
          {booking.preferences.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#A66E28] dark:text-[#C88A3B]" />
              {booking.preferences.map((pref) => (
                <span
                  key={pref}
                  className="rounded-full border border-[#A66E28]/30 bg-[#A66E28]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#7D511B] dark:border-[#C88A3B]/35 dark:bg-[#C88A3B]/15 dark:text-[#E6B26D]"
                >
                  {pref}
                </span>
              ))}
            </div>
          )}

          {booking.comment && (
            <p className="mt-2.5 rounded-xl bg-stone-200/50 px-3 py-2 text-xs text-zinc-600 dark:bg-white/[0.04] dark:text-zinc-300">
              Комментарий: {booking.comment}
            </p>
          )}
        </div>

        {/* Линия перфорации */}
        <div className="relative flex items-center px-4">
          <div className="h-px w-full border-t border-dashed border-stone-300 dark:border-white/20" />
        </div>

        {/* Итого и адрес */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300">
              <MapPin className="h-3.5 w-3.5 text-[#A66E28] dark:text-[#C88A3B]" />
              <span>{BARBERSHOP_INFO.addressShort}</span>
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              <Clock className="h-3 w-3" />
              <span>Оплата после стрижки</span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              К оплате
            </div>
            <div className="font-mono text-xl font-extrabold tabular-nums text-[#A66E28] dark:text-[#C88A3B]">
              {formatPrice(booking.total_price)}
            </div>
          </div>
        </div>
      </div>

      {/* Кнопки действий */}
      <button
        type="button"
        onClick={() => downloadBookingIcs(booking)}
        className={[
          'inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl px-5 text-sm font-bold',
          'touch-manipulation active:scale-[0.98] transition-colors',
          'bg-[#A66E28] text-white hover:bg-[#8E5D20] shadow-bronze-light',
          'dark:bg-[#C88A3B] dark:text-zinc-950 dark:hover:bg-[#D89D4E] dark:shadow-bronze',
        ].join(' ')}
      >
        <CalendarPlus className="h-5 w-5" />
        <span>Добавить в календарь (.ics)</span>
      </button>

      <div className="grid grid-cols-2 gap-2.5">
        <a
          href={BARBERSHOP_INFO.links.yandexRoute}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-stone-300/80 bg-white/80 px-3 text-xs font-semibold text-[#18181B] dark:border-white/15 dark:bg-white/[0.05] dark:text-[#FAFAFA]"
        >
          <Navigation className="h-4 w-4 text-[#A66E28] dark:text-[#C88A3B]" />
          <span>Маршрут</span>
        </a>
        <a
          href={BARBERSHOP_INFO.phoneHref}
          className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-stone-300/80 bg-white/80 px-3 text-xs font-semibold text-[#18181B] dark:border-white/15 dark:bg-white/[0.05] dark:text-[#FAFAFA]"
        >
          <Phone className="h-4 w-4 text-[#A66E28] dark:text-[#C88A3B]" />
          <span>Позвонить</span>
        </a>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl text-sm font-semibold text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white transition-colors"
      >
        Готово, вернуться на сайт
      </button>
    </div>
  );
}
