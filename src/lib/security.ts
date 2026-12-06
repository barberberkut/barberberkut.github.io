import { ALL_BARBER_CHOICES, SERVICES, TIME_SLOTS } from '../data/barbershop';
import type { BookedServiceSnapshot, BookingRecord, BookingStatus } from '../types';

const BOOKING_RATE_KEY = 'berkut_booking_rate_v1';
const ADMIN_LOCKOUT_KEY = 'berkut_admin_lockout_v2';

const MIN_INTERVAL_MS = 25_000; // минимум 25 сек между записями с одного браузера
const HOUR_WINDOW_MS = 60 * 60 * 1000;
const MAX_BOOKINGS_PER_HOUR = 4;

const LOCKOUT_STEPS_SECONDS = [5, 10, 20, 30, 60, 120];

const VALID_STATUSES = new Set<BookingStatus>([
  'new',
  'confirmed',
  'completed',
  'cancelled',
]);

const VALID_BARBER_IDS = new Set<string>(ALL_BARBER_CHOICES.map((b) => b.id));
const VALID_TIME_SLOTS = new Set<string>(TIME_SLOTS.map((s) => s.label));
const SERVICE_BY_ID = new Map(SERVICES.map((s) => [s.id, s]));

/**
 * Проверяет, не превышен ли клиентский лимит отправки заявок (анти-спам).
 * Возвращает текст ошибки или `null`, если отправка разрешена.
 */
export function checkBookingRateLimit(): string | null {
  try {
    const raw = window.localStorage.getItem(BOOKING_RATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;

    const now = Date.now();
    const recent = parsed
      .filter((ts): ts is number => typeof ts === 'number' && Number.isFinite(ts) && now - ts < HOUR_WINDOW_MS)
      .sort((a, b) => a - b);

    if (recent.length === 0) return null;

    const last = recent[recent.length - 1];
    const waitSec = Math.ceil((MIN_INTERVAL_MS - (now - last)) / 1000);
    if (waitSec > 0) {
      return `Подождите ${waitSec} сек перед отправкой следующей записи.`;
    }

    if (recent.length >= MAX_BOOKINGS_PER_HOUR) {
      return 'Достигнут лимит онлайн-записей за час. Для дополнительной записи позвоните нам.';
    }
    return null;
  } catch {
    return null;
  }
}

export function recordBookingAttemptTimestamp(): void {
  try {
    const now = Date.now();
    const raw = window.localStorage.getItem(BOOKING_RATE_KEY);
    const prev = raw ? JSON.parse(raw) : [];
    const recent = Array.isArray(prev)
      ? prev.filter(
          (ts): ts is number =>
            typeof ts === 'number' && Number.isFinite(ts) && now - ts < HOUR_WINDOW_MS
        )
      : [];
    recent.push(now);
    window.localStorage.setItem(BOOKING_RATE_KEY, JSON.stringify(recent.slice(-10)));
  } catch {
    // ignore storage errors
  }
}

/**
 * Пересобирает массив услуг, цену и длительность строго из локального каталога `SERVICES`,
 * исключая подмену цен или несуществующие ID на уровне клиента.
 */
export function resolveCanonicalServices(
  serviceIds: readonly string[]
): {
  services: BookedServiceSnapshot[];
  totalPrice: number;
  totalDuration: number;
} {
  const uniqueIds = Array.from(new Set(serviceIds)).slice(0, 12);
  const services: BookedServiceSnapshot[] = [];
  let totalPrice = 0;
  let totalDuration = 0;

  for (const id of uniqueIds) {
    const item = SERVICE_BY_ID.get(id);
    if (!item) continue;
    services.push({
      id: item.id,
      name: item.name,
      price: item.price,
      duration: item.duration,
    });
    totalPrice += item.price;
    totalDuration += item.duration;
  }

  return { services, totalPrice, totalDuration };
}

export function isAllowedBarberId(barberId: string): boolean {
  return VALID_BARBER_IDS.has(barberId);
}

export function isAllowedTimeSlot(hhmm: string): boolean {
  return VALID_TIME_SLOTS.has(hhmm);
}

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map((n) => Number.parseInt(n, 10));
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

/**
 * Безопасные href-ссылки для телефона и мессенджеров (защита от `javascript:` инъекций
 * при подмене данных в localStorage или сторонних источниках).
 */
export function safeTelHref(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!/^7\d{10}$/.test(digits)) return '#';
  return `tel:+${digits}`;
}

export function safePhoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return /^7\d{10}$/.test(digits) ? digits : '';
}

/**
 * Строгая валидация и очистка массива записей, прочитанных из `localStorage`.
 */
