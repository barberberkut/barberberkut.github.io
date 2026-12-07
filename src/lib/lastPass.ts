import type { BookingRecord } from '../types';
import { getMoscowNow } from './date';

const LAST_BOOKING_PASS_KEY = 'berkut_last_booking_v1';
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export interface SavedBookingPass {
  booking: BookingRecord;
  storageMode: 'supabase' | 'local';
  waConfirmOpened?: boolean;
}

export function markLastBookingWaConfirmed(bookingCode: string): void {
  try {
    const raw = window.localStorage.getItem(LAST_BOOKING_PASS_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Partial<SavedBookingPass> | null;
    if (!parsed?.booking || parsed.booking.booking_code !== bookingCode) return;
    parsed.waConfirmOpened = true;
    window.localStorage.setItem(LAST_BOOKING_PASS_KEY, JSON.stringify(parsed));
  } catch {
    // ignore storage errors
  }
}

export function isLastBookingWaConfirmed(bookingCode: string): boolean {
  try {
    const raw = window.localStorage.getItem(LAST_BOOKING_PASS_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as Partial<SavedBookingPass> | null;
    return (
      parsed?.booking?.booking_code === bookingCode &&
      parsed.waConfirmOpened === true
    );
  } catch {
    return false;
  }
}

export function saveLastBookingPass(
  booking: BookingRecord,
  storageMode: 'supabase' | 'local'
): void {
  try {
    const payload: SavedBookingPass = { booking, storageMode };
    window.localStorage.setItem(LAST_BOOKING_PASS_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
}

/**
 * Возвращает последний предстоящий талон клиента (дата >= сегодняшней по МСК).
 * Прошедшие или повреждённые записи очищает автоматически.
 */
export function readLastBookingPass(): SavedBookingPass | null {
  try {
    const raw = window.localStorage.getItem(LAST_BOOKING_PASS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedBookingPass> | null;
    const b = parsed?.booking;
    if (
      !b ||
      typeof b.booking_code !== 'string' ||
      typeof b.booking_date !== 'string' ||
      typeof b.booking_time !== 'string' ||
      typeof b.client_name !== 'string' ||
      !Array.isArray(b.services) ||
      !ISO_DATE_RE.test(b.booking_date)
    ) {
      window.localStorage.removeItem(LAST_BOOKING_PASS_KEY);
      return null;
    }
    if (b.booking_date < getMoscowNow().isoDate) {
      window.localStorage.removeItem(LAST_BOOKING_PASS_KEY);
      return null;
    }
    return {
      booking: b as BookingRecord,
      storageMode: parsed?.storageMode === 'local' ? 'local' : 'supabase',
      waConfirmOpened: parsed?.waConfirmOpened === true,
    };
  } catch {
    return null;
  }
}

export function clearLastBookingPass(): void {
  try {
    window.localStorage.removeItem(LAST_BOOKING_PASS_KEY);
  } catch {
    // ignore storage errors
  }
}
