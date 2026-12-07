import { BARBERS, BARBERSHOP_INFO } from '../data/barbershop';
import type { BookedSlot } from '../types';

const MOSCOW_TZ = 'Europe/Moscow';

export interface MoscowNow {
  isoDate: string; // YYYY-MM-DD
  hour: number;
  minute: number;
  totalMinutes: number;
}

/**
 * Возвращает текущие дату и время в Москве (Europe/Moscow, UTC+3).
 */
export function getMoscowNow(baseDate: Date = new Date()): MoscowNow {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: MOSCOW_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(baseDate);

  const pick = (type: string): string =>
    parts.find((p) => p.type === type)?.value ?? '00';

  const year = pick('year');
  const month = pick('month');
  const day = pick('day');
  const hour = Number.parseInt(pick('hour'), 10) || 0;
  const minute = Number.parseInt(pick('minute'), 10) || 0;

  return {
    isoDate: `${year}-${month}-${day}`,
    hour,
    minute,
    totalMinutes: hour * 60 + minute,
  };
}

export function getOpenStatus(): { isOpen: boolean; label: string } {
  const now = getMoscowNow();
  const isOpen =
    now.hour >= BARBERSHOP_INFO.openHour && now.hour < BARBERSHOP_INFO.closeHour;

  if (isOpen) {
    return {
      isOpen: true,
      label: `Открыто сейчас · до ${BARBERSHOP_INFO.closeHour}:00`,
    };
  }
  return {
    isOpen: false,
    label: `Сейчас закрыто · откроется в ${BARBERSHOP_INFO.openHour}:00`,
  };
}

export interface DayOption {
  iso: string; // YYYY-MM-DD
  dayNum: string; // "06"
  weekdayShort: string; // "вс"
  monthShort: string; // "дек"
  relativeLabel: string | null; // "Сегодня" | "Завтра" | null
  fullLabel: string; // "6 декабря, вс"
}

const WEEKDAYS_RU = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
const MONTHS_SHORT_RU = [
  'янв', 'фев', 'мар', 'апр', 'май', 'июн',
  'июл', 'авг', 'сен', 'окт', 'ноя', 'дек',
];
const MONTHS_GEN_RU = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
];

function parseIsoParts(iso: string): { y: number; m: number; d: number } {
  const [y, m, d] = iso.split('-').map((n) => Number.parseInt(n, 10));
  return { y, m, d };
}

export function getNextSevenDays(count: number = 14): DayOption[] {
  const msk = getMoscowNow();
  const { y, m, d } = parseIsoParts(msk.isoDate);
  const result: DayOption[] = [];

  for (let offset = 0; offset < count; offset += 1) {
    const dt = new Date(Date.UTC(y, m - 1, d + offset, 12, 0, 0));
    const yy = dt.getUTCFullYear();
    const mm = dt.getUTCMonth();
    const dd = dt.getUTCDate();
    const wd = dt.getUTCDay();

    const iso = `${yy}-${String(mm + 1).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
    const relativeLabel =
      offset === 0 ? 'Сегодня' : offset === 1 ? 'Завтра' : null;

    result.push({
      iso,
      dayNum: String(dd),
      weekdayShort: WEEKDAYS_RU[wd],
      monthShort: MONTHS_SHORT_RU[mm],
      relativeLabel,
      fullLabel: `${dd} ${MONTHS_GEN_RU[mm]}, ${WEEKDAYS_RU[wd]}`,
    });
  }
  return result;
}

export function formatIsoDateRu(iso: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const { y, m, d } = parseIsoParts(iso);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const wd = WEEKDAYS_RU[dt.getUTCDay()];
  const todayIso = getMoscowNow().isoDate;

  const { y: ty, m: tm, d: td } = parseIsoParts(todayIso);
  const tomorrowDt = new Date(Date.UTC(ty, tm - 1, td + 1, 12, 0, 0));
  const tomorrowIso = `${tomorrowDt.getUTCFullYear()}-${String(
    tomorrowDt.getUTCMonth() + 1
  ).padStart(2, '0')}-${String(tomorrowDt.getUTCDate()).padStart(2, '0')}`;

  if (iso === todayIso) return `Сегодня, ${d} ${MONTHS_GEN_RU[m - 1]}`;
  if (iso === tomorrowIso) return `Завтра, ${d} ${MONTHS_GEN_RU[m - 1]}`;
  return `${d} ${MONTHS_GEN_RU[m - 1]} (${wd})`;
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => Number.parseInt(n, 10));
  return (h || 0) * 60 + (m || 0);
}

export function minutesToTime(total: number): string {
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatDurationRu(minutes: number): string {
  if (minutes < 60) return `${minutes} мин`;
  const h = Math.floor(minutes / 60);
  const rem = minutes % 60;
  if (rem === 0) return `${h} ч`;
  return `${h} ч ${rem} мин`;
}

export function isSlotPastOrAfterClose(
  isoDate: string,
  slotTime: string,
  requestedDuration: number
): 'past' | 'after_close' | null {
  const slotStart = timeToMinutes(slotTime);
  const effectiveDuration = Math.max(requestedDuration, 30);
  const closeMinutes = BARBERSHOP_INFO.closeHour * 60;

  if (slotStart + effectiveDuration > closeMinutes) {
    return 'after_close';
  }

  const now = getMoscowNow();
  if (isoDate < now.isoDate) return 'past';
  if (isoDate === now.isoDate && slotStart < now.totalMinutes + 20) {
    return 'past';
  }
  return null;
}

function intervalsOverlap(
  aStart: number,
  aDur: number,
  bStart: number,
  bDur: number
): boolean {
  const aEnd = aStart + Math.max(aDur, 30);
  const bEnd = bStart + Math.max(bDur, 30);
  return aStart < bEnd && aEnd > bStart;
}

/**
 * Проверяет, занят ли слот с учётом длительности выбранных услуг и перекрытий.
 * Если выбран «Любой мастер» ('any'), слот считается занятым,
 * только когда заняты все мастера салона.
 */
export function isSlotBooked(
  slotTime: string,
  barberId: string,
  requestedDuration: number,
  bookedSlots: BookedSlot[]
): boolean {
  const slotStart = timeToMinutes(slotTime);

  if (barberId !== 'any') {
    return bookedSlots.some(
      (b) =>
        b.barber_id === barberId &&
        intervalsOverlap(
          slotStart,
          requestedDuration,
          timeToMinutes(b.booking_time),
          b.duration_minutes
        )
    );
  }

  // Для «Любой мастер» считаем число занятых конкретных мастеров + «any»-брони
  const busyBarbers = new Set<string>();
  let anyBookings = 0;

  for (const b of bookedSlots) {
    if (
      intervalsOverlap(
        slotStart,
        requestedDuration,
        timeToMinutes(b.booking_time),
        b.duration_minutes
      )
    ) {
      if (b.barber_id === 'any') {
        anyBookings += 1;
      } else {
        busyBarbers.add(b.barber_id);
      }
    }
  }

  return busyBarbers.size + anyBookings >= BARBERS.length;
}