export function parseSafeLocalBookings(raw: string | null): BookingRecord[] {
  if (!raw || raw.length > 250_000) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const safe: BookingRecord[] = [];

    for (const item of parsed.slice(0, 200)) {
      if (!item || typeof item !== 'object') continue;
      const r = item as Record<string, unknown>;
      if (
        typeof r.id !== 'string' ||
        typeof r.booking_code !== 'string' ||
        typeof r.client_name !== 'string' ||
        typeof r.client_phone !== 'string' ||
        typeof r.barber_id !== 'string' ||
        typeof r.barber_name !== 'string' ||
        typeof r.booking_date !== 'string' ||
        typeof r.booking_time !== 'string' ||
        typeof r.status !== 'string' ||
        !VALID_STATUSES.has(r.status as BookingStatus) ||
        !/^BRK-[A-Z0-9]{6}$/.test(r.booking_code) ||
        !/^\+7\d{10}$/.test(r.client_phone) ||
        !isValidIsoDate(r.booking_date) ||
        !/^\d{2}:\d{2}$/.test(r.booking_time)
      ) {
        continue;
      }

      const rawServices = Array.isArray(r.services) ? r.services : [];
      const services: BookedServiceSnapshot[] = rawServices
        .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
        .slice(0, 12)
        .map((s) => ({
          id: String(s.id ?? '').slice(0, 60),
          name: String(s.name ?? '').slice(0, 100),
          price: Math.max(0, Math.min(100_000, Math.round(Number(s.price) || 0))),
          duration: Math.max(5, Math.min(300, Math.round(Number(s.duration) || 30))),
        }));

      if (services.length === 0) continue;

      const preferences = Array.isArray(r.preferences)
        ? r.preferences
            .filter((p): p is string => typeof p === 'string')
            .slice(0, 6)
            .map((p) => p.slice(0, 60))
        : [];

      safe.push({
        id: r.id.slice(0, 64),
        booking_code: r.booking_code,
        client_name: r.client_name.slice(0, 60),
        client_phone: r.client_phone,
        barber_id: isAllowedBarberId(r.barber_id) ? r.barber_id : 'any',
        barber_name: r.barber_name.slice(0, 60),
        booking_date: r.booking_date,
        booking_time: r.booking_time,
        services,
        total_price: Math.max(
          0,
          Math.min(100_000, Math.round(Number(r.total_price) || 0))
        ),
        duration_minutes: Math.max(
          10,
          Math.min(300, Math.round(Number(r.duration_minutes) || 30))
        ),
        preferences,
        comment: typeof r.comment === 'string' ? r.comment.slice(0, 200) : '',
        status: r.status as BookingStatus,
        created_at:
          typeof r.created_at === 'string'
            ? r.created_at.slice(0, 40)
            : new Date().toISOString(),
        updated_at:
          typeof r.updated_at === 'string'
            ? r.updated_at.slice(0, 40)
            : new Date().toISOString(),
      });
    }
    return safe;
  } catch {
    return [];
  }
}

export interface LockoutState {
  attempts: number;
  lockedUntil: number;
}

/**
 * Устойчивый brute-force lockout в `localStorage` (не сбрасывается открытием новой вкладки).
 */
export function readAdminLockout(): LockoutState {
  try {
    const raw = window.localStorage.getItem(ADMIN_LOCKOUT_KEY);
    if (!raw) return { attempts: 0, lockedUntil: 0 };
    const parsed = JSON.parse(raw) as Partial<LockoutState>;
    const attempts = Math.max(0, Math.min(100, Number(parsed.attempts) || 0));
    const lockedUntil = Number(parsed.lockedUntil) || 0;
    // Автосброс счётчика, если с момента последней блокировки прошло > 15 минут
    if (lockedUntil > 0 && Date.now() - lockedUntil > 15 * 60 * 1000) {
      window.localStorage.removeItem(ADMIN_LOCKOUT_KEY);
      return { attempts: 0, lockedUntil: 0 };
    }
    return { attempts, lockedUntil };
  } catch {
    return { attempts: 0, lockedUntil: 0 };
  }
}

export function registerAdminFailedAttempt(prev: LockoutState): LockoutState {
  const attempts = prev.attempts + 1;
  let lockedUntil = 0;
  if (attempts >= 2) {
    const idx = Math.min(attempts - 2, LOCKOUT_STEPS_SECONDS.length - 1);
    lockedUntil = Date.now() + LOCKOUT_STEPS_SECONDS[idx] * 1000;
  }
  const next: LockoutState = { attempts, lockedUntil };
  try {
    window.localStorage.setItem(ADMIN_LOCKOUT_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function resetAdminLockout(): LockoutState {
  const clean: LockoutState = { attempts: 0, lockedUntil: 0 };
  try {
    window.localStorage.removeItem(ADMIN_LOCKOUT_KEY);
  } catch {
    // ignore
  }
  return clean;
}
