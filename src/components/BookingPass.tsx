import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { BARBERSHOP_INFO, formatPrice } from '../data/barbershop';
import { downloadBookingIcs } from '../lib/calendar';
import { formatDurationRu, formatIsoDateRu } from '../lib/date';
import {
  isLastBookingWaConfirmed,
  markLastBookingWaConfirmed,
} from '../lib/lastPass';
import { displayPhone } from '../lib/validation';
import type { BookingRecord } from '../types';
import { CornerGlow } from './ui/CornerGlow';

interface BookingPassProps {
  booking: BookingRecord;
  storageMode: 'supabase' | 'local';
  isSavedView?: boolean;
  onStartNewBooking?: () => void;
  onForgetPass?: () => void;
  onClose: () => void;
}

const EASE_SNAPPY: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function BookingPass({
  booking,
  storageMode,
  isSavedView = false,
  onStartNewBooking,
  onForgetPass,
  onClose,
}: BookingPassProps) {
  const [confirmOpened, setConfirmOpened] = useState<boolean>(() =>
    isLastBookingWaConfirmed(booking.booking_code)
  );

  const dateRu = formatIsoDateRu(booking.booking_date);
  const servicesLabel = booking.services.map((s) => s.name).join(', ');

  const confirmMessage = `Здравствуйте! Подтверждаю запись ${booking.booking_code} на ${dateRu} в ${booking.booking_time} (${servicesLabel}). Имя: ${booking.client_name}.`;
  const whatsappConfirmHref = `${BARBERSHOP_INFO.links.whatsapp}?text=${encodeURIComponent(
    confirmMessage
  )}`;

  const manageMessage = `Здравствуйте! Запись ${booking.booking_code} (${dateRu}, ${booking.booking_time}, ${booking.client_name}). Хочу перенести или отменить визит.`;
  const telegramManageHref = `${BARBERSHOP_INFO.links.telegram}?text=${encodeURIComponent(
    manageMessage
  )}`;
  const whatsappManageHref = `${BARBERSHOP_INFO.links.whatsapp}?text=${encodeURIComponent(
    manageMessage
  )}`;

  const handleConfirmClick = () => {
    markLastBookingWaConfirmed(booking.booking_code);
    setConfirmOpened(true);
  };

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
              initial={{ pathLength: isSavedView ? 1 : 0, opacity: isSavedView ? 1 : 0.4 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.42, delay: 0.1, ease: EASE_SNAPPY }}
            />
          </svg>
        </span>
        <div>
          <div className="font-semibold text-[#18181B] dark:text-[#F4F4F5]">
            {confirmOpened
              ? isSavedView
                ? 'Ваш сохранённый талон'
                : 'Запись оформлена'
              : 'Заявка создана — подтвердите номер'}
          </div>
          <div className="mt-0.5 text-[#57534E] dark:text-[#A1A1AA]">
            {confirmOpened
              ? 'Назовите имя или код на входе.'
              : 'Отправьте готовое сообщение в WhatsApp, чтобы закрепить время.'}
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
        className="card-alive relative overflow-hidden rounded-2xl border border-[#DDD8CE] bg-[#FAF8F4] dark:border-[#28282E] dark:bg-[#0E0E10]"
      >
        <CornerGlow delaySec={-2} />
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

          <div className="border-t border-dashed border-[#D8D3C8] pt-3 dark:border-[#28282E]">
            <div className="text-[#78716C] dark:text-[#76767F]">Клиент</div>
            <div className="mt-0.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <span className="truncate font-medium text-[#18181B] dark:text-[#F4F4F5]">
                {booking.client_name}
              </span>
              <span className="font-mono text-[11px] text-[#57534E] dark:text-[#A1A1AA]">
                {displayPhone(booking.client_phone)}
              </span>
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

      {/* Подтверждение номера в 1 клик через WhatsApp */}
      {!confirmOpened && (
        <div className="space-y-1.5">
          <a
            href={whatsappConfirmHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleConfirmClick}
            className="btn-primary inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl px-4 text-xs touch-manipulation"
          >
            <span>Подтвердить запись в WhatsApp</span>
            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2.2} />
          </a>
          <p className="text-center text-[11px] leading-snug text-[#78716C] dark:text-[#76767F]">
            Нет WhatsApp — позвоните нам, или мы перезвоним.
          </p>
        </div>
      )}

      <button
        type="button"
        onClick={() => downloadBookingIcs(booking)}
        className={[
          'inline-flex h-11 w-full items-center justify-center rounded-xl px-4 text-xs touch-manipulation',
          confirmOpened ? 'btn-primary' : 'btn-secondary',
        ].join(' ')}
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

      {/* Быстрый перенос или отмена с предзаполненным кодом BRK-… */}
      <div className="surface-inset space-y-2 rounded-xl p-3">
        <div className="text-[11px] font-medium text-[#57534E] dark:text-[#A1A1AA]">
          Перенести или отменить запись
        </div>
        <div className="grid grid-cols-2 gap-2">
          <a
            href={telegramManageHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary inline-flex h-9 items-center justify-center rounded-lg px-3 text-[11px] touch-manipulation"
          >
            Telegram
          </a>
          <a
            href={whatsappManageHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary inline-flex h-9 items-center justify-center rounded-lg px-3 text-[11px] touch-manipulation"
          >
            WhatsApp
          </a>
        </div>
      </div>

      {isSavedView && onStartNewBooking && (
        <button
          type="button"
          onClick={onStartNewBooking}
          className="btn-secondary inline-flex h-10 w-full items-center justify-center rounded-xl px-4 text-xs touch-manipulation"
        >
          Оформить новую запись
        </button>
      )}

      <div className="flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-9 items-center justify-center px-2 text-xs font-medium text-[#78716C] transition-colors hover:text-[#18181B] dark:text-[#8A8A94] dark:hover:text-[#F4F4F5]"
        >
          Закрыть
        </button>
        {isSavedView && onForgetPass && (
          <button
            type="button"
            onClick={onForgetPass}
            className="inline-flex h-9 items-center justify-center px-2 text-[11px] text-[#78716C] underline underline-offset-4 transition-colors hover:text-[#18181B] dark:text-[#76767F] dark:hover:text-[#F4F4F5]"
          >
            Скрыть талон
          </button>
        )}
      </div>
    </div>
  );
}
