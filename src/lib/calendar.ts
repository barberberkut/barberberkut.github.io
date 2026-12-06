import { BARBERSHOP_INFO, formatPrice } from '../data/barbershop';
import type { BookingRecord } from '../types';

function escapeIcsText(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function sanitizeIcsToken(value: string, fallback: string): string {
  const clean = value.replace(/[^A-Za-z0-9-]/g, '').slice(0, 32);
  return clean || fallback;
}

function toUtcIcsStamp(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const mm = String(date.getUTCMinutes()).padStart(2, '0');
  const ss = String(date.getUTCSeconds()).padStart(2, '0');
  return `${y}${m}${d}T${hh}${mm}${ss}Z`;
}

/**
 * Конвертирует московскую дату `YYYY-MM-DD` и время `HH:MM` (UTC+3 круглый год)
 * в объект `Date` для надёжного `.ics` в iOS / Android / Google / Яндекс.Календаре.
 */
function moscowDateTimeToUtcDate(isoDate: string, hhmm: string): Date {
  const [y, m, d] = isoDate.split('-').map((n) => Number.parseInt(n, 10));
  const [hh, mm] = hhmm.split(':').map((n) => Number.parseInt(n, 10));
  return new Date(Date.UTC(y, m - 1, d, hh - 3, mm, 0));
}

export function buildBookingIcs(booking: BookingRecord): string {
  const startUtc = moscowDateTimeToUtcDate(booking.booking_date, booking.booking_time);
  const endUtc = new Date(startUtc.getTime() + Math.max(booking.duration_minutes, 15) * 60_000);
  const nowUtc = new Date();

  const servicesList = booking.services
    .map((s) => `• ${s.name} (${formatPrice(s.price)}, ${s.duration} мин)`)
    .join('\n');

  const commentLine = booking.comment ? `\nКомментарий: ${booking.comment}` : '';
  const hasSpecificBarber = booking.barber_id !== 'any';

  const description = [
    `Пропуск: ${booking.booking_code}`,
    `Гость: ${booking.client_name}`,
    ...(hasSpecificBarber ? [`Мастер: ${booking.barber_name}`] : []),
    `Услуги:\n${servicesList}`,
    `Итого: ${formatPrice(booking.total_price)} (${booking.duration_minutes} мин)${commentLine}`,
    `Адрес: ${BARBERSHOP_INFO.addressFull} (${BARBERSHOP_INFO.buildingNote})`,
    `Телефон: ${BARBERSHOP_INFO.phoneDisplay}`,
    `Маршрут: ${BARBERSHOP_INFO.links.yandexRoute}`,
  ].join('\n');

  const summary = hasSpecificBarber
    ? `Барбершоп БЕРКУТ — ${booking.barber_name}`
    : 'Барбершоп БЕРКУТ — запись';

  const safeCode = sanitizeIcsToken(booking.booking_code, 'BRK');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Berkut Barbershop//Online Booking//RU',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${safeCode}@berkut-barbershop.moscow`,
    `DTSTAMP:${toUtcIcsStamp(nowUtc)}`,
    `DTSTART:${toUtcIcsStamp(startUtc)}`,
    `DTEND:${toUtcIcsStamp(endUtc)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `LOCATION:${escapeIcsText(`${BARBERSHOP_INFO.addressFull}, ${BARBERSHOP_INFO.buildingNote}`)}`,
    `GEO:${BARBERSHOP_INFO.coordinates.lat};${BARBERSHOP_INFO.coordinates.lng}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    'STATUS:CONFIRMED',
    'BEGIN:VALARM',
    'TRIGGER:-PT2H',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText('Через 2 часа запись в барбершоп БЕРКУТ (Люблинская ул., 102А)')}`,
    'END:VALARM',
    'BEGIN:VALARM',
    'TRIGGER:-PT30M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText('Через 30 минут запись в барбершоп БЕРКУТ')}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return lines.join('\r\n');
}

export function downloadBookingIcs(booking: BookingRecord): void {
  const icsContent = buildBookingIcs(booking);
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const safeDate = sanitizeIcsToken(booking.booking_date, 'visit');
  const safeCode = sanitizeIcsToken(booking.booking_code, 'BRK');
  link.download = `berkut-${safeDate}-${safeCode}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
